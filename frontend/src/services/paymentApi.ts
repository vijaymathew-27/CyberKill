import type {
  PaymentAssessRequest,
  PaymentAssessResponse,
  PaymentTransactionRecord,
} from "../types/payment";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

export async function assessPayment(
  payload: PaymentAssessRequest
): Promise<PaymentAssessResponse> {
  const res = await fetch(`${API_BASE}/payment/assess`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Risk assessment failed (${res.status})`);
  }
  return res.json() as Promise<PaymentAssessResponse>;
}

export async function simulatePayment(
  payload: PaymentAssessRequest
): Promise<PaymentTransactionRecord> {
  const res = await fetch(`${API_BASE}/payment/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Simulated payment failed (${res.status})`);
  }
  return res.json() as Promise<PaymentTransactionRecord>;
}

export async function fetchPaymentHistory(
  limit = 20
): Promise<PaymentTransactionRecord[]> {
  const res = await fetch(`${API_BASE}/payment/history?limit=${limit}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch payment history (${res.status})`);
  }
  return res.json() as Promise<PaymentTransactionRecord[]>;
}
