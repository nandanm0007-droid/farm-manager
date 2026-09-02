"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, CalendarCheck, Banknote, Sprout, HandCoins, LogOut } from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/workers", label: "Workers", icon: Users },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck },
  { href: "/wages", label: "Wages & Payments", icon: Banknote },
  { href: "/loans", label: "Loans", icon: HandCoins },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (!cancelled && res.ok) {
          const json = await res.json();
          setUserEmail(json.user?.email ?? null);
        } else if (!cancelled && res.status === 401) {
          router.replace("/login");
        }
      } catch {
        // ignore network errors here
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 bg-emerald-900 text-white shadow-xl">
      <div className="flex items-center gap-3 border-b border-emerald-700 px-6 py-6">
        <Sprout className="h-8 w-8 text-emerald-300" />
        <div>
          <h1 className="text-lg font-bold tracking-tight">Farm Manager</h1>
          <p className="text-xs text-emerald-300">Worker Analysis</p>
        </div>
      </div>
      <nav className="mt-6 space-y-1 px-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-all ${
                isActive
                  ? "bg-emerald-700 text-white shadow-inner"
                  : "text-emerald-200 hover:bg-emerald-800 hover:text-white"
              }`}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="absolute bottom-0 left-0 right-0 border-t border-emerald-700 px-6 py-4">
        {userEmail && (
          <p className="text-xs text-emerald-100 truncate mb-2" title={userEmail}>
            {userEmail}
          </p>
        )}
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-xs font-medium text-emerald-300 hover:text-white transition mb-3"
        >
          <LogOut className="h-3.5 w-3.5" /> Logout
        </button>
        <p className="text-xs text-emerald-400">
          8 hrs/day • Custom wages
        </p>
        <p className="text-xs text-emerald-300 mt-1">
          +₹50 extra if no food
        </p>
      </div>
    </aside>
  );
}
