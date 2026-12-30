-- Samruddhi Family Showroom: Storage Bucket, Policies & Seed Data

INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "product_images_bucket_public_read" ON storage.objects;
CREATE POLICY "product_images_bucket_public_read" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "product_images_bucket_admin_insert" ON storage.objects;
CREATE POLICY "product_images_bucket_admin_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND (SELECT private.is_admin()));

DROP POLICY IF EXISTS "product_images_bucket_admin_update" ON storage.objects;
CREATE POLICY "product_images_bucket_admin_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'product-images' AND (SELECT private.is_admin()))
  WITH CHECK (bucket_id = 'product-images' AND (SELECT private.is_admin()));

DROP POLICY IF EXISTS "product_images_bucket_admin_delete" ON storage.objects;
CREATE POLICY "product_images_bucket_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'product-images' AND (SELECT private.is_admin()));

-- ==================== SITE SETTINGS ====================
INSERT INTO public.site_settings (
  brand_name, tagline, announcement_text, phone, whatsapp_number, email,
  address, city, state, pincode, business_hours, maps_embed_url,
  instagram_url, facebook_url, youtube_url, pinterest_url,
  free_shipping_threshold, shipping_charge
)
SELECT
  'Samruddhi Family Showroom',
  'Elegance That Lasts Forever',
  'Complimentary Insured Delivery on orders above ₹25,000  •  Use code ROYAL10 for 10% off Making Charges  •  100% BIS 916 Hallmarked Gold',
  '+91 98201 45678',
  '919820145678',
  'concierge@samruddhijewellers.com',
  '142 Heritage Arcade, MG Road, Camp',
  'Pune',
  'Maharashtra',
  '411001',
  'Mon – Sun: 10:30 AM – 8:30 PM IST',
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3783.2750596411226!2d73.876878!3d18.516726!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bc2c04f1e1b0a69%3A0x6d9c9b8b4c9e0b0!2sMG%20Road%2C%20Camp%2C%20Pune!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin',
  'https://instagram.com/samruddhifamilyshowroom',
  'https://facebook.com/samruddhifamilyshowroom',
  'https://youtube.com/@samruddhifamilyshowroom',
  'https://pinterest.com/samruddhifamilyshowroom',
  25000,
  499
WHERE NOT EXISTS (SELECT 1 FROM public.site_settings);

-- ==================== CATEGORIES ====================
INSERT INTO public.categories (name, slug, description, image_url, sort_order, is_active) VALUES
  ('Rings', 'rings', 'Solitaire engagements, emerald halos and sculpted everyday bands.', '/images/cat-rings.jpg', 1, true),
  ('Necklaces', 'necklaces', 'Polki haars, pearl chokers and antique temple gold statements.', '/images/cat-necklaces.jpg', 2, true),
  ('Earrings', 'earrings', 'Chandbalis, ruby jhumkas and timeless solitaire studs.', '/images/cat-earrings.jpg', 3, true),
  ('Bracelets', 'bracelets', 'Fluid diamond tennis bracelets and refined champagne cuffs.', '/images/cat-bracelets.jpg', 4, true),
  ('Bangles', 'bangles', 'Hand-carved 22K filigree bridal kadas and diamond hinged bangles.', '/images/cat-bangles.jpg', 5, true),
  ('Mangalsutras', 'mangalsutras', 'Sacred lotus motifs and modern diamond mangalsutras for daily grace.', '/images/cat-mangalsutras.jpg', 6, true),
  ('Pendants', 'pendants', 'Delicate medallions and luminous diamond drops on fine chains.', '/images/cat-pendants.jpg', 7, true),
  ('Bridal Jewellery', 'bridal-jewellery', 'Complete heirloom wedding trousseaus crafted over generations.', '/images/cat-bridal.jpg', 8, true)
ON CONFLICT (slug) DO NOTHING;

-- ==================== COLLECTIONS ====================
INSERT INTO public.collections (name, slug, tagline, description, image_url, sort_order, is_active) VALUES
  ('Rajwada Bridal', 'rajwada-bridal', 'Royal Trousseau Heirlooms', 'Inspired by the palaces of Rajasthan, pairing uncut polki diamonds, Burmese rubies, and South Sea pearls in 22K hallmarked gold.', '/images/cat-bridal.jpg', 1, true),
  ('Noor Solitaire', 'noor-solitaire', 'IGI Certified Brilliance', 'Precision-cut natural diamonds set in 18K champagne and rose gold for effortless radiance across every milestone.', '/images/cat-rings.jpg', 2, true),
  ('Parampara Temple', 'parampara-temple', 'Sacred Artistry in Antique Gold', 'Deep-relief Lakshmi coins and nakshi motifs meticulously sculpted by master karigars in rich matte 22K gold.', '/images/cat-necklaces.jpg', 3, true),
  ('Aurelia Everyday', 'aurelia-everyday', 'Quiet Modern Luxury', 'Featherlight diamond mangalsutras, lotus pendants and refined cuffs crafted for graceful daily wear.', '/images/cat-mangalsutras.jpg', 4, true)
ON CONFLICT (slug) DO NOTHING;

-- ==================== BANNERS ====================
INSERT INTO public.banners (placement, badge_text, title, subtitle, coupon_code, image_url, cta_text, cta_link, secondary_cta_text, secondary_cta_link, sort_order, is_active)
SELECT * FROM (VALUES
  ('hero', 'HERITAGE OF FINE CRAFTSMANSHIP', 'Elegance That Lasts Forever', 'Discover BIS 916 hallmarked gold, IGI certified solitaires, and royal bridal trousseaus handcrafted for generations at Samruddhi Family Showroom.', NULL, '/images/hero-bridal.jpg', 'Shop Now', '/shop', 'Explore Collection', '/collections', 1, true),
  ('hero', 'THE AURELIA & RAJWADA EDIT', 'Timeless Gold, Modern Grace', 'From sacred diamond mangalsutras to sculpted bridal kadas, celebrate life’s treasured moments in luminous gold.', NULL, '/images/hero-collections.jpg', 'View Best Sellers', '/shop?filter=bestseller', 'Bridal Trousseau', '/shop?category=bridal-jewellery', 2, true),
  ('festive', 'FESTIVE & WEDDING PRIVILÈGE', 'Up to 15% Off Bridal Sets & Zero Exchange Deduction', 'Reserve your heirloom pieces online or visit our showroom. Apply code BRIDAL15 at checkout on orders above ₹1,00,000.', 'BRIDAL15', '/images/cat-bridal.jpg', 'Shop Bridal Edit', '/shop?category=bridal-jewellery', 'Copy Offer Code', NULL, 1, true),
  ('promo', 'WELCOME OFFER', 'Flat ₹2,000 Off Your First Order', 'Begin your Samruddhi collection today with code WELCOME2000 on orders above ₹15,000.', 'WELCOME2000', '/images/craftsmanship.jpg', 'Explore New Arrivals', '/shop?filter=new', 'Our Story', '/about', 1, true)
) AS b(placement, badge_text, title, subtitle, coupon_code, image_url, cta_text, cta_link, secondary_cta_text, secondary_cta_link, sort_order, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.banners);

-- ==================== COUPONS ====================
INSERT INTO public.coupons (code, description, discount_type, discount_value, min_order_amount, max_discount, usage_limit, is_active) VALUES
  ('ROYAL10', '10% off across fine jewellery orders above ₹20,000 (up to ₹15,000 off)', 'percentage', 10, 20000, 15000, 500, true),
  ('BRIDAL15', '15% bridal privilege on orders above ₹1,00,000 (up to ₹35,000 off)', 'percentage', 15, 100000, 35000, 200, true),
  ('WELCOME2000', 'Flat ₹2,000 welcome gift on your order above ₹15,000', 'fixed', 2000, 15000, 2000, 1000, true)
ON CONFLICT (code) DO NOTHING;

