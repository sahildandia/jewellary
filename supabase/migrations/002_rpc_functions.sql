-- Samruddhi Family Showroom: Server-Side RPC Functions (atomic pricing, checkout, tracking, cancellation)

CREATE OR REPLACE FUNCTION public.validate_coupon(p_code text, p_subtotal numeric)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_coupon public.coupons%ROWTYPE;
  v_discount numeric := 0;
BEGIN
  SELECT * INTO v_coupon
  FROM public.coupons
  WHERE upper(code) = upper(trim(p_code))
    AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Invalid or inactive coupon code.');
  END IF;

  IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at < now() THEN
    RETURN jsonb_build_object('valid', false, 'message', 'This coupon has expired.');
  END IF;

  IF v_coupon.usage_limit IS NOT NULL AND v_coupon.used_count >= v_coupon.usage_limit THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Coupon usage limit reached.');
  END IF;

  IF p_subtotal < v_coupon.min_order_amount THEN
    RETURN jsonb_build_object(
      'valid', false,
      'message', format('Minimum order amount of ₹%s required for %s.', to_char(v_coupon.min_order_amount, 'FM99,99,999'), v_coupon.code)
    );
  END IF;

  IF v_coupon.discount_type = 'percentage' THEN
    v_discount := ROUND((p_subtotal * v_coupon.discount_value) / 100.0);
  ELSE
    v_discount := v_coupon.discount_value;
  END IF;

  IF v_coupon.max_discount IS NOT NULL AND v_discount > v_coupon.max_discount THEN
    v_discount := v_coupon.max_discount;
  END IF;

  IF v_discount > p_subtotal THEN
    v_discount := p_subtotal;
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'code', v_coupon.code,
    'discount_amount', ROUND(v_discount),
    'description', COALESCE(v_coupon.description, ''),
    'message', format('Coupon %s applied! You saved ₹%s.', v_coupon.code, to_char(ROUND(v_discount), 'FM99,99,999'))
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.validate_coupon(text, numeric) TO anon, authenticated;

