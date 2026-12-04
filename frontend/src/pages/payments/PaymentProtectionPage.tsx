import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  History,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Activity,
} from "lucide-react";
import { useBehaviourTracker } from "../../hooks/useBehaviourTracker";
import {
  assessPayment,
  fetchPaymentHistory,
  simulatePayment,
} from "../../services/paymentApi";
import type {
  PaymentAssessResponse,
  PaymentTransactionRecord,
  SyntheticBeneficiary,
} from "../../types/payment";

const SYNTHETIC_BENEFICIARIES: SyntheticBeneficiary[] = [
  { id: "ben-01", name: "Aarav Mehta (Trusted)", upi: "aarav.mehta@okaxis", bank: "Axis Bank", is_new: false },
  { id: "ben-02", name: "Priya Sharma (Trusted)", upi: "priya.s@okicici", bank: "ICICI Bank", is_new: false },
  { id: "ben-03", name: "Kiran Logistics (New)", upi: "kiran.logi@ybl", bank: "Yes Bank", is_new: true },
  { id: "ben-04", name: "SafeVault Escrow (New)", upi: "safevault.escrow@paytm", bank: "Paytm Payments", is_new: true },
];

type Step = "payee" | "amount" | "confirm" | "result";

function riskBadgeClass(level: string) {
  switch (level) {
    case "CRITICAL":
      return "bg-crit/15 text-crit border-crit/40";
    case "HIGH":
      return "bg-warn/15 text-warn border-warn/40";
    case "MODERATE":
      return "bg-warn/10 text-warn border-warn/30";
    default:
      return "bg-ok/15 text-ok border-ok/40";
  }
}

