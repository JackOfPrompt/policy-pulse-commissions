import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

    const { merchant_order_id, org_id } = await req.json();

    // Step 1: Get OAuth token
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
      return new Response(
        JSON.stringify({ error: "Token fetch failed" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const tokenData = await tokenRes.json();
    const authHeader = `${tokenData.token_type} ${tokenData.access_token}`;

    // Step 2: Check order status
    const statusRes = await fetch(
      `https://api.phonepe.com/apis/pg/checkout/v2/order/${merchant_order_id}/status`,
      {
        method: "GET",
        headers: { Authorization: authHeader },
      }
    );

    if (!statusRes.ok) {
      return new Response(
        JSON.stringify({ error: "Status check failed" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const statusData = await statusRes.json();
    const phonePeState = statusData.state;

    const statusMap: Record<string, string> = {
      COMPLETED: "paid",
      FAILED:    "failed",
      EXPIRED:   "expired",
      PENDING:   "pending",
      INITIATED: "initiated",
    };
    const ourStatus = statusMap[phonePeState] || "pending";

    // Step 3: Update payment session
    const { data: session } = await supabase
      .from("payment_sessions")
      .update({
        status:             ourStatus,
        phonepe_state:      phonePeState,
        payment_instrument: statusData.paymentDetails?.[0]?.paymentMode || null,
        phonepe_payment_id: statusData.paymentDetails?.[0]?.transactionId || null,
        raw_response:       statusData,
        updated_at:         new Date().toISOString(),
      })
      .eq("merchant_order_id", merchant_order_id)
      .eq("org_id", org_id)
      .select("invoice_id, amount_inr")
      .single();

    // Step 4: If COMPLETED → mark invoice paid + activate org
    if (phonePeState === "COMPLETED" && session?.invoice_id) {
      await supabase
        .from("billing_invoices")
        .update({
          status:             "paid",
          paid_at:            new Date().toISOString(),
          phonepe_payment_id: statusData.paymentDetails?.[0]?.transactionId,
          phonepe_order_id:   merchant_order_id,
        })
        .eq("id", session.invoice_id);

      await supabase
        .from("organizations")
        .update({ status: "active" })
        .eq("id", org_id)
        .eq("status", "trial");

      await supabase.from("audit_logs").insert({
        org_id,
        action:     "billing.payment_completed",
        table_name: "billing_invoices",
        record_id:  session.invoice_id,
        new_data: {
          merchant_order_id,
          amount:     session.amount_inr,
          payment_id: statusData.paymentDetails?.[0]?.transactionId,
          mode:       statusData.paymentDetails?.[0]?.paymentMode,
        },
      });
    }

    return new Response(
      JSON.stringify({
        state:           phonePeState,
        status:          ourStatus,
        invoice_id:      session?.invoice_id,
        amount:          session?.amount_inr,
        payment_details: statusData.paymentDetails?.[0] || null,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
