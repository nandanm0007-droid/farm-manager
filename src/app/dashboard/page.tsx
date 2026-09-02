"use client";

import { useEffect, useState } from "react";
import { useRequireAuth } from "@/components/useRequireAuth";
import { StatCard, Badge } from "@/components/ui";
import { Users, CalendarCheck, Banknote, UtensilsCrossed, IndianRupee, AlertTriangle, PlusCircle, Clock, HandCoins } from "lucide-react";
import { format, subDays } from "date-fns";

interface Worker {
  id: number;
  name: string;
  gender: string;
  phone: string | null;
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

interface AnalyticsData {
  totalWorkers: number;
  maleWorkers: number;
  femaleWorkers: number;
  totalPresentDays: number;
  totalHours: number;
  totalWages: number;
  totalPaidAll: number;
  totalBalance: number;
  totalFoodAll: number;
  totalNoFoodAll: number;
  totalLoansAll: number;
  totalLoanInterestAll: number;
  workerStats: WorkerStat[];
}

const getDates = (period: "month" | "all") => {
  if (period === "month") {
    const end = new Date();
    const start = subDays(end, 30);
    return {
      startDate: format(start, "yyyy-MM-dd"),
      endDate: format(end, "yyyy-MM-dd"),
    };
  }
  return { startDate: "", endDate: "" };
};

export default function DashboardPage() {
  useRequireAuth();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<"month" | "all">("month");
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async () => {
    setLoading(true);
    setError(null);
    const dates = getDates(period);
    const params = new URLSearchParams();
    if (dates.startDate) params.set("startDate", dates.startDate);
    if (dates.endDate) params.set("endDate", dates.endDate);

    try {
      const res = await fetch(`/api/analytics?${params.toString()}`);
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Server error (${res.status}): ${text || res.statusText}`);
      }
      const json = await res.json();
      setData(json);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setError(message);
      console.error("Failed to fetch analytics:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setError(null);
      const dates = getDates(period);
      const params = new URLSearchParams();
      if (dates.startDate) params.set("startDate", dates.startDate);
      if (dates.endDate) params.set("endDate", dates.endDate);

      try {
        const res = await fetch(`/api/analytics?${params.toString()}`);
        if (!res.ok) {
          const text = await res.text();
          throw new Error(`Server error (${res.status}): ${text || res.statusText}`);
        }
        const json = await res.json();
        if (!cancelled) setData(json);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        if (!cancelled) setError(message);
        console.error("Failed to fetch analytics:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [period]);

  if (error) {
    return (
      <div className="p-8">
        <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6 max-w-2xl mx-auto mt-12">
          <div className="flex items-start gap-3">
            <div className="bg-red-100 p-2 rounded-lg">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-red-900">Database Connection Error</h2>
              <p className="text-red-700 mt-1 text-sm">Your app couldn&apos;t connect to the database. Here&apos;s how to fix it:</p>
              <div className="mt-4 bg-white rounded-lg p-4 border border-red-200">
                <p className="text-xs font-mono text-red-800 break-all">Error: {error}</p>
              </div>
              <div className="mt-4 space-y-2 text-sm text-red-800">
                <p className="font-semibold">✅ Quick fixes:</p>
                <ol className="list-decimal list-inside space-y-1 text-xs">
                  <li>Make sure you have a <code className="bg-red-100 px-1 rounded">.env</code> file in your project root</li>
                  <li>It should contain: <code className="bg-red-100 px-1 rounded">DATABASE_URL=&quot;postgresql://...&quot;</code></li>
                  <li>Get a free database at <strong>https://neon.tech</strong></li>
                  <li>Run <code className="bg-red-100 px-1 rounded">npx drizzle-kit push</code> to create tables</li>
                  <li>Restart your dev server: <code className="bg-red-100 px-1 rounded">npm run dev</code></li>
                </ol>
              </div>
              <button
                onClick={fetchAnalytics}
                className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium"
              >
                🔄 Try Again
              </button>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="ml-2 mt-4 px-4 py-2 bg-white border border-red-300 text-red-700 rounded-lg hover:bg-red-50 text-sm font-medium inline-block"
              >
                📖 Read Setup Guide
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto"></div>
            <p className="mt-4 text-gray-500">Loading dashboard...</p>
            <p className="mt-2 text-xs text-gray-400">If this takes more than 5 seconds, check your database connection</p>
          </div>
        </div>
      );
    }
    return (
      <div className="p-8 text-center text-gray-600">
        <p className="text-lg font-semibold">No dashboard data available.</p>
        <p className="mt-2 text-sm">Try refreshing or checking that your database is set up correctly.</p>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500 mt-1">Overview of your farm workers</p>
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
            Last 30 Days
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

      {/* Error Banner (when refreshing) */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-red-900">Failed to refresh data</p>
            <p className="text-xs text-red-700 mt-1">{error}</p>
            <button
              onClick={fetchAnalytics}
              className="mt-2 text-xs text-red-700 underline hover:text-red-900"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Wage Info Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-8">
        <div className="flex items-start gap-3">
          <Clock className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-amber-800">
            <p className="font-semibold">Wage & Hours Structure:</p>
            <ul className="mt-1 space-y-0.5 list-disc list-inside">
              <li>Full day wage = 8 hours of work (customizable per worker)</li>
              <li>Hourly rate = Daily Wage ÷ 8 (pro-rated for partial hours)</li>
              <li><span className="font-semibold text-amber-900">+₹50 bonus when food is NOT provided</span></li>
              <li>Loans from owner tracked separately with optional interest</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Workers"
          value={data.totalWorkers}
          subtitle={`${data.maleWorkers} Male • ${data.femaleWorkers} Female`}
          icon={<Users className="h-6 w-6" />}
          color="green"
        />
        <StatCard
          title="Total Hours Worked"
          value={`${data.totalHours.toFixed(1)} hrs`}
          subtitle={`${data.totalPresentDays} days present`}
          icon={<Clock className="h-6 w-6" />}
          color="blue"
        />
        <StatCard
          title="Total Wages Due"
          value={`₹${data.totalWages.toLocaleString()}`}
          subtitle="Including no-food bonus"
          icon={<IndianRupee className="h-6 w-6" />}
          color="orange"
        />
        <StatCard
          title="Total Paid"
          value={`₹${data.totalPaidAll.toLocaleString()}`}
          subtitle="Payments made"
          icon={<Banknote className="h-6 w-6" />}
          color="purple"
        />
        <StatCard
          title="Outstanding Wage"
          value={`₹${data.totalBalance.toLocaleString()}`}
          subtitle="Pending wage payments"
          icon={<AlertTriangle className="h-6 w-6" />}
          color="red"
        />
        <StatCard
          title="Active Loans"
          value={`₹${data.totalLoansAll.toLocaleString()}`}
          subtitle="Principal outstanding"
          icon={<HandCoins className="h-6 w-6" />}
          color="teal"
        />
        <StatCard
          title="Loan Interest"
          value={`₹${data.totalLoanInterestAll.toLocaleString()}`}
          subtitle="Accrued interest"
          icon={<PlusCircle className="h-6 w-6" />}
          color="blue"
        />
        <StatCard
          title="Meals Provided"
          value={data.totalFoodAll}
          subtitle={`${data.totalNoFoodAll} days without food`}
          icon={<UtensilsCrossed className="h-6 w-6" />}
          color="green"
        />
      </div>

      {/* Worker Details Table */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Worker Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50">
                <th className="text-left px-3 py-3 text-gray-500 font-medium">Worker</th>
                <th className="text-right px-3 py-3 text-gray-500 font-medium">₹/Day</th>
                <th className="text-right px-3 py-3 text-gray-500 font-medium">Hours</th>
                <th className="text-right px-3 py-3 text-gray-500 font-medium">Wage Due</th>
                <th className="text-right px-3 py-3 text-gray-500 font-medium">Paid</th>
                <th className="text-right px-3 py-3 text-gray-500 font-medium">Loans</th>
                <th className="text-right px-3 py-3 text-gray-500 font-medium">Net Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.workerStats.map((stat) => (
                <tr key={stat.worker.id} className="hover:bg-gray-50 transition">
                  <td className="px-3 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${
                        stat.worker.gender === "male" ? "bg-blue-500" : "bg-pink-500"
                      }`}>
                        {stat.worker.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{stat.worker.name}</p>
                        <Badge variant={stat.worker.gender === "male" ? "default" : "warning"}>
                          {stat.worker.gender === "male" ? "♂ Male" : "♀ Female"}
                        </Badge>
                      </div>
                    </div>
                  </td>
                  <td className="text-right px-3 py-4 font-medium">₹{stat.worker.wageRate}</td>
                  <td className="text-right px-3 py-4">{stat.totalHoursWorked.toFixed(1)}h</td>
                  <td className="text-right px-3 py-4 font-semibold">₹{Math.round(stat.totalWage).toLocaleString()}</td>
                  <td className="text-right px-3 py-4 text-green-600">₹{Math.round(stat.totalPaid).toLocaleString()}</td>
                  <td className="text-right px-3 py-4">
                    {stat.totalLoans > 0 ? (
                      <div className="text-xs">
                        <div className="text-orange-600 font-medium">₹{Math.round(stat.totalLoans).toLocaleString()}</div>
                        {stat.totalLoanInterest > 0 && (
                          <div className="text-gray-500">+₹{Math.round(stat.totalLoanInterest)} int.</div>
                        )}
                      </div>
                    ) : <span className="text-gray-400">-</span>}
                  </td>
                  <td className={`text-right px-3 py-4 font-bold ${stat.balance > 0 ? "text-red-600" : "text-green-600"}`}>
                    ₹{Math.round(stat.balance).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {data.workerStats.length === 0 && (
        <div className="text-center py-16 bg-white rounded-xl shadow-md border border-gray-100 mt-8">
          <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-500">No workers yet</h3>
          <p className="text-gray-400 mt-1">Add workers to get started with tracking</p>
        </div>
      )}
    </div>
  );
}
