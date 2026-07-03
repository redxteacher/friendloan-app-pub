"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, LineChart, Line,
} from "recharts";
import { CardSkeleton, ChartSkeleton } from "@/components/Skeleton";
import { chartTooltipProps } from "@/components/ChartTooltip";
import { useToast } from "@/components/Toast";
import { fetchJson } from "@/lib/api";

interface ReportData {
  balances: { debtorId: string; debtorName: string; totalOwed: number; totalPaid: number; balance: number }[];
  dailyData: { date: string; total: number }[];
  paymentData: { date: string; amount: number }[];
  totalAmount: number;
  totalPayments: number;
}

export default function ReportsPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"daily" | "monthly" | "yearly">("daily");
  const { toast } = useToast();

  useEffect(() => {
    fetchJson("/api/reports")
      .then((d) => setData(d as ReportData))
      .catch(() => toast("ไม่สามารถโหลดรายงานได้", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">รายงาน</h2>
          <p className="text-sm text-gray-500  mt-1">วิเคราะห์ค่าใช้จ่ายและการชำระหนี้</p>
        </div>
        <div className="flex gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse bg-gray-200 dark:bg-gray-700 rounded-lg h-10 w-24" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
        <ChartSkeleton />
      </div>
    );
  }

  if (!data) {
    return <p className="text-gray-400 dark:text-gray-500 py-20 text-center">ไม่พบข้อมูล</p>;
  }

  const aggregate = (items: { date: string; value: number }[], mode: string) => {
    const map = new Map<string, number>();
    for (const item of items) {
      if (!item.date) continue;
      let key = item.date;
      if (mode === "monthly") key = item.date.slice(0, 7);
      if (mode === "yearly") key = item.date.slice(0, 4);
      map.set(key, (map.get(key) || 0) + item.value);
    }
    return Array.from(map.entries())
      .map(([date, value]) => ({ date, value }))
      .sort((a, b) => a.date.localeCompare(b.date));
  };

  const spendingChart = aggregate(
    data.dailyData.map((d) => ({ date: d.date, value: d.total })),
    view
  );
  const paymentChart = aggregate(
    data.paymentData.map((d) => ({ date: d.date, value: d.amount })),
    view
  );

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">รายงาน</h2>
        <p className="text-sm text-gray-500  mt-1">วิเคราะห์ค่าใช้จ่ายและการชำระหนี้</p>
      </div>

      <div className="flex gap-2">
        {(["daily", "monthly", "yearly"] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              view === v
                ? "bg-gray-900 text-white shadow-sm border border-gray-800"
                : "bg-white dark:bg-gray-800 border border-gray-800  text-gray-600  hover:border-gray-800"
            }`}
          >
            {v === "daily" ? "รายวัน" : v === "monthly" ? "รายเดือน" : "รายปี"}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5">
          <p className="text-sm text-gray-500  font-medium">ค่าใช้จ่ายทั้งหมด</p>
          <p className="text-2xl font-bold mt-1 text-gray-900 dark:text-gray-100">฿{data.totalAmount.toLocaleString()}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5">
          <p className="text-sm text-gray-500  font-medium">ชำระแล้ว</p>
          <p className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">฿{data.totalPayments.toLocaleString()}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">
            ค่าใช้จ่าย{view === "daily" ? "รายวัน" : view === "monthly" ? "รายเดือน" : "รายปี"}
          </h3>
          {spendingChart.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={spendingChart}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#333" : "#f0f0f0"} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v: unknown) => [`฿${Number(v).toLocaleString()}`, "ยอด"]}
                  {...chartTooltipProps(isDark)}
                />
                <Bar dataKey="value" fill={isDark ? "#e5e5e5" : "#0a0a0a"} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-10">ไม่มีข้อมูล</p>
          )}
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">
            การชำระหนี้{view === "daily" ? "รายวัน" : view === "monthly" ? "รายเดือน" : "รายปี"}
          </h3>
          {paymentChart.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={paymentChart}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#333" : "#f0f0f0"} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v: unknown) => [`฿${Number(v).toLocaleString()}`, "ชำระ"]}
                  {...chartTooltipProps(isDark)}
                />
                <Line type="monotone" dataKey="value" stroke="#16a34a" strokeWidth={2} dot={{ fill: "#16a34a", r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-10">ไม่มีข้อมูล</p>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5">
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">เปรียบเทียบยอดหนี้ตามเพื่อน</h3>
        {data.balances.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.balances} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#333" : "#f0f0f0"} />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="debtorName" width={100} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(v: unknown) => [`฿${Number(v).toLocaleString()}`, ""]}
                  {...chartTooltipProps(isDark)}
                />
              <Bar dataKey="totalOwed" fill={isDark ? "#e5e5e5" : "#0a0a0a"} radius={[0, 4, 4, 0]} name="ยอดหนี้ทั้งหมด" />
              <Bar dataKey="totalPaid" fill={isDark ? "#4ade80" : "#16a34a"} radius={[0, 4, 4, 0]} name="ชำระแล้ว" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-10">ไม่มีข้อมูลเพื่อน</p>
        )}
      </div>
    </div>
  );
}