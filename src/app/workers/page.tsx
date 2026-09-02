"use client";

import { useEffect, useState } from "react";
import { useRequireAuth } from "@/components/useRequireAuth";
import { Users, Plus, Edit2, Trash2, X, Phone, DollarSign } from "lucide-react";
import { Badge } from "@/components/ui";
import { format } from "date-fns";

interface Worker {
  id: number;
  name: string;
  gender: string;
  phone: string | null;
  wageRate: number;
  joinedDate: string;
}

export default function WorkersPage() {
  useRequireAuth();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    gender: "male",
    phone: "",
    wageRate: 500,
    joinedDate: format(new Date(), "yyyy-MM-dd"),
  });

  const fetchWorkers = async () => {
    const res = await fetch("/api/workers");
    const data = await res.json();
    setWorkers(data);
    setLoading(false);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/workers");
      const data: Worker[] = await res.json();
      if (!cancelled) {
        setWorkers(data);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingWorker ? "PUT" : "POST";
    const body = editingWorker
      ? { ...formData, id: editingWorker.id }
      : formData;

    await fetch("/api/workers", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    setFormData({
      name: "",
      gender: "male",
      phone: "",
      wageRate: 500,
      joinedDate: format(new Date(), "yyyy-MM-dd"),
    });
    setEditingWorker(null);
    setShowForm(false);
    fetchWorkers();
  };

  const handleEdit = (worker: Worker) => {
    setEditingWorker(worker);
    setFormData({
      name: worker.name,
      gender: worker.gender,
      phone: worker.phone || "",
      wageRate: worker.wageRate,
      joinedDate: worker.joinedDate,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this worker?")) return;
    await fetch(`/api/workers?id=${id}`, { method: "DELETE" });
    fetchWorkers();
  };

  const handleGenderChange = (gender: string) => {
    setFormData((prev) => ({
      ...prev,
      gender,
      // Set default wage based on gender only if not editing
      wageRate: editingWorker ? prev.wageRate : (gender === "male" ? 500 : 350),
    }));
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
          <h1 className="text-3xl font-bold text-gray-900">Workers</h1>
          <p className="text-gray-500 mt-1">Manage your farm workers and customize wages</p>
        </div>
        <button
          onClick={() => {
            setEditingWorker(null);
            setFormData({
              name: "",
              gender: "male",
              phone: "",
              wageRate: 500,
              joinedDate: format(new Date(), "yyyy-MM-dd"),
            });
            setShowForm(true);
          }}
          className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-lg hover:bg-emerald-700 transition shadow-md"
        >
          <Plus className="h-5 w-5" />
          Add Worker
        </button>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between bg-emerald-600 px-6 py-4">
              <h2 className="text-lg font-semibold text-white">
                {editingWorker ? "Edit Worker" : "Add New Worker"}
              </h2>
              <button onClick={() => setShowForm(false)} className="text-white/80 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                  placeholder="Enter worker name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Gender *</label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => handleGenderChange("male")}
                    className={`flex-1 py-2.5 rounded-lg border-2 font-medium text-sm transition ${
                      formData.gender === "male"
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-200 text-gray-500 hover:border-gray-300"
                    }`}
                  >
                    ♂ Male
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenderChange("female")}
                    className={`flex-1 py-2.5 rounded-lg border-2 font-medium text-sm transition ${
                      formData.gender === "female"
                        ? "border-pink-500 bg-pink-50 text-pink-700"
                        : "border-gray-200 text-gray-500 hover:border-gray-300"
                    }`}
                  >
                    ♀ Female
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <DollarSign className="inline h-4 w-4 mr-1" />
                  Daily Wage (₹) * <span className="text-xs text-gray-500">(for 8 hours)</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  value={formData.wageRate}
                  onChange={(e) => setFormData({ ...formData, wageRate: parseFloat(e.target.value) })}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none text-lg font-semibold"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Hourly rate: ₹{(formData.wageRate / 8).toFixed(2)}/hour
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  <Phone className="inline h-4 w-4 mr-1" />
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                  placeholder="Enter phone number"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Joined Date</label>
                <input
                  type="date"
                  required
                  value={formData.joinedDate}
                  onChange={(e) => setFormData({ ...formData, joinedDate: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                />
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800">
                <strong>Wage Rules:</strong>
                <ul className="list-disc list-inside mt-1 space-y-0.5">
                  <li>Full wage for 8 hours of work</li>
                  <li>Pro-rated for partial hours</li>
                  <li>+₹50 bonus if food not provided</li>
                </ul>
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
                  {editingWorker ? "Update" : "Add"} Worker
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Workers List */}
      <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
        {workers.length === 0 ? (
          <div className="text-center py-16">
            <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-500">No workers yet</h3>
            <p className="text-gray-400 mt-1">Click &quot;Add Worker&quot; to get started</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
            {workers.map((worker) => (
              <div
                key={worker.id}
                className="border border-gray-100 rounded-xl p-5 hover:shadow-md transition bg-gray-50"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center text-white text-lg font-bold ${
                        worker.gender === "male" ? "bg-blue-500" : "bg-pink-500"
                      }`}
                    >
                      {worker.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{worker.name}</h3>
                      <Badge variant={worker.gender === "male" ? "default" : "warning"}>
                        {worker.gender === "male" ? "♂ Male" : "♀ Female"}
                      </Badge>
                    </div>
                  </div>
                </div>
                {worker.phone && (
                  <p className="text-sm text-gray-500 mb-2 flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" /> {worker.phone}
                  </p>
                )}
                <div className="bg-white rounded-lg p-3 mb-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">Daily Wage (8hrs)</span>
                    <span className="font-bold text-lg text-gray-900">₹{worker.wageRate}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-500 mt-1">
                    <span>Hourly Rate</span>
                    <span className="font-medium">₹{(worker.wageRate / 8).toFixed(2)}/hr</span>
                  </div>
                </div>
                <div className="text-xs text-gray-500 mb-3">
                  Joined: {format(new Date(worker.joinedDate), "dd MMM yyyy")}
                </div>
                <div className="flex gap-2 pt-3 border-t border-gray-200">
                  <button
                    onClick={() => handleEdit(worker)}
                    className="flex items-center gap-1 flex-1 justify-center py-2 text-sm text-emerald-600 hover:bg-emerald-50 rounded-lg transition"
                  >
                    <Edit2 className="h-4 w-4" /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(worker.id)}
                    className="flex items-center gap-1 flex-1 justify-center py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition"
                  >
                    <Trash2 className="h-4 w-4" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
