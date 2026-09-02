"use client";

import { useEffect, useState } from "react";
import { useRequireAuth } from "@/components/useRequireAuth";
import { Banknote, Plus, X, IndianRupee, Calendar, AlertTriangle, CheckCircle2, Clock, PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui";
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns";

interface Worker {
  id: number;
  name: string;
  gender: string;
  wageRate: number;
  joinedDate: string;
}

interface WorkerStat {
  worker: Worker;
  presentDays: number;
  totalHoursWorked: number;
  foodDays: number;
  noFoodDays: number;
  totalWage: number;
  totalPaid: number;
  wageBalance: number;
  balance: number;
  totalLoans: number;
  totalLoanInterest: number;
}

interface Payment {
  id: number;
  workerId: number;
  amount: number;
  paymentDate: string;
  periodStart: string;
  periodEnd: string;
  notes: string | null;
  workerName: string;
}

interface AnalyticsData {
  workerStats: WorkerStat[];
  totalWages: number;
  totalPaidAll: number;
  totalBalance: number;
  totalLoansAll: number;
  totalLoanInterestAll: number;
  totalHours: number;
}

export default function WagesPage() {
  useRequireAuth();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [paymentData, setPaymentData] = useState({
    workerId: 0,
    amount: 0,
    paymentDate: format(new Date(), "yyyy-MM-dd"),
    periodStart: format(startOfMonth(new Date()), "yyyy-MM-dd"),
    periodEnd: format(endOfMonth(new Date()), "yyyy-MM-dd"),
    notes: "",
  });
  const [period, setPeriod] = useState<"month" | "all">("month");

  const fetchData = async () => {
    setLoading(true);
    let startDate = "";
    let endDate = "";

    if (period === "month") {
      startDate = format(subMonths(new Date(), 1), "yyyy-MM-dd");
      endDate = format(new Date(), "yyyy-MM-dd");
    }

    const params = new URLSearchParams();
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);

    const [analyticsRes, paymentsRes] = await Promise.all([
      fetch(`/api/analytics?${params.toString()}`),
      fetch("/api/payments"),
    ]);

    const analyticsData = await analyticsRes.json();
    const paymentsData = await paymentsRes.json();

    setAnalytics(analyticsData);
    setPayments(paymentsData);
    setLoading(false);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let startDate = "";
      let endDate = "";

      if (period === "month") {
        startDate = format(subMonths(new Date(), 1), "yyyy-MM-dd");
        endDate = format(new Date(), "yyyy-MM-dd");
      }

      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);

      const [analyticsRes, paymentsRes] = await Promise.all([
        fetch(`/api/analytics?${params.toString()}`),
        fetch("/api/payments"),
      ]);

      const analyticsData = await analyticsRes.json();
      const paymentsData = await paymentsRes.json();

      if (!cancelled) {
        setAnalytics(analyticsData);
        setPayments(paymentsData);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [period]);

  const handleWorkerSelect = (workerId: number) => {
    const stat = analytics?.workerStats.find((s) => s.worker.id === workerId);
    if (stat) {
      setPaymentData({
        workerId,
        amount: stat.wageBalance > 0 ? stat.wageBalance : 0,
        paymentDate: format(new Date(), "yyyy-MM-dd"),
        periodStart: format(startOfMonth(new Date()), "yyyy-MM-dd"),
        periodEnd: format(endOfMonth(new Date()), "yyyy-MM-dd"),
        notes: "",
      });
    }
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(paymentData),
    });
    setShowForm(false);
    setPaymentData({
      workerId: 0,
      amount: 0,
      paymentDate: format(new Date(), "yyyy-MM-dd"),
      periodStart: format(startOfMonth(new Date()), "yyyy-MM-dd"),
      periodEnd: format(endOfMonth(new Date()), "yyyy-MM-dd"),
      notes: "",
    });
    fetchData();
  };

  const handleDeletePayment = async (id: number) => {
    if (!confirm("Are you sure you want to delete this payment record?")) return;
    await fetch(`/api/payments?id=${id}`, { method: "DELETE" });
    fetchData();
  };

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
          <h1 className="text-3xl font-bold text-gray-900">Wages & Payments</h1>
          <p className="text-gray-500 mt-1">Track wages based on hours and record payments</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => {
              setLoading(true);
              setPeriod("month");
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              period === "month" ? "bg-emerald-600 text-white" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            This Month
          </button>
          <button
            onClick={() => {
              setLoading(true);
              setPeriod("all");
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              period === "all" ? "bg-emerald-600 text-white" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      {/* Wage Info Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-8 flex items-start gap-3">
        <Clock className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-amber-800">
          <p className="font-semibold">Wage Calculation:</p>
          <ul className="mt-1 space-y-0.5 list-disc list-inside">
            <li>Hourly rate = Daily wage ÷ 8 hours</li>
            <li>Wage = Hours worked × Hourly rate</li>
            <li><span className="font-semibold">+₹50 bonus per day when food is NOT provided</span></li>
          </ul>
        </div>
      </div>

      {/* Summary Cards */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-md border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Hours</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{analytics.totalHours.toFixed(1)} hrs</p>
              </div>
              <div className="bg-blue-500 text-white p-3 rounded-xl">
                <Clock className="h-5 w-5" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-md border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Wages Due</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">₹{Math.round(analytics.totalWages).toLocaleString()}</p>
              </div>
              <div className="bg-orange-500 text-white p-3 rounded-xl">
                <IndianRupee className="h-5 w-5" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-md border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Total Paid</p>
                <p className="text-2xl font-bold text-green-600 mt-1">₹{Math.round(analytics.totalPaidAll).toLocaleString()}</p>
              </div>
              <div className="bg-green-500 text-white p-3 rounded-xl">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-md border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Outstanding Wage</p>
                <p className={`text-2xl font-bold mt-1 ${analytics.totalBalance > 0 ? "text-red-600" : "text-green-600"}`}>
                  ₹{Math.round(analytics.totalBalance).toLocaleString()}
                </p>
              </div>
              <div className="bg-red-500 text-white p-3 rounded-xl">
                <AlertTriangle className="h-5 w-5" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Wage Breakdown per Worker */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden mb-8">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Worker Wage Breakdown</h2>
        </div>
        {analytics && analytics.workerStats.length === 0 ? (
          <div className="text-center py-12">
            <Banknote className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-500">No wage data</h3>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
            {analytics?.workerStats.map((stat) => {
              const hourlyRate = stat.worker.wageRate / 8;
              const hoursWithFood = stat.foodDays * 8; // approx (actual tracked separately)
              const hoursNoFood = stat.noFoodDays * 8; // approx
              return (
                <div
                  key={stat.worker.id}
                  className="border border-gray-100 rounded-xl p-5 hover:shadow-md transition bg-gray-50"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold ${
                        stat.worker.gender === "male" ? "bg-blue-500" : "bg-pink-500"
                      }`}
                    >
                      {stat.worker.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{stat.worker.name}</h3>
                      <Badge variant={stat.worker.gender === "male" ? "default" : "warning"}>
                        {stat.worker.gender === "male" ? "♂ Male" : "♀ Female"}
                      </Badge>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Daily Wage (8hrs)</span>
                      <span className="font-medium">₹{stat.worker.wageRate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Hourly Rate</span>
                      <span className="font-medium">₹{hourlyRate.toFixed(2)}/hr</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Total Hours</span>
                      <span className="font-medium">{stat.totalHoursWorked.toFixed(1)} hrs</span>
                    </div>
                    <div className="border-t border-gray-200 pt-2 space-y-1">
                      <div className="flex justify-between text-orange-600">
                        <span>With food</span>
                        <span className="font-medium">{stat.foodDays} days</span>
                      </div>
                      <div className="flex justify-between text-teal-600">
                        <span>No food (+₹50/day)</span>
                        <span className="font-medium">{stat.noFoodDays} days</span>
                      </div>
                    </div>
                    <div className="flex justify-between border-t border-gray-200 pt-2">
                      <span className="text-gray-700 font-medium">Total Wage</span>
                      <span className="font-bold text-gray-900 text-lg">₹{Math.round(stat.totalWage).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-green-600">Paid</span>
                      <span className="font-medium text-green-600">₹{Math.round(stat.totalPaid).toLocaleString()}</span>
                    </div>
                    {stat.totalLoans > 0 && (
                      <div className="flex justify-between text-orange-600 border-t border-gray-200 pt-2">
                        <span>Active Loans</span>
                        <span className="font-medium">₹{Math.round(stat.totalLoans).toLocaleString()}</span>
                      </div>
                    )}
                    <div className={`flex justify-between border-t border-gray-200 pt-2 ${
                      stat.wageBalance > 0 ? "text-red-600" : "text-green-600"
                    }`}>
                      <span className="font-semibold">Wage Balance</span>
                      <span className="font-bold text-lg">₹{Math.round(stat.wageBalance).toLocaleString()}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleWorkerSelect(stat.worker.id)}
                    className="mt-4 w-full flex items-center justify-center gap-2 bg-emerald-600 text-white py-2.5 rounded-lg hover:bg-emerald-700 transition text-sm font-medium"
                  >
                    <Plus className="h-4 w-4" /> Record Payment
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Payment History */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Payment History</h2>
        </div>
        {payments.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-500">No payment records</h3>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="text-left px-6 py-3 text-gray-500 font-medium">Worker</th>
                  <th className="text-right px-6 py-3 text-gray-500 font-medium">Amount</th>
                  <th className="text-center px-6 py-3 text-gray-500 font-medium">Payment Date</th>
                  <th className="text-center px-6 py-3 text-gray-500 font-medium">Period</th>
                  <th className="text-left px-6 py-3 text-gray-500 font-medium">Notes</th>
                  <th className="text-center px-6 py-3 text-gray-500 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 font-medium text-gray-900">{payment.workerName}</td>
                    <td className="text-right px-6 py-4 font-bold text-green-600">₹{payment.amount.toLocaleString()}</td>
                    <td className="text-center px-6 py-4">{format(new Date(payment.paymentDate), "dd MMM yyyy")}</td>
                    <td className="text-center px-6 py-4">
                      <span className="text-xs text-gray-500">
                        {format(new Date(payment.periodStart), "dd MMM")} - {format(new Date(payment.periodEnd), "dd MMM yyyy")}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-500 max-w-xs truncate">{payment.notes || "-"}</td>
                    <td className="text-center px-6 py-4">
                      <button
                        onClick={() => handleDeletePayment(payment.id)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1 rounded-md transition text-xs"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Payment Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between bg-emerald-600 px-6 py-4">
              <h2 className="text-lg font-semibold text-white">Record Payment</h2>
              <button onClick={() => setShowForm(false)} className="text-white/80 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Worker</label>
                <select
                  value={paymentData.workerId}
                  onChange={(e) => {
                    const id = parseInt(e.target.value);
                    setPaymentData({ ...paymentData, workerId: id });
                  }}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                >
                  <option value={0}>Select Worker</option>
                  {analytics?.workerStats.map((stat) => (
                    <option key={stat.worker.id} value={stat.worker.id}>
                      {stat.worker.name} (Wage Balance: ₹{Math.round(stat.wageBalance)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
                <input
                  type="number"
                  required
                  min="0"
                  value={paymentData.amount}
                  onChange={(e) => setPaymentData({ ...paymentData, amount: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-lg font-semibold"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Date</label>
                <input
                  type="date"
                  required
                  value={paymentData.paymentDate}
                  onChange={(e) => setPaymentData({ ...paymentData, paymentDate: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Period From</label>
                  <input
                    type="date"
                    required
                    value={paymentData.periodStart}
                    onChange={(e) => setPaymentData({ ...paymentData, periodStart: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Period To</label>
                  <input
                    type="date"
                    required
                    value={paymentData.periodEnd}
                    onChange={(e) => setPaymentData({ ...paymentData, periodEnd: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
                <textarea
                  value={paymentData.notes}
                  onChange={(e) => setPaymentData({ ...paymentData, notes: e.target.value })}
                  rows={2}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none resize-none"
                  placeholder="e.g., Weekly payment, Advance, etc."
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-medium"
                >
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
