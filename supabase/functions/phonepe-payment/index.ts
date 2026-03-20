import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const PHONEPE_TOKEN_URL =
  "https://api.phonepe.com/apis/identity-manager/v1/oauth/token";
const PHONEPE_ORDER_URL =
  "https://api.phonepe.com/apis/pg/checkout/v2/pay";
const PHONEPE_STATUS_URL =
  "https://api.phonepe.com/apis/pg/checkout/v2/order";

async function getPhonePeAccessToken(): Promise<string> {
  const clientId = Deno.env.get("PHONEPE_CLIENT_ID");
  const clientSecret = Deno.env.get("PHONEPE_CLIENT_SECRET");

  if (!clientId) throw new Error("PHONEPE_CLIENT_ID is not configured");
  if (!clientSecret) throw new Error("PHONEPE_CLIENT_SECRET is not configured");

  const res = await fetch(PHONEPE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_version: "1",
      client_secret: clientSecret,
      grant_type: "client_credentials",
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    console.error("PhonePe token error:", JSON.stringify(data));
    throw new Error(
      `PhonePe token request failed [${res.status}]: ${JSON.stringify(data)}`
    );
  }

  return data.access_token;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Authenticate caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action } = body;

    // ─── ACTION: initiate ────────────────────────────────
    if (action === "initiate") {
      const { invoice_id, org_id, amount_inr, redirect_url } = body;

      if (!invoice_id || !org_id || !amount_inr) {
        return new Response(
          JSON.stringify({ error: "Missing required fields" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Get PhonePe access token
      const accessToken = await getPhonePeAccessToken();

      const amountPaise = Math.round(amount_inr * 100);
      const merchantOrderId = `WN-${org_id.slice(0, 8)}-${Date.now()}`;

      // Create PhonePe order
      const orderPayload = {
        merchantOrderId,
        amount: amountPaise,
        expireAfter: 1200, // 20 minutes
        metaInfo: {
          udf1: org_id,
          udf2: invoice_id,
        },
        paymentFlow: {
          type: "PG_CHECKOUT",
          merchantUrls: {
            redirectUrl:
              redirect_url || `${supabaseUrl}/functions/v1/phonepe-payment`,
          },
        },
      };

      const orderRes = await fetch(PHONEPE_ORDER_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `O-Bearer ${accessToken}`,
        },
        body: JSON.stringify(orderPayload),
      });

      const orderData = await orderRes.json();

      if (!orderRes.ok) {
        console.error("PhonePe order error:", JSON.stringify(orderData));
        throw new Error(
          `PhonePe order failed [${orderRes.status}]: ${JSON.stringify(orderData)}`
        );
      }

      // Save payment session
      const { error: insertError } = await supabase
        .from("payment_sessions")
        .insert({
          org_id,
          invoice_id,
          merchant_order_id: merchantOrderId,
          phonepe_order_id: orderData.orderId || merchantOrderId,
          amount_inr,
          amount_paise: amountPaise,
          status: "initiated",
          redirect_url: orderData.redirectUrl || null,
        });

      if (insertError) console.error("Session insert error:", insertError);

      return new Response(
        JSON.stringify({
          success: true,
          merchantOrderId,
          orderId: orderData.orderId,
          redirectUrl: orderData.redirectUrl,
          checkoutUrl: orderData.redirectUrl,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // ─── ACTION: check_status ────────────────────────────
    if (action === "check_status") {
      const { merchant_order_id, org_id } = body;

      if (!merchant_order_id || !org_id) {
        return new Response(
          JSON.stringify({ error: "Missing merchant_order_id or org_id" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const accessToken = await getPhonePeAccessToken();

      const statusRes = await fetch(
        `${PHONEPE_STATUS_URL}/${merchant_order_id}/status`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `O-Bearer ${accessToken}`,
          },
        }
      );

      const statusData = await statusRes.json();

      if (!statusRes.ok) {
        console.error("PhonePe status error:", JSON.stringify(statusData));
        throw new Error(
          `PhonePe status check failed [${statusRes.status}]: ${JSON.stringify(statusData)}`
        );
      }

      // Update payment session
      const paymentState = statusData.state || statusData.status;
      const isCompleted =
        paymentState === "COMPLETED" || paymentState === "SUCCESS";

      await supabase
        .from("payment_sessions")
        .update({
          phonepe_state: paymentState,
          phonepe_payment_id: statusData.paymentDetails?.[0]?.transactionId || null,
          payment_instrument:
            statusData.paymentDetails?.[0]?.paymentMode || null,
          status: isCompleted ? "paid" : paymentState?.toLowerCase() || "pending",
          raw_response: statusData,
          updated_at: new Date().toISOString(),
        })
        .eq("merchant_order_id", merchant_order_id)
        .eq("org_id", org_id);

      // If paid, update the invoice
      if (isCompleted) {
        // Get the session to find invoice_id
        const { data: session } = await supabase
          .from("payment_sessions")
          .select("invoice_id")
          .eq("merchant_order_id", merchant_order_id)
          .eq("org_id", org_id)
          .single();

        if (session?.invoice_id) {
          await supabase
            .from("billing_invoices")
            .update({
              status: "paid",
              paid_at: new Date().toISOString(),
              phonepe_order_id: merchant_order_id,
              phonepe_payment_id:
                statusData.paymentDetails?.[0]?.transactionId || null,
            })
            .eq("id", session.invoice_id)
            .eq("org_id", org_id);
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          state: paymentState,
          isPaid: isCompleted,
          details: statusData,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: "Invalid action. Use 'initiate' or 'check_status'" }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error: unknown) {
    console.error("PhonePe payment error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