-- Atomic server-side order creation with price recalculation & stock check
CREATE OR REPLACE FUNCTION public.place_order(
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_shipping_address jsonb,
  p_items jsonb,
  p_payment_method text,
  p_coupon_code text DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_order_id uuid;
  v_order_number text;
  v_item jsonb;
  v_prod public.products%ROWTYPE;
  v_img text;
  v_stock int;
  v_qty int;
  v_purity text;
  v_size text;
  v_default_factor numeric;
  v_selected_factor numeric;
  v_sale_price numeric;
  v_unit_price numeric;
  v_subtotal numeric := 0;
  v_discount numeric := 0;
  v_shipping numeric := 0;
  v_threshold numeric := 25000;
  v_ship_fee numeric := 499;
  v_tax numeric := 0;
  v_total numeric := 0;
  v_coupon_res jsonb;
  v_applied_coupon text := NULL;
BEGIN
  IF p_payment_method NOT IN ('cod', 'razorpay') THEN
    RAISE EXCEPTION 'Invalid payment method';
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  v_user_id := (SELECT auth.uid());

  SELECT free_shipping_threshold, shipping_charge
    INTO v_threshold, v_ship_fee
  FROM public.site_settings
  LIMIT 1;
  v_threshold := COALESCE(v_threshold, 25000);
  v_ship_fee := COALESCE(v_ship_fee, 499);

  -- Pass 1: validate stock & compute server-verified subtotal
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT * INTO v_prod
    FROM public.products
    WHERE id = (v_item->>'product_id')::uuid AND is_active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'One of the selected jewellery items is no longer available.';
    END IF;

    v_qty := GREATEST(1, COALESCE((v_item->>'quantity')::int, 1));
    v_purity := COALESCE(NULLIF(v_item->>'selected_purity', ''), v_prod.default_purity, '22K');

    SELECT stock_quantity INTO v_stock
    FROM public.inventory
    WHERE product_id = v_prod.id
    FOR UPDATE;

    IF COALESCE(v_stock, 0) < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (available: %).', v_prod.name, COALESCE(v_stock, 0);
    END IF;

    v_default_factor := CASE v_prod.default_purity
      WHEN '14K' THEN 0.78 WHEN '18K' THEN 0.88 WHEN '22K' THEN 1.0 WHEN '24K' THEN 1.08 ELSE 1.0 END;
    v_selected_factor := CASE v_purity
      WHEN '14K' THEN 0.78 WHEN '18K' THEN 0.88 WHEN '22K' THEN 1.0 WHEN '24K' THEN 1.08 ELSE v_default_factor END;

    v_sale_price := COALESCE(v_prod.discount_price, v_prod.base_price);
    v_unit_price := ROUND(v_sale_price * (v_selected_factor / NULLIF(v_default_factor, 0)));
    v_subtotal := v_subtotal + (v_unit_price * v_qty);
  END LOOP;

  -- Coupon validation
  IF p_coupon_code IS NOT NULL AND trim(p_coupon_code) <> '' THEN
    v_coupon_res := public.validate_coupon(p_coupon_code, v_subtotal);
    IF (v_coupon_res->>'valid')::boolean = true THEN
      v_discount := COALESCE((v_coupon_res->>'discount_amount')::numeric, 0);
      v_applied_coupon := v_coupon_res->>'code';
    END IF;
  END IF;

  v_shipping := CASE WHEN v_subtotal >= v_threshold THEN 0 ELSE v_ship_fee END;
  v_total := GREATEST(0, v_subtotal - v_discount + v_shipping);
  v_tax := ROUND(v_total - (v_total / 1.03));

  v_order_number := 'SAM-' || to_char(now(), 'YYYY') || '-' || nextval('public.order_number_seq')::text;

  INSERT INTO public.orders (
    order_number, user_id, customer_name, customer_email, customer_phone,
    shipping_address, subtotal, discount_amount, shipping_amount, tax_amount,
    total_amount, coupon_code, payment_method, payment_status, status,
    estimated_delivery, notes
  ) VALUES (
    v_order_number, v_user_id, trim(p_customer_name), trim(p_customer_email), trim(p_customer_phone),
    p_shipping_address, v_subtotal, v_discount, v_shipping, v_tax,
    v_total, v_applied_coupon, p_payment_method, 'pending', 'pending',
    (current_date + 5), NULLIF(trim(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_order_id;

  -- Pass 2: insert order_items & decrement inventory immediately for COD
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT * INTO v_prod FROM public.products WHERE id = (v_item->>'product_id')::uuid;
    SELECT image_url INTO v_img
    FROM public.product_images
    WHERE product_id = v_prod.id
    ORDER BY is_primary DESC, sort_order ASC
    LIMIT 1;

    v_qty := GREATEST(1, COALESCE((v_item->>'quantity')::int, 1));
    v_purity := COALESCE(NULLIF(v_item->>'selected_purity', ''), v_prod.default_purity, '22K');
    v_size := COALESCE(NULLIF(v_item->>'selected_size', ''), 'Standard');

    v_default_factor := CASE v_prod.default_purity
      WHEN '14K' THEN 0.78 WHEN '18K' THEN 0.88 WHEN '22K' THEN 1.0 WHEN '24K' THEN 1.08 ELSE 1.0 END;
    v_selected_factor := CASE v_purity
      WHEN '14K' THEN 0.78 WHEN '18K' THEN 0.88 WHEN '22K' THEN 1.0 WHEN '24K' THEN 1.08 ELSE v_default_factor END;
    v_unit_price := ROUND(COALESCE(v_prod.discount_price, v_prod.base_price) * (v_selected_factor / NULLIF(v_default_factor, 0)));

    INSERT INTO public.order_items (
      order_id, product_id, product_name, product_sku, product_image,
      selected_purity, selected_size, unit_price, quantity, total_price
    ) VALUES (
      v_order_id, v_prod.id, v_prod.name, v_prod.sku, v_img,
      v_purity, v_size, v_unit_price, v_qty, v_unit_price * v_qty
    );

    IF p_payment_method = 'cod' THEN
      UPDATE public.inventory
      SET stock_quantity = GREATEST(0, stock_quantity - v_qty)
      WHERE product_id = v_prod.id;
    END IF;
  END LOOP;

  INSERT INTO public.payments (order_id, provider, amount, currency, status)
  VALUES (v_order_id, p_payment_method, v_total, 'INR', 'pending');

  IF v_applied_coupon IS NOT NULL THEN
    UPDATE public.coupons SET used_count = used_count + 1 WHERE code = v_applied_coupon;
  END IF;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'discount_amount', v_discount,
    'shipping_amount', v_shipping,
    'total_amount', v_total,
    'payment_method', p_payment_method,
    'status', 'pending'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.place_order(text, text, text, jsonb, jsonb, text, text, text) TO anon, authenticated;

-- Customer self-service order cancellation (pending/confirmed only)
CREATE OR REPLACE FUNCTION public.cancel_my_order(p_order_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_item RECORD;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
    AND (user_id = (SELECT auth.uid()) OR (SELECT private.is_admin()))
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_order.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'Only pending or confirmed orders can be cancelled';
  END IF;

  UPDATE public.orders SET status = 'cancelled' WHERE id = p_order_id;

  IF v_order.payment_method = 'cod' OR v_order.payment_status = 'paid' THEN
    FOR v_item IN SELECT product_id, quantity FROM public.order_items WHERE order_id = p_order_id
    LOOP
      IF v_item.product_id IS NOT NULL THEN
        UPDATE public.inventory
        SET stock_quantity = stock_quantity + v_item.quantity
        WHERE product_id = v_item.product_id;
      END IF;
    END LOOP;
  END IF;

  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.cancel_my_order(uuid) TO authenticated;

-- Public order tracking by order number + registered mobile number
CREATE OR REPLACE FUNCTION public.track_order_public(p_order_number text, p_phone text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_clean_phone text;
  v_items jsonb;
BEGIN
  v_clean_phone := right(regexp_replace(COALESCE(p_phone, ''), '\D', '', 'g'), 10);

  SELECT * INTO v_order
  FROM public.orders
  WHERE upper(order_number) = upper(trim(p_order_number))
    AND right(regexp_replace(customer_phone, '\D', '', 'g'), 10) = v_clean_phone
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(jsonb_agg(to_jsonb(oi)), '[]'::jsonb)
    INTO v_items
  FROM public.order_items oi
  WHERE oi.order_id = v_order.id;

  RETURN to_jsonb(v_order) || jsonb_build_object('order_items', v_items);
END;
$$;

GRANT EXECUTE ON FUNCTION public.track_order_public(text, text) TO anon, authenticated;
