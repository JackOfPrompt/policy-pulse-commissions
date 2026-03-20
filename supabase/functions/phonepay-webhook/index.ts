import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { crypto } from "https://deno.land/std@0.168.0/crypto/mod.ts";

serve(async (req: Request) => {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const body = await req.text();
    const payload = JSON.parse(body);

    // Verify HMAC signature from PhonePe (X-Verify header)
    const xVerify   = req.headers.get("X-Verify") || "";
    const secretKey = Deno.env.get("PHONEPE_WEBHOOK_SECRET")!;
    const encoder   = new TextEncoder();
    const cryptoKey = await crypto.subtle.importKey(
      "raw", encoder.encode(secretKey),
      { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
    );
    const signature = await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(body));
    const hashHex   = Array.from(new Uint8Array(signature))
      .map(b => b.toString(16).padStart(2, "0")).join("");

    if (hashHex !== xVerify) {
      console.warn("Webhook signature mismatch — possible tampered request");
      return new Response("Unauthorized", { status: 401 });
    }

    const merchantOrderId = payload.payload?.merchantOrderId;
    const state           = payload.payload?.state;
    const transactionId   = payload.payload?.paymentDetails?.[0]?.transactionId;
    const paymentMode     = payload.payload?.paymentDetails?.[0]?.paymentMode;

    // Store raw event first (idempotent)
    await supabase.from("payment_webhook_events").insert({
      event_type:        payload.type,
      merchant_order_id: merchantOrderId,
      raw_payload:       payload,
      processed:         false,
    });

    if (!merchantOrderId) {
      return new Response("OK", { status: 200 });
    }

    // Fetch session
    const { data: session } = await supabase
      .from("payment_sessions")
      .select("invoice_id, org_id, amount_inr")
      .eq("merchant_order_id", merchantOrderId)
      .single();

    if (!session) {
      console.warn("No session for order:", merchantOrderId);
      return new Response("OK", { status: 200 });
    }

    const statusMap: Record<string, string> = {
      COMPLETED: "paid", FAILED: "failed",
      EXPIRED: "expired", PENDING: "pending",
    };

    // Update session
    await supabase.from("payment_sessions").update({
      status:             statusMap[state] || state?.toLowerCase(),
      phonepe_state:      state,
      phonepe_payment_id: transactionId,
      payment_instrument: paymentMode,
      raw_response:       payload.payload,
      updated_at:         new Date().toISOString(),
    }).eq("merchant_order_id", merchantOrderId);

    if (state === "COMPLETED") {
      await supabase.from("billing_invoices").update({
        status:             "paid",
        paid_at:            new Date().toISOString(),
        phonepe_payment_id: transactionId,
        phonepe_order_id:   merchantOrderId,
      }).eq("id", session.invoice_id);

      await supabase.from("organizations").update({ status: "active" })
        .eq("id", session.org_id).eq("status", "trial");

      await supabase.from("audit_logs").insert({
        org_id:     session.org_id,
        action:     "billing.webhook_payment_completed",
        table_name: "billing_invoices",
        record_id:  session.invoice_id,
        new_data: {
          merchant_order_id: merchantOrderId,
          transaction_id:    transactionId,
          amount:            session.amount_inr,
          mode:              paymentMode,
        },
      });

    } else if (state === "FAILED") {
      await supabase.from("billing_invoices")
        .update({ status: "pending" })
        .eq("id", session.invoice_id)
        .eq("status", "paid")
        .is("paid_at", null);
    }

    // Mark webhook processed
    await supabase.from("payment_webhook_events")
      .update({ processed: true })
      .eq("merchant_order_id", merchantOrderId);

    return new Response("OK", { status: 200 });

  } catch (err: any) {
    console.error("Webhook handler error:", err);
    return new Response("Error", { status: 500 });
  }
});
