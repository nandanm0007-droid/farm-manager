"use client";

import { useEffect, useState } from "react";
import { useRequireAuth } from "@/components/useRequireAuth";
import { HandCoins, Plus, X, CheckCircle, Trash2, AlertCircle, Banknote } from "lucide-react";
import { Badge } from "@/components/ui";
import { format } from "date-fns";

interface Worker {
  id: number;
  name: string;
  gender: string;
  wageRate: number;
}

interface Repayment {
  id: number;
  amount: number;
  repaymentDate: string;
  notes: string | null;
}

interface Loan {
  id: number;
  workerId: number;
  amount: number;
  interestRate: number;
  interestType: string | null;
  dateIssued: string;
  dueDate: string | null;
  status: string;
  notes: string | null;
  workerName: string;
  repayments: Repayment[];
  totalRepaid: number;
  interest: number;
  totalDue: number;
  outstanding: number;
}

export default function LoansPage() {
  useRequireAuth();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLoanForm, setShowLoanForm] = useState(false);
  const [showRepaymentForm, setShowRepaymentForm] = useState<Loan | null>(null);
  const [filter, setFilter] = useState<"active" | "settled" | "all">("active");
  const [loanData, setLoanData] = useState({
    workerId: 0,
    amount: 0,
    interestRate: "",
    interestType: "",
    dateIssued: format(new Date(), "yyyy-MM-dd"),
    dueDate: "",
    notes: "",
  });
  const [repaymentData, setRepaymentData] = useState({
    amount: 0,
    repaymentDate: format(new Date(), "yyyy-MM-dd"),
    notes: "",
  });

  const fetchLoans = async () => {
    const params = new URLSearchParams();
    if (filter !== "all") params.set("status", filter);
    const res = await fetch(`/api/loans?${params.toString()}`);
    const data = await res.json();
    setLoans(data);
    setLoading(false);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/workers");
      const data = await res.json();
      if (!cancelled) setWorkers(data);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const params = new URLSearchParams();
      if (filter !== "all") params.set("status", filter);
      const res = await fetch(`/api/loans?${params.toString()}`);
      const data = await res.json();
      if (!cancelled) {
        setLoans(data);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [filter]);

  const handleLoanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/loans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(loanData),
    });
    setShowLoanForm(false);
    setLoanData({
      workerId: 0,
      amount: 0,
      interestRate: "",
      interestType: "",
      dateIssued: format(new Date(), "yyyy-MM-dd"),
      dueDate: "",
      notes: "",
    });
    fetchLoans();
  };

  const handleRepaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showRepaymentForm) return;
    await fetch("/api/loans/repayments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        loanId: showRepaymentForm.id,
        ...repaymentData,
      }),
    });
    setShowRepaymentForm(null);
    setRepaymentData({
      amount: 0,
      repaymentDate: format(new Date(), "yyyy-MM-dd"),
      notes: "",
    });
    fetchLoans();
  };

  const handleDeleteLoan = async (id: number) => {
    if (!confirm("Delete this loan and all repayments?")) return;
    await fetch(`/api/loans?id=${id}`, { method: "DELETE" });
    fetchLoans();
  };

  const handleSettleLoan = async (id: number) => {
    await fetch("/api/loans", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "settled" }),
    });
    fetchLoans();
  };

  // Summary calculations
  const totalPrincipal = loans.reduce((s, l) => s + l.amount, 0);
  const totalInterest = loans.reduce((s, l) => s + l.interest, 0);
  const totalRepaid = loans.reduce((s, l) => s + l.totalRepaid, 0);
  const totalOutstanding = loans.reduce((s, l) => s + l.outstanding, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Loans</h1>
          <p className="text-gray-500 mt-1">Track money lent to workers with optional interest</p>
        </div>
        <button
          onClick={() => setShowLoanForm(true)}
          className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-lg hover:bg-emerald-700 transition shadow-md"
        >
          <Plus className="h-5 w-5" />
          Issue Loan
        </button>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-800">
          <p className="font-semibold">Loan Features:</p>
          <ul className="mt-1 space-y-0.5 list-disc list-inside">
            <li><strong>Interest is optional</strong> — leave blank for 0% interest</li>
            <li><strong>Flat interest</strong> — fixed % of principal (e.g., 5% = ₹50 on ₹1000)</li>
            <li><strong>Monthly interest</strong> — % per month on principal, accrues over time</li>
            <li>Record partial repayments; loans auto-settle when fully paid</li>
          </ul>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-5 shadow-md border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Total Principal</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">₹{totalPrincipal.toLocaleString()}</p>
            </div>
            <div className="bg-blue-500 text-white p-2.5 rounded-xl">
              <HandCoins className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-md border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Total Interest</p>
              <p className="text-2xl font-bold text-orange-600 mt-1">₹{totalInterest.toLocaleString()}</p>
            </div>
            <div className="bg-orange-500 text-white p-2.5 rounded-xl">
              <Plus className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-md border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Total Repaid</p>
              <p className="text-2xl font-bold text-green-600 mt-1">₹{totalRepaid.toLocaleString()}</p>
            </div>
            <div className="bg-green-500 text-white p-2.5 rounded-xl">
              <CheckCircle className="h-5 w-5" />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-md border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500">Outstanding</p>
              <p className={`text-2xl font-bold mt-1 ${totalOutstanding > 0 ? "text-red-600" : "text-green-600"}`}>
                ₹{totalOutstanding.toLocaleString()}
              </p>
            </div>
            <div className="bg-red-500 text-white p-2.5 rounded-xl">
              <AlertCircle className="h-5 w-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6">
        {(["active", "settled", "all"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition ${
              filter === f ? "bg-emerald-600 text-white" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            {f === "all" ? "All Loans" : `${f} Loans`}
          </button>
        ))}
      </div>

      {/* Loans List */}
      {loans.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl shadow-md border border-gray-100">
          <HandCoins className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-500">No {filter === "all" ? "" : filter} loans</h3>
          <p className="text-gray-400 mt-1">Issue a loan to get started</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {loans.map((loan) => (
            <div key={loan.id} className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
              <div className={`px-5 py-3 border-b flex items-center justify-between ${
                loan.status === "active" ? "bg-amber-50 border-amber-200" : "bg-green-50 border-green-200"
              }`}>
                <div className="flex items-center gap-2">
                  <HandCoins className={`h-5 w-5 ${loan.status === "active" ? "text-amber-600" : "text-green-600"}`} />
                  <span className="font-semibold text-gray-900">{loan.workerName}</span>
                </div>
                <Badge variant={loan.status === "active" ? "warning" : "success"}>
                  {loan.status === "active" ? "Active" : "Settled"}
                </Badge>
              </div>
              <div className="p-5">
                <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                  <div>
                    <p className="text-gray-500 text-xs">Principal</p>
                    <p className="font-bold text-lg text-gray-900">₹{loan.amount.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-gray-500 text-xs">Interest</p>
                    <p className="font-bold text-lg text-orange-600">
                      {loan.interestRate > 0
                        ? `${loan.interestRate}% ${loan.interestType === "monthly" ? "/ month" : "flat"} (₹${loan.interest.toLocaleString()})`
                        : "0% (No interest)"}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500 text-xs">Date Issued</p>
                    <p className="font-medium text-gray-900">{format(new Date(loan.dateIssued), "dd MMM yyyy")}</p>
                  </div>
                  <div>
                    <p className="text-gray-500 text-xs">Due Date</p>
                    <p className="font-medium text-gray-900">
                      {loan.dueDate ? format(new Date(loan.dueDate), "dd MMM yyyy") : "—"}
                    </p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-500">Repaid: ₹{loan.totalRepaid.toLocaleString()}</span>
                    <span className="font-medium text-gray-700">of ₹{loan.totalDue.toLocaleString()}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-emerald-500 h-2 rounded-full transition-all"
                      style={{
                        width: `${loan.totalDue > 0 ? Math.min(100, (loan.totalRepaid / loan.totalDue) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="bg-red-50 rounded-lg p-3 mb-4 flex justify-between items-center">
                  <span className="text-sm text-red-700 font-medium">Outstanding Balance</span>
                  <span className="text-xl font-bold text-red-700">
                    ₹{Math.max(0, loan.outstanding).toLocaleString()}
                  </span>
                </div>

                {loan.notes && (
                  <p className="text-sm text-gray-600 mb-4 italic">&quot;{loan.notes}&quot;</p>
                )}

                {/* Repayment history */}
                {loan.repayments.length > 0 && (
                  <div className="mb-4 border-t pt-3">
                    <p className="text-xs font-medium text-gray-700 mb-2">Repayment History:</p>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {loan.repayments.map((r) => (
                        <div key={r.id} className="flex justify-between text-xs bg-gray-50 rounded px-2 py-1.5">
                          <span className="text-gray-600">{format(new Date(r.repaymentDate), "dd MMM yyyy")}</span>
                          <span className="font-medium text-green-700">+₹{r.amount.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 pt-3 border-t">
                  {loan.status === "active" && (
                    <>
                      <button
                        onClick={() => {
                          setShowRepaymentForm(loan);
                          setRepaymentData({
                            amount: Math.max(0, loan.outstanding),
                            repaymentDate: format(new Date(), "yyyy-MM-dd"),
                            notes: "",
                          });
                        }}
                        className="flex-1 flex items-center justify-center gap-1 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 text-sm font-medium transition"
                      >
                        <Banknote className="h-4 w-4" /> Record Repayment
                      </button>
                      <button
                        onClick={() => handleSettleLoan(loan.id)}
                        className="px-3 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 text-sm font-medium transition"
                        title="Mark as settled"
                      >
                        <CheckCircle className="h-4 w-4" />
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => handleDeleteLoan(loan.id)}
                    className="px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 text-sm font-medium transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Issue Loan Modal */}
      {showLoanForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between bg-emerald-600 px-6 py-4">
              <h2 className="text-lg font-semibold text-white">Issue New Loan</h2>
              <button onClick={() => setShowLoanForm(false)} className="text-white/80 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleLoanSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Worker *</label>
                <select
                  required
                  value={loanData.workerId}
                  onChange={(e) => setLoanData({ ...loanData, workerId: parseInt(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value={0}>Select Worker</option>
                  {workers.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Loan Amount (₹) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={loanData.amount || ""}
                  onChange={(e) => setLoanData({ ...loanData, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 outline-none text-lg font-semibold"
                />
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm font-medium text-blue-900 mb-2">Interest (Optional)</p>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Rate (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={loanData.interestRate}
                      onChange={(e) => setLoanData({ ...loanData, interestRate: e.target.value })}
                      placeholder="0"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Type</label>
                    <select
                      value={loanData.interestType}
                      onChange={(e) => setLoanData({ ...loanData, interestType: e.target.value })}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                    >
                      <option value="">None (0%)</option>
                      <option value="flat">Flat</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                </div>
                {loanData.interestRate && loanData.interestType && loanData.amount > 0 && (
                  <p className="text-xs text-blue-800 mt-2">
                    Interest: ₹{(parseFloat(loanData.interestRate) / 100 * loanData.amount).toFixed(2)}
                    {loanData.interestType === "monthly" ? " / month" : " (one-time)"}
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date Issued *</label>
                  <input
                    type="date"
                    required
                    value={loanData.dateIssued}
                    onChange={(e) => setLoanData({ ...loanData, dateIssued: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Due Date (Optional)</label>
                  <input
                    type="date"
                    value={loanData.dueDate}
                    onChange={(e) => setLoanData({ ...loanData, dueDate: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
                <textarea
                  value={loanData.notes}
                  onChange={(e) => setLoanData({ ...loanData, notes: e.target.value })}
                  rows={2}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                  placeholder="e.g., For daughter's wedding, medical emergency..."
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLoanForm(false)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-medium"
                >
                  Issue Loan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Repayment Modal */}
      {showRepaymentForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between bg-emerald-600 px-6 py-4">
              <h2 className="text-lg font-semibold text-white">
                Record Repayment - {showRepaymentForm.workerName}
              </h2>
              <button onClick={() => setShowRepaymentForm(null)} className="text-white/80 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleRepaymentSubmit} className="p-6 space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm text-red-700">
                  Outstanding: <strong>₹{Math.max(0, showRepaymentForm.outstanding).toLocaleString()}</strong>
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Repayment Amount (₹) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={repaymentData.amount || ""}
                  onChange={(e) => setRepaymentData({ ...repaymentData, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 outline-none text-lg font-semibold"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Repayment Date *</label>
                <input
                  type="date"
                  required
                  value={repaymentData.repaymentDate}
                  onChange={(e) => setRepaymentData({ ...repaymentData, repaymentDate: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
                <textarea
                  value={repaymentData.notes}
                  onChange={(e) => setRepaymentData({ ...repaymentData, notes: e.target.value })}
                  rows={2}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRepaymentForm(null)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-medium"
                >
                  Record Repayment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
