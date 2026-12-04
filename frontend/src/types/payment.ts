export interface BehaviourSignals {
  session_duration_ms: number;
  amount_entry_ms: number;
  mean_typing_interval_ms: number;
  backspace_count: number;
  paste_count: number;
  pause_count: number;
  field_corrections: number;
  navigation_back_count: number;
}

export interface SyntheticBeneficiary {
  id: string;
  name: string;
  upi: string;
  bank: string;
  is_new: boolean;
}

export interface PaymentAssessRequest {
  session_id: string;
  recipient_id: string;
  recipient_name: string;
  recipient_upi: string;
  is_new_beneficiary: boolean;
  amount: number;
  currency: string;
  note?: string;
  behaviour: BehaviourSignals;
}

export interface PaymentAssessResponse {
  risk_score: number;
  behaviour_risk_score: number;
  risk_level: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  decision: string;
  reasons: string[];
  is_simulation: boolean;
}

export interface PaymentTransactionRecord {
  id: string;
  session_id: string;
  recipient_name: string;
  recipient_upi: string;
  is_new_beneficiary: boolean;
  amount: number;
  currency: string;
  risk_score: number;
  risk_level: "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
  decision: string;
  reasons: string[];
  status: string;
  created_at: string;
  is_simulation: boolean;
}