-- ==================== PRODUCTS, IMAGES & INVENTORY ====================
DO $$
DECLARE
  v_rings uuid; v_neck uuid; v_ear uuid; v_brc uuid; v_bng uuid; v_mng uuid; v_pnd uuid; v_brd uuid;
  v_raj uuid; v_noor uuid; v_par uuid; v_aur uuid;
  v_pid uuid;
  rec record;
BEGIN
  SELECT id INTO v_rings FROM public.categories WHERE slug = 'rings';
  SELECT id INTO v_neck FROM public.categories WHERE slug = 'necklaces';
  SELECT id INTO v_ear FROM public.categories WHERE slug = 'earrings';
  SELECT id INTO v_brc FROM public.categories WHERE slug = 'bracelets';
  SELECT id INTO v_bng FROM public.categories WHERE slug = 'bangles';
  SELECT id INTO v_mng FROM public.categories WHERE slug = 'mangalsutras';
  SELECT id INTO v_pnd FROM public.categories WHERE slug = 'pendants';
  SELECT id INTO v_brd FROM public.categories WHERE slug = 'bridal-jewellery';

  SELECT id INTO v_raj FROM public.collections WHERE slug = 'rajwada-bridal';
  SELECT id INTO v_noor FROM public.collections WHERE slug = 'noor-solitaire';
  SELECT id INTO v_par FROM public.collections WHERE slug = 'parampara-temple';
  SELECT id INTO v_aur FROM public.collections WHERE slug = 'aurelia-everyday';

  FOR rec IN SELECT * FROM (VALUES
    ('Aanya Solitaire Diamond Ring','aanya-solitaire-diamond-ring','SAM-RNG-001',v_rings,v_noor,'1.05 ct IGI certified solitaire set on a sculpted 18K champagne gold pave band.','Designed to capture light from every angle, the Aanya Solitaire pairs an exceptional VVS1 E-colour round brilliant diamond with delicate micro-pave shoulders forged in solid 18K hallmarked gold.',98500,89900,11200,'Gold & Diamond','Yellow Gold','18K',ARRAY['14K','18K','22K'],4.8,'Diamond','Engagement',ARRAY['8','10','12','14','16'],true,true,false,14,'/images/cat-rings.jpg','/images/prod-emerald-ring.jpg'),
    ('Maharani Colombian Emerald Ring','maharani-colombian-emerald-ring','SAM-RNG-002',v_rings,v_raj,'Vivid emerald-cut green emerald framed by a shimmering halo of natural diamonds.','A regal cocktail statement reminiscent of royal heirloom vaults featuring a vivid 2.2-carat step-cut emerald inside a full-cut diamond halo.',142000,129500,16500,'Gold & Gemstone','Yellow Gold','18K',ARRAY['14K','18K'],6.4,'Emerald','Festive',ARRAY['10','12','14','16','18'],true,false,true,7,'/images/prod-emerald-ring.jpg','/images/cat-rings.jpg'),
    ('Celeste Rose Gold Eternity Band','celeste-rose-gold-eternity-band','SAM-RNG-003',v_rings,v_aur,'Minimalist diamond band forged in warm 18K rose gold for effortless stacking.','Hand-finished with seamless comfort-fit interior edges and 18 round brilliant diamonds along its crown.',46000,41900,6200,'Gold & Diamond','Rose Gold','18K',ARRAY['14K','18K'],3.1,'Diamond','Daily Wear',ARRAY['8','10','12','14','16'],false,false,true,18,'/images/cat-rings.jpg','/images/prod-emerald-ring.jpg'),
    ('Rajwada Polki Layered Haar','rajwada-polki-layered-haar','SAM-NCK-001',v_neck,v_raj,'Hand-set uncut polki diamonds cascaded along 22K BIS 916 gold filigree links.','Over 120 hours of master karigar artistry culminate in this majestic layered polki haar foil-backed in traditional jadau style.',385000,352000,42000,'Gold & Polki','Yellow Gold','22K',ARRAY['18K','22K'],48.6,'Polki','Bridal',ARRAY['18 inch','20 inch','22 inch'],true,true,false,4,'/images/cat-necklaces.jpg','/images/prod-pearl-choker.jpg'),
    ('Nizam Kundan & Pearl Choker','nizam-kundan-pearl-choker','SAM-NCK-002',v_neck,v_raj,'Luminous South Sea pearl drops suspending an heirloom 22K kundan collar.','Evoking storied pearl ateliers, pairing fine 22K gold kundan work with hand-strung lustrous South Sea pearls.',268000,245000,29500,'Gold & Pearl','Yellow Gold','22K',ARRAY['18K','22K'],34.2,'Pearl','Bridal',ARRAY['Adjustable'],true,true,true,6,'/images/prod-pearl-choker.jpg','/images/cat-necklaces.jpg'),
    ('Parampara Lakshmi Coin Haar','parampara-lakshmi-coin-haar','SAM-NCK-003',v_neck,v_par,'Antique matte 22K temple gold kasu haar accented with Burmese ruby cabochons.','A timeless South Indian heirloom brought to life in rich geru-finished 22K gold with hand-stamped Lakshmi coins.',315000,294000,34000,'Gold','Antique Gold','22K',ARRAY['22K'],42.5,'Ruby','Festive',ARRAY['22 inch','24 inch'],true,false,true,5,'/images/cat-necklaces.jpg','/images/cat-bridal.jpg'),
    ('Devika Pearl Chandbali Jhumkas','devika-pearl-chandbali-jhumkas','SAM-EAR-001',v_ear,v_raj,'Crescent moon chandbalis crowned with pearls and uncut diamond clusters.','Balanced for effortless all-evening comfort in 22K hallmarked gold with natural pearl droplets.',92000,84500,11800,'Gold & Pearl','Yellow Gold','22K',ARRAY['18K','22K'],13.8,'Pearl','Festive',ARRAY['Standard'],true,true,false,12,'/images/cat-earrings.jpg','/images/prod-pearl-choker.jpg'),
    ('Meenakshi Ruby Drop Jhumkas','meenakshi-ruby-drop-jhumkas','SAM-EAR-002',v_ear,v_par,'Heritage 22K gold bell jhumkas illuminated by deep pigeon-blood rubies.','Rich crimson rubies meet intricately granulated 22K gold domes adorned with delicate seed-pearl ghungroos.',118000,108500,13900,'Gold & Gemstone','Yellow Gold','22K',ARRAY['18K','22K'],16.2,'Ruby','Bridal',ARRAY['Standard'],false,true,true,9,'/images/cat-earrings.jpg','/images/cat-bridal.jpg'),
    ('Noor Solitaire Diamond Studs','noor-solitaire-diamond-studs','SAM-EAR-003',v_ear,v_noor,'Classic four-prong 0.80 ctw IGI certified diamond studs in 18K gold.','Matched by hand for identical brilliance, fire, and proportions in VVS2 F-colour natural diamonds.',72000,65900,7500,'Gold & Diamond','White Gold','18K',ARRAY['14K','18K'],2.9,'Diamond','Daily Wear',ARRAY['Standard'],false,true,false,20,'/images/cat-rings.jpg','/images/cat-earrings.jpg'),
    ('Lumière Diamond Tennis Bracelet','lumiere-diamond-tennis-bracelet','SAM-BRC-001',v_brc,v_noor,'Fluid ribbon of 2.8 ctw round brilliant diamonds articulated in 18K gold.','Supple, luminous, and crafted to move like silk around the wrist with dual-safety concealed box clasp.',215000,196000,22000,'Gold & Diamond','Yellow Gold','18K',ARRAY['14K','18K'],11.4,'Diamond','Party',ARRAY['6.5 inch','7 inch','7.5 inch'],true,true,false,8,'/images/cat-bracelets.jpg','/images/cat-bangles.jpg'),
    ('Aurelia Marquise Hinged Bangle','aurelia-marquise-hinged-bangle','SAM-BRC-002',v_brc,v_aur,'Sculpted oval bangle encrusted with alternating marquise and round diamonds.','An architectural statement forged for stackable versatility with a seamless hinge and flush lock.',164000,149500,17500,'Gold & Diamond','Yellow Gold','18K',ARRAY['14K','18K'],14.2,'Diamond','Party',ARRAY['2.4','2.6','2.8'],false,false,true,10,'/images/cat-bracelets.jpg','/images/hero-collections.jpg'),
    ('Virasat Filigree Gold Kadas (Pair)','virasat-filigree-gold-kadas','SAM-BNG-001',v_bng,v_par,'Pair of intricately hand-carved 22K antique gold bridal kadas with screw clasp.','Heirloom bridal kadas showcasing deep floral engraving and beaded borders in 22K hallmarked gold.',295000,274000,31000,'Gold','Antique Gold','22K',ARRAY['22K'],38.0,'None','Bridal',ARRAY['2.4','2.6','2.8'],true,true,false,6,'/images/cat-bangles.jpg','/images/hero-collections.jpg'),
    ('Kaveri Diamond Studded Bangle','kaveri-diamond-studded-bangle','SAM-BNG-002',v_bng,v_noor,'Single luxury diamond-studded oval bangle balancing poise and everyday gleam.','Micro-set diamonds sweep seamlessly across the top arc of this polished 18K gold bangle.',138000,125000,15200,'Gold & Diamond','Yellow Gold','18K',ARRAY['14K','18K'],12.6,'Diamond','Festive',ARRAY['2.4','2.6','2.8'],false,false,true,11,'/images/cat-bracelets.jpg','/images/cat-bangles.jpg'),
    ('Kamala Diamond Lotus Mangalsutra','kamala-diamond-lotus-mangalsutra','SAM-MNG-001',v_mng,v_aur,'Sacred lotus motif sculpted in 18K gold and diamonds on delicate black beads.','Our signature Samruddhi emblem reimagined as a modern daily-wear mangalsutra symbolizing prosperity.',78500,71900,9400,'Gold & Diamond','Yellow Gold','18K',ARRAY['14K','18K','22K'],8.6,'Diamond','Daily Wear',ARRAY['16 inch','18 inch'],true,true,true,15,'/images/cat-mangalsutras.jpg','/images/cat-pendants.jpg'),
    ('Ananya Classic Vati Mangalsutra','ananya-classic-vati-mangalsutra','SAM-MNG-002',v_mng,v_par,'Traditional double-vati 22K gold mangalsutra with fine diamond-cut accents.','Honouring Maharashtrian heritage in pure 22K BIS 916 gold with hand-polished black bead chains.',112000,104500,11500,'Gold','Yellow Gold','22K',ARRAY['18K','22K'],14.5,'None','Festive',ARRAY['18 inch','20 inch','24 inch'],false,false,false,9,'/images/cat-mangalsutras.jpg','/images/hero-collections.jpg'),
    ('Samruddhi Lotus Medallion Pendant','samruddhi-lotus-medallion-pendant','SAM-PND-001',v_pnd,v_aur,'Signature 18K gold and diamond lotus medallion suspended on a fine cable chain.','Crafted in homage to the Samruddhi crest, blending brushed gold petals with pave-set natural diamonds.',54000,48900,6800,'Gold & Diamond','Yellow Gold','18K',ARRAY['14K','18K','22K'],5.2,'Diamond','Daily Wear',ARRAY['16 inch','18 inch'],true,true,true,16,'/images/cat-pendants.jpg','/images/cat-mangalsutras.jpg'),
    ('Royal Padmavati Bridal Trousseau','royal-padmavati-bridal-trousseau','SAM-BRD-001',v_brd,v_raj,'Complete bridal ensemble: kundan choker, layered rani haar, jhumkas & maang tikka.','Our crown jewel bridal set created for the unforgettable wedding walk in BIS 916 hallmarked 22K gold.',685000,625000,72000,'Gold & Polki','Yellow Gold','22K',ARRAY['22K'],86.4,'Polki','Bridal',ARRAY['Adjustable Bridal Fit'],true,true,true,3,'/images/cat-bridal.jpg','/images/hero-bridal.jpg'),
    ('Surya Antique Bridal Choker Set','surya-antique-bridal-choker-set','SAM-BRD-002',v_brd,v_par,'Hand-embossed 22K temple gold bridal choker with ruby accents and matching jhumkas.','Sculpted with sacred peacock and lotus motifs in deep matte antique finish with vibrant ruby cabochons.',445000,412000,48000,'Gold & Gemstone','Antique Gold','22K',ARRAY['22K'],58.2,'Ruby','Bridal',ARRAY['Adjustable Bridal Fit'],false,false,true,2,'/images/cat-bridal.jpg','/images/cat-necklaces.jpg')
  ) AS t(name,slug,sku,cat_id,col_id,sdesc,ldesc,bprice,dprice,mchg,mat,metal,dpurity,purities,wt,gem,occ,sizes,feat,bs,na,stk,img1,img2)
  LOOP
    INSERT INTO public.products (
      name, slug, sku, category_id, collection_id, short_description, description,
      base_price, discount_price, making_charges, material, metal, default_purity,
      purity_options, weight_grams, gemstone, occasion, sizes,
      is_featured, is_best_seller, is_new_arrival, is_active, rating_avg, rating_count
    ) VALUES (
      rec.name, rec.slug, rec.sku, rec.cat_id, rec.col_id, rec.sdesc, rec.ldesc,
      rec.bprice, rec.dprice, rec.mchg, rec.mat, rec.metal, rec.dpurity,
      rec.purities, rec.wt, rec.gem, rec.occ, rec.sizes,
      rec.feat, rec.bs, rec.na, true, 4.9, 12
    )
    ON CONFLICT (slug) DO NOTHING
    RETURNING id INTO v_pid;

    IF v_pid IS NOT NULL THEN
      INSERT INTO public.inventory (product_id, stock_quantity, low_stock_threshold)
      VALUES (v_pid, rec.stk, 3)
      ON CONFLICT (product_id) DO NOTHING;

      INSERT INTO public.product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES
        (v_pid, rec.img1, rec.name, true, 1),
        (v_pid, rec.img2, rec.name || ' — alternate view', false, 2);
    END IF;
  END LOOP;
