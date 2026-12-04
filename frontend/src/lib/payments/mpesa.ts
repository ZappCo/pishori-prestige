import { normalizeKenyanPhone } from "@/lib/validation";

export interface MpesaConfig {
  env: "sandbox" | "production";
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  passkey: string;
  callbackUrl: string;
}

export function getMpesaConfig(): MpesaConfig | null {
  const consumerKey = process.env.MPESA_CONSUMER_KEY?.trim();
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET?.trim();
  const shortcode = process.env.MPESA_SHORTCODE?.trim();
  const passkey = process.env.MPESA_PASSKEY?.trim();
  const callbackUrl =
    process.env.MPESA_CALLBACK_URL?.trim() ||
    (process.env.NEXT_PUBLIC_APP_URL ? `${process.env.NEXT_PUBLIC_APP_URL}/api/payments/mpesa/callback` : "");

  if (!consumerKey || !consumerSecret || !shortcode || !passkey || !callbackUrl) {
    return null;
  }

  return {
    env: process.env.MPESA_ENV === "production" ? "production" : "sandbox",
    consumerKey,
    consumerSecret,
    shortcode,
    passkey,
    callbackUrl,
  };
}

function getBaseUrl(env: "sandbox" | "production"): string {
  return env === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke";
}

function formatTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    date.getFullYear().toString() +
    pad(date.getMonth() + 1) +
    pad(date.getDate()) +
    pad(date.getHours()) +
    pad(date.getMinutes()) +
    pad(date.getSeconds())
  );
}

export async function getMpesaAccessToken(config: MpesaConfig): Promise<string> {
  const credentials = Buffer.from(`${config.consumerKey}:${config.consumerSecret}`).toString("base64");
  const res = await fetch(
    `${getBaseUrl(config.env)}/oauth/v1/generate?grant_type=client_credentials`,
    {
      method: "GET",
      headers: {
        Authorization: `Basic ${credentials}`,
      },
      cache: "no-store",
    }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Daraja OAuth failed (${res.status}): ${text}`);
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error("Daraja OAuth response did not include an access token.");
  }
  return data.access_token;
}

export interface StkPushResponse {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResponseCode: string;
  ResponseDescription: string;
  CustomerMessage: string;
}

export async function initiateMpesaStkPush(params: {
  orderNumber: string;
  amountKes: number;
  phoneNumber: string;
}): Promise<StkPushResponse> {
  const config = getMpesaConfig();
  if (!config) {
    throw new Error("MPESA_NOT_CONFIGURED");
  }

  const accessToken = await getMpesaAccessToken(config);
  const timestamp = formatTimestamp();
  const password = Buffer.from(`${config.shortcode}${config.passkey}${timestamp}`).toString("base64");
  const normalizedPhone = normalizeKenyanPhone(params.phoneNumber);
  const amount = Math.max(1, Math.round(params.amountKes));

  const payload = {
    BusinessShortCode: config.shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline",
    Amount: amount,
    PartyA: normalizedPhone,
    PartyB: config.shortcode,
    PhoneNumber: normalizedPhone,
    CallBackURL: config.callbackUrl,
    AccountReference: params.orderNumber.slice(0, 12),
    TransactionDesc: `Pishori Prestige ${params.orderNumber}`,
  };

  const res = await fetch(`${getBaseUrl(config.env)}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const data = (await res.json()) as Partial<StkPushResponse> & { errorMessage?: string };
  if (!res.ok || data.ResponseCode !== "0" || !data.CheckoutRequestID) {
    throw new Error(data.errorMessage || data.ResponseDescription || "Failed to initiate M-Pesa STK Push.");
  }

  return data as StkPushResponse;
}

export async function queryMpesaStkStatus(checkoutRequestId: string): Promise<{
  ResultCode?: string;
  ResultDesc?: string;
}> {
  const config = getMpesaConfig();
  if (!config) {
    throw new Error("MPESA_NOT_CONFIGURED");
  }
  const accessToken = await getMpesaAccessToken(config);
  const timestamp = formatTimestamp();
  const password = Buffer.from(`${config.shortcode}${config.passkey}${timestamp}`).toString("base64");

  const res = await fetch(`${getBaseUrl(config.env)}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      BusinessShortCode: config.shortcode,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    }),
    cache: "no-store",
  });

  return (await res.json()) as { ResultCode?: string; ResultDesc?: string };
}
