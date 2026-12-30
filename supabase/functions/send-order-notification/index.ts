import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const fromEmail = Deno.env.get("NOTIFICATION_FROM_EMAIL") || "Samruddhi Jewellers <orders@samruddhijewellers.com>";
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!resendKey) {
      return new Response(
        JSON.stringify({ sent: false, reason: "EMAIL_PROVIDER_NOT_CONFIGURED" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { orderNumber } = await req.json();
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { data: order } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("order_number", orderNumber)
      .single();

    if (!order) {
      return new Response(JSON.stringify({ sent: false, reason: "ORDER_NOT_FOUND" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const itemsHtml = (order.order_items || [])
      .map(
        (i: { product_name: string; quantity: number; selected_purity: string; total_price: number }) =>
          `<tr><td style="padding:8px 0;border-bottom:1px solid #E6DAC8;">${i.product_name} (${i.selected_purity} × ${i.quantity})</td><td style="padding:8px 0;border-bottom:1px solid #E6DAC8;text-align:right;">₹${Number(i.total_price).toLocaleString("en-IN")}</td></tr>`
      )
      .join("");

    const html = `
      <div style="font-family:Georgia,serif;background:#FAF7F2;padding:32px;color:#141210;">
        <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #C8A96A;padding:32px;">
          <h1 style="margin:0 0 8px;font-weight:normal;color:#5B141A;">Samruddhi Family Showroom</h1>
          <p style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#9E7D3D;margin:0 0 24px;">Order Confirmation • ${order.order_number}</p>
          <p style="font-family:sans-serif;font-size:14px;line-height:1.6;">Dear ${order.customer_name},<br/>Thank you for choosing Samruddhi. Your fine jewellery order has been received by our showroom vault team.</p>
          <table style="width:100%;border-collapse:collapse;font-family:sans-serif;font-size:13px;margin:20px 0;">
            ${itemsHtml}
            <tr><td style="padding-top:12px;font-weight:bold;">Total Payable</td><td style="padding-top:12px;text-align:right;font-weight:bold;">₹${Number(order.total_amount).toLocaleString("en-IN")}</td></tr>
          </table>
          <p style="font-family:sans-serif;font-size:12px;color:#6E655B;">Payment Method: ${String(order.payment_method).toUpperCase()} • Status: ${order.status}</p>
        </div>
      </div>
    `;

    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [order.customer_email],
        subject: `Order Confirmed — ${order.order_number} | Samruddhi Family Showroom`,
        html,
      }),
    });

    return new Response(JSON.stringify({ sent: resp.ok }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ sent: false, message: err instanceof Error ? err.message : "Error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