END $$;

-- ==================== SAMPLE FEATURED REVIEWS ====================
DO $$
DECLARE
  p_brd uuid; p_rng uuid; p_mng uuid; p_chk uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.reviews) THEN
    SELECT id INTO p_brd FROM public.products WHERE slug = 'royal-padmavati-bridal-trousseau';
    SELECT id INTO p_rng FROM public.products WHERE slug = 'aanya-solitaire-diamond-ring';
    SELECT id INTO p_mng FROM public.products WHERE slug = 'kamala-diamond-lotus-mangalsutra';
    SELECT id INTO p_chk FROM public.products WHERE slug = 'nizam-kundan-pearl-choker';

    INSERT INTO public.reviews (product_id, reviewer_name, reviewer_location, rating, title, comment, is_verified, is_approved, is_featured) VALUES
      (p_brd, 'Meera Kulkarni', 'Pune', 5, 'An unforgettable bridal heirloom', 'My daughter wore the Royal Padmavati trousseau for her wedding and every guest was mesmerised. The finishing, hallmark transparency, and warm family service at Samruddhi are unmatched.', true, true, true),
      (p_rng, 'Rohan & Aditi Deshmukh', 'Mumbai', 5, 'Pure brilliance and IGI certification', 'We ordered the Aanya solitaire ring online after a quick WhatsApp consultation. Insured delivery reached Mumbai in 48 hours and the packaging felt truly international.', true, true, true),
      (p_mng, 'Priya Nair', 'Bengaluru', 5, 'Graceful for every single day', 'The Kamala lotus mangalsutra is so lightweight yet catches the light beautifully. I never take it off! Transparent price breakup gave me complete confidence.', true, true, true),
      (p_chk, 'Shraddha Joshi', 'Hyderabad', 5, 'Lustrous pearls & regal kundan', 'Photos do not do justice to the South Sea pearl lustre on the Nizam choker. Samruddhi has become our trusted family jeweller even from another city.', true, true, true);
  END IF;
END $$;
