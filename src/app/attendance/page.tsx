"use client";

import { useEffect, useState } from "react";
import { useRequireAuth } from "@/components/useRequireAuth";
import { CalendarDays, Clock, Coffee, X, ChevronLeft, ChevronRight } from "lucide-react";
import { format, addDays, subDays } from "date-fns";

interface Worker {
  id: number;
  name: string;
  gender: string;
  wageRate: number;
}

interface AttendanceRecord {
  id: number;
  workerId: number;
  date: string;
  status: string;
  hoursWorked: number | null;
  foodProvided: boolean;
  workerName: string;
  workerGender: string;
  wageRate: number;
}

export default function AttendancePage() {
  useRequireAuth();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [attendance, setAttendance] = useState<Record<number, { hours: number; food: boolean }>>({});
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [workersRes, attendanceRes] = await Promise.all([
        fetch("/api/workers"),
        fetch(`/api/attendance?date=${selectedDate}`),
      ]);
      const workersData: Worker[] = await workersRes.json();
      const records: AttendanceRecord[] = await attendanceRes.json();
      if (cancelled) return;

      const attMap: Record<number, { hours: number; food: boolean }> = {};
      records.forEach((record) => {
        attMap[record.workerId] = {
          hours: record.hoursWorked || 0,
          food: record.foodProvided,
        };
      });

      // Initialize workers without records
      workersData.forEach((worker) => {
        if (!attMap[worker.id]) {
          attMap[worker.id] = { hours: 0, food: false };
        }
      });

      setWorkers(workersData);
      setAttendance(attMap);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedDate]);

  const handleHoursChange = (workerId: number, hours: number) => {
    setAttendance((prev) => ({
      ...prev,
      [workerId]: {
        ...prev[workerId],
        hours: Math.max(0, Math.min(24, hours)),
        food: prev[workerId]?.food || false,
      },
    }));
  };

  const handleFoodChange = (workerId: number, food: boolean) => {
    setAttendance((prev) => ({
      ...prev,
      [workerId]: {
        ...prev[workerId],
        hours: prev[workerId]?.hours || 0,
        food,
      },
    }));
  };

  const calculateWage = (worker: Worker, hours: number, food: boolean): number => {
    if (hours === 0) return 0;
    const hourlyRate = worker.wageRate / 8;
    let wage = hours * hourlyRate;
    if (!food) wage += 50; // +₹50 if food not provided
    return wage;
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const promises = workers.map((worker) => {
        const att = attendance[worker.id] || { hours: 0, food: false };
        return fetch("/api/attendance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workerId: worker.id,
            date: selectedDate,
            hoursWorked: att.hours,
            foodProvided: att.food,
          }),
        });
      });
      await Promise.all(promises);
      alert("Attendance saved successfully!");
    } catch (error) {
      alert("Failed to save attendance");
    }
    setSaving(false);
  };

  const handleMarkAllPresent = () => {
    const newAtt: Record<number, { hours: number; food: boolean }> = {};
    workers.forEach((worker) => {
      newAtt[worker.id] = { hours: 8, food: attendance[worker.id]?.food || false };
    });
    setAttendance(newAtt);
  };

  const handleMarkAllAbsent = () => {
    const newAtt: Record<number, { hours: number; food: boolean }> = {};
    workers.forEach((worker) => {
      newAtt[worker.id] = { hours: 0, food: false };
    });
    setAttendance(newAtt);
  };

  const navigateDate = (direction: "prev" | "next") => {
    const currentDate = new Date(selectedDate);
    const newDate = direction === "prev" ? subDays(currentDate, 1) : addDays(currentDate, 1);
    setSelectedDate(format(newDate, "yyyy-MM-dd"));
  };

  const totalWages = workers.reduce((sum, worker) => {
    const att = attendance[worker.id];
    if (!att) return sum;
    return sum + calculateWage(worker, att.hours, att.food);
  }, 0);

  const totalHours = workers.reduce((sum, worker) => {
    const att = attendance[worker.id];
    return sum + (att?.hours || 0);
  }, 0);

  const workersWithFood = workers.filter((w) => attendance[w.id]?.food).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Attendance</h1>
        <p className="text-gray-500 mt-1">Track daily hours and meals for workers</p>
      </div>

      {/* Date Navigation */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 mb-6">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigateDate("prev")}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
          >
            <ChevronLeft className="h-5 w-5" />
            Previous
          </button>
          <div className="flex items-center gap-3">
            <CalendarDays className="h-5 w-5 text-emerald-600" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-lg font-semibold text-gray-900 border-none focus:ring-0"
            />
          </div>
          <button
            onClick={() => navigateDate("next")}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
          >
            Next
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Hours Worked</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{totalHours.toFixed(1)} hrs</p>
            </div>
            <Clock className="h-8 w-8 text-blue-500" />
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Meals Provided</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{workersWithFood}</p>
            </div>
            <Coffee className="h-8 w-8 text-orange-500" />
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Wages for Day</p>
              <p className="text-3xl font-bold text-emerald-600 mt-1">₹{totalWages.toFixed(2)}</p>
            </div>
            <div className="text-3xl">💰</div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-3 mb-6">
        <button
          onClick={handleMarkAllPresent}
          className="px-4 py-2 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 rounded-lg transition font-medium"
        >
          Mark All Present (8 hrs)
        </button>
        <button
          onClick={handleMarkAllAbsent}
          className="px-4 py-2 bg-red-100 text-red-700 hover:bg-red-200 rounded-lg transition font-medium"
        >
          Mark All Absent
        </button>
      </div>

      {/* Attendance Table */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Worker
                </th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Hours Worked
                </th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Hourly Rate
                </th>
                <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Food Provided
                </th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Daily Wage
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {workers.map((worker) => {
                const att = attendance[worker.id] || { hours: 0, food: false };
                const hourlyRate = worker.wageRate / 8;
                const wage = calculateWage(worker, att.hours, att.food);

                return (
                  <tr key={worker.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold ${
                            worker.gender === "male" ? "bg-blue-500" : "bg-pink-500"
                          }`}
                        >
                          {worker.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{worker.name}</p>
                          <p className="text-xs text-gray-500">
                            ₹{worker.wageRate}/day
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <input
                          type="number"
                          min="0"
                          max="24"
                          step="0.5"
                          value={att.hours}
                          onChange={(e) => handleHoursChange(worker.id, parseFloat(e.target.value) || 0)}
                          className="w-20 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 text-center"
                        />
                        <span className="text-sm text-gray-500">hrs</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="text-sm font-medium text-gray-700">
                        ₹{hourlyRate.toFixed(2)}/hr
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-center">
                        <button
                          onClick={() => handleFoodChange(worker.id, !att.food)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                            att.food ? "bg-emerald-600" : "bg-gray-300"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                              att.food ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div>
                        <p className="text-lg font-bold text-emerald-600">₹{wage.toFixed(2)}</p>
                        {att.hours > 0 && !att.food && (
                          <p className="text-xs text-gray-500">+₹50 no food bonus</p>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Save Button */}
      <div className="mt-6 flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              Saving...
            </>
          ) : (
            <>Save Attendance</>
          )}
        </button>
      </div>
    </div>
  );
}