export function PaymentProtectionPage() {
  const queryClient = useQueryClient();
  const [sessionId] = useState(() => `sim-${Math.random().toString(36).slice(2, 10)}`);
  const [step, setStep] = useState<Step>("payee");
  const [selectedPayee, setSelectedPayee] = useState<SyntheticBeneficiary | null>(null);
  const [amountInput, setAmountInput] = useState("");
  const [note, setNote] = useState("");
  const [assessment, setAssessment] = useState<PaymentAssessResponse | null>(null);
  const [completedTx, setCompletedTx] = useState<PaymentTransactionRecord | null>(null);

  const { signals, recordKeyTiming, recordPaste, recordNavigationBack, reset } =
    useBehaviourTracker(sessionId);

  const historyQuery = useQuery({
    queryKey: ["payment-history"],
    queryFn: () => fetchPaymentHistory(15),
  });

  const assessMutation = useMutation({
    mutationFn: assessPayment,
    onSuccess: (data) => {
      setAssessment(data);
      setStep("confirm");
    },
  });

  const simulateMutation = useMutation({
    mutationFn: simulatePayment,
    onSuccess: (data) => {
      setCompletedTx(data);
      setStep("result");
      queryClient.invalidateQueries({ queryKey: ["payment-history"] });
    },
  });

  const parsedAmount = useMemo(() => Number(amountInput), [amountInput]);
  const isAmountValid = Number.isFinite(parsedAmount) && parsedAmount > 0;

  const handleAssessAndReview = () => {
    if (!selectedPayee || !isAmountValid) return;
    assessMutation.mutate({
      session_id: sessionId,
      recipient_id: selectedPayee.id,
      recipient_name: selectedPayee.name,
      recipient_upi: selectedPayee.upi,
      is_new_beneficiary: selectedPayee.is_new,
      amount: parsedAmount,
      currency: "INR",
      note: note.trim() || undefined,
      behaviour: signals,
    });
  };

  const handleConfirmSimulatedPayment = () => {
    if (!selectedPayee || !isAmountValid) return;
    simulateMutation.mutate({
      session_id: sessionId,
      recipient_id: selectedPayee.id,
      recipient_name: selectedPayee.name,
      recipient_upi: selectedPayee.upi,
      is_new_beneficiary: selectedPayee.is_new,
      amount: parsedAmount,
      currency: "INR",
      note: note.trim() || undefined,
      behaviour: signals,
    });
  };

  const handleReset = () => {
    setStep("payee");
    setSelectedPayee(null);
    setAmountInput("");
    setNote("");
    setAssessment(null);
    setCompletedTx(null);
    reset();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan/30 bg-cyan/10 px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-medium text-cyan">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>SIMULATION ONLY — NO REAL MONEY TRANSFERRED.</span>
        </div>
        <span className="text-xs text-muted">Session: {sessionId}</span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Mobile-first Payment Simulator */}
        <div className="lg:col-span-7">
          <div className="glass-panel rounded-xl p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CreditCard className="h-5 w-5 text-cyan" />
                <h2 className="text-base font-semibold text-ink">
                  Simulated Payment Flow
                </h2>
              </div>
              <span className="rounded bg-raised px-2.5 py-1 text-xs capitalize text-muted">
                Step: {step}
              </span>
            </div>

            {step === "payee" && (
              <div className="space-y-3">
                <p className="text-sm text-muted">
                  Select a synthetic beneficiary to begin:
                </p>
                <div className="grid grid-cols-1 gap-2.5">
                  {SYNTHETIC_BENEFICIARIES.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setSelectedPayee(b);
                        setStep("amount");
                      }}
                      className="flex cursor-pointer items-center justify-between rounded-lg border border-line bg-canvas/50 p-3.5 text-left transition hover:border-cyan/50 hover:bg-raised/60"
                    >
                      <div className="flex items-center gap-3">
                        {b.is_new ? (
                          <UserPlus className="h-5 w-5 text-warn" />
                        ) : (
                          <UserCheck className="h-5 w-5 text-ok" />
                        )}
                        <div>
                          <p className="text-sm font-medium text-ink">{b.name}</p>
                          <p className="text-xs text-muted">
                            {b.upi} • {b.bank}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          b.is_new
                            ? "bg-warn/15 text-warn"
                            : "bg-ok/15 text-ok"
                        }`}
                      >
                        {b.is_new ? "New" : "Trusted"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === "amount" && selectedPayee && (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    recordNavigationBack();
                    setStep("payee");
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted hover:text-ink"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Change recipient
                </button>

                <div className="rounded-lg border border-line bg-canvas/50 p-3">
                  <p className="text-xs text-muted">Paying to</p>
                  <p className="text-sm font-medium text-ink">
                    {selectedPayee.name} ({selectedPayee.upi})
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted">
                    Amount (INR)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    onKeyDown={(e) => recordKeyTiming(e.key)}
                    onPaste={() => recordPaste()}
                    placeholder="e.g. 2500"
                    className="glass-input w-full rounded-lg border border-line px-3.5 py-2.5 text-sm text-ink placeholder:text-faint focus:border-cyan/60 focus:ring-2 focus:ring-cyan/20 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted">
                    Note (optional)
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    onKeyDown={(e) => recordKeyTiming(e.key)}
                    onPaste={() => recordPaste()}
                    placeholder="Invoice or purpose"
                    className="glass-input w-full rounded-lg border border-line px-3.5 py-2.5 text-sm text-ink placeholder:text-faint focus:border-cyan/60 focus:ring-2 focus:ring-cyan/20 focus:outline-none"
                  />
                </div>

                {assessMutation.isError && (
                  <p role="alert" className="text-xs text-crit">
                    {(assessMutation.error as Error).message}
                  </p>
                )}

                <button
                  type="button"
                  disabled={!isAmountValid || assessMutation.isPending}
                  onClick={handleAssessAndReview}
                  className="btn-glow w-full cursor-pointer rounded-lg border border-brand/60 bg-brand px-4 py-2.5 text-sm font-semibold text-on-brand transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {assessMutation.isPending
                    ? "Running Risk Assessment..."
                    : "Review & Assess Risk"}
                </button>
              </div>
            )}

            {step === "confirm" && selectedPayee && assessment && (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    recordNavigationBack();
                    setStep("amount");
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted hover:text-ink"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Edit amount
                </button>

                <div
                  className={`rounded-lg border p-4 ${riskBadgeClass(assessment.risk_level)}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold">
                      {assessment.risk_level === "LOW" ? (
                        <ShieldCheck className="h-5 w-5" />
                      ) : (
                        <ShieldAlert className="h-5 w-5" />
                      )}
                      <span>Risk Level: {assessment.risk_level}</span>
                    </div>
                    <span className="text-xs font-mono">
                      Score: {(assessment.risk_score * 100).toFixed(0)}%
                    </span>
                  </div>
                  <p className="mt-1 text-xs opacity-90">
                    Decision: {assessment.decision}
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                    {assessment.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-line bg-canvas/50 p-4 text-sm">
                  <div className="flex justify-between py-1">
                    <span className="text-muted">Recipient</span>
                    <span className="font-medium text-ink">{selectedPayee.name}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-muted">Amount</span>
                    <span className="font-semibold text-ink">
                      INR {parsedAmount.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleReset}
                    className="flex-1 cursor-pointer rounded-lg border border-line bg-raised px-4 py-2.5 text-sm font-medium text-ink hover:bg-elevated"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={simulateMutation.isPending}
                    onClick={handleConfirmSimulatedPayment}
                    className="btn-glow flex-1 cursor-pointer rounded-lg border border-brand/60 bg-brand px-4 py-2.5 text-sm font-semibold text-on-brand transition hover:brightness-110 disabled:opacity-50"
                  >
                    {simulateMutation.isPending
                      ? "Recording..."
                      : "Confirm Simulated Payment"}
                  </button>
                </div>
              </div>
            )}

            {step === "result" && completedTx && (
              <div className="space-y-4 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-ok" />
                <div>
                  <h3 className="text-lg font-semibold text-ink">
                    Simulated Payment Recorded
                  </h3>
                  <p className="mt-1 text-xs text-muted">
                    Transaction ID: {completedTx.id}
                  </p>
                </div>
                <div className="rounded-lg border border-line bg-canvas/50 p-4 text-left text-sm">
                  <div className="flex justify-between py-1">
                    <span className="text-muted">Recipient</span>
                    <span>{completedTx.recipient_name}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-muted">Amount</span>
                    <span>
                      {completedTx.currency} {completedTx.amount.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-muted">Risk Level</span>
                    <span>{completedTx.risk_level}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full cursor-pointer rounded-lg border border-line bg-raised px-4 py-2.5 text-sm font-medium text-ink hover:bg-elevated"
                >
                  Start Another Simulation
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Live Behavioural Debug Panel */}
        <div className="lg:col-span-5">
          <div className="glass-panel rounded-xl p-5">
            <div className="mb-3 flex items-center gap-2">
              <Activity className="h-4 w-4 text-cyan" />
              <h3 className="text-sm font-semibold text-ink">
                Live Behavioural Debug Panel
              </h3>
            </div>
            <p className="mb-4 text-xs text-muted">
              Privacy-preserving derived timing features only. No keystrokes, PINs, or OTPs are captured.
            </p>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg border border-line bg-canvas/50 p-2.5">
                <span className="text-muted">Session Duration</span>
                <p className="mt-0.5 font-mono text-sm text-ink">
                  {(signals.session_duration_ms / 1000).toFixed(1)}s
                </p>
              </div>
              <div className="rounded-lg border border-line bg-canvas/50 p-2.5">
                <span className="text-muted">Mean Key Interval</span>
                <p className="mt-0.5 font-mono text-sm text-ink">
                  {signals.mean_typing_interval_ms} ms
                </p>
              </div>
              <div className="rounded-lg border border-line bg-canvas/50 p-2.5">
                <span className="text-muted">Backspaces / Edits</span>
                <p className="mt-0.5 font-mono text-sm text-ink">
                  {signals.backspace_count} / {signals.field_corrections}
                </p>
              </div>
              <div className="rounded-lg border border-line bg-canvas/50 p-2.5">
                <span className="text-muted">Paste Events</span>
                <p className="mt-0.5 font-mono text-sm text-ink">
                  {signals.paste_count}
                </p>
              </div>
              <div className="rounded-lg border border-line bg-canvas/50 p-2.5">
                <span className="text-muted">Interaction Pauses</span>
                <p className="mt-0.5 font-mono text-sm text-ink">
                  {signals.pause_count}
                </p>
              </div>
              <div className="rounded-lg border border-line bg-canvas/50 p-2.5">
                <span className="text-muted">Back Navigations</span>
                <p className="mt-0.5 font-mono text-sm text-ink">
                  {signals.navigation_back_count}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payment History */}
      <div className="glass-panel rounded-xl p-5">
        <div className="mb-4 flex items-center gap-2">
          <History className="h-4 w-4 text-cyan" />
          <h3 className="text-sm font-semibold text-ink">
            Simulated Payment History
          </h3>
        </div>
        {historyQuery.isLoading && (
          <p className="text-xs text-muted">Loading history...</p>
        )}
        {historyQuery.isError && (
          <div className="flex items-center gap-2 text-xs text-crit">
            <AlertTriangle className="h-4 w-4" />
            <span>{(historyQuery.error as Error).message}</span>
          </div>
        )}
        {historyQuery.data && historyQuery.data.length === 0 && (
          <p className="text-xs text-muted">
            No simulated payments yet. Complete a simulation above to see it here.
          </p>
        )}
        {historyQuery.data && historyQuery.data.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th className="py-2 pr-4">Recipient</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Risk</th>
                  <th className="py-2 pr-4">Decision</th>
                  <th className="py-2">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {historyQuery.data.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5 pr-4 font-medium text-ink">
                      {tx.recipient_name}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {tx.currency} {tx.amount.toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${riskBadgeClass(
                          tx.risk_level
                        )}`}
                      >
                        {tx.risk_level} ({(tx.risk_score * 100).toFixed(0)}%)
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-muted">{tx.decision}</td>
                    <td className="py-2.5 text-muted">
                      {new Date(tx.created_at).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
