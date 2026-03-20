import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

interface InitiatePaymentRequest {
  invoice_id: string;
  org_id: string;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { invoice_id, org_id }: InitiatePaymentRequest = await req.json();

    // Step 1: Validate invoice
    const { data: invoice, error: invoiceError } = await supabase
      .from("billing_invoices")
      .select("*, organizations(name, email, gstin, slug)")
      .eq("id", invoice_id)
      .eq("org_id", org_id)
      .in("status", ["pending", "overdue"])
      .single();

    if (invoiceError || !invoice) {
      return new Response(
        JSON.stringify({ error: "Invoice not found or already paid" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Step 2: Generate unique merchant order ID
    const merchantOrderId = `WN-${invoice.invoice_number}-${Date.now()}`;
    const amountInPaise = Math.round(invoice.total_amount * 100);

    // Step 3: Get PhonePe OAuth token
    const tokenPayload = new URLSearchParams({
      client_id:      Deno.env.get("PHONEPE_CLIENT_ID")!,
      client_version: "1",
      client_secret:  Deno.env.get("PHONEPE_CLIENT_SECRET")!,
      grant_type:     "client_credentials",
    });

    const tokenRes = await fetch(
      "https://api.phonepe.com/apis/identity-manager/v1/oauth/token",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: tokenPayload,
      }
    );

    if (!tokenRes.ok) {
      const err = await tokenRes.text();
      console.error("PhonePe token error:", err);
      return new Response(
        JSON.stringify({ error: "Payment gateway authentication failed" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const tokenData = await tokenRes.json();
    const authHeader = `${tokenData.token_type} ${tokenData.access_token}`;

    // Step 4: Initiate PhonePe payment
    const appBaseUrl = Deno.env.get("APP_BASE_URL")!;

    const paymentPayload = {
      merchantOrderId,
      amount: amountInPaise,
      expireAfter: 1800,
      metaInfo: {
        udf1: invoice.org_id,
        udf2: invoice_id,
        udf3: invoice.invoice_number,
        udf4: invoice.month.toString(),
        udf5: invoice.year.toString(),
      },
      paymentFlow: {
        type: "PG_CHECKOUT",
        message: `WorkNest HRMS — ${invoice.invoice_number}`,
        merchantUrls: {
          redirectUrl: `${appBaseUrl}/billing/payment-status?order=${merchantOrderId}&invoice=${invoice_id}`,
        },
      },
    };

    const pgRes = await fetch(
      "https://api.phonepe.com/apis/pg/checkout/v2/pay",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: authHeader,
        },
        body: JSON.stringify(paymentPayload),
      }
    );

    if (!pgRes.ok) {
      const pgErr = await pgRes.text();
      console.error("PhonePe initiate error:", pgErr);
      return new Response(
        JSON.stringify({ error: "Payment initiation failed" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const pgData = await pgRes.json();

    // Step 5: Save session to DB
    await supabase.from("payment_sessions").insert({
      org_id,
      invoice_id,
      merchant_order_id: merchantOrderId,
      phonepe_order_id:  pgData.orderId,
      amount_paise:      amountInPaise,
      amount_inr:        invoice.total_amount,
      status:            "initiated",
      redirect_url:      pgData.redirectUrl || pgData.checkoutPageUrl,
      expires_at:        new Date(Date.now() + 1800 * 1000).toISOString(),
    });

    // Step 6: Tag invoice with order ID
    await supabase
      .from("billing_invoices")
      .update({ phonepe_order_id: merchantOrderId })
      .eq("id", invoice_id);

    return new Response(
      JSON.stringify({
        success:           true,
        merchant_order_id: merchantOrderId,
        phonepe_order_id:  pgData.orderId,
        redirect_url:      pgData.redirectUrl || pgData.checkoutPageUrl,
        amount_inr:        invoice.total_amount,
        invoice_number:    invoice.invoice_number,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (err: any) {
    console.error("Unexpected error:", err);
    return new Response(
      JSON.stringify({ error: "Internal error", message: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
