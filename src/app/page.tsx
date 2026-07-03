"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import Link from "next/link";
import { CardSkeleton, ChartSkeleton } from "@/components/Skeleton";
import { chartTooltipProps } from "@/components/ChartTooltip";
import { useToast } from "@/components/Toast";
import { fetchJson } from "@/lib/api";

interface BalanceItem {
  debtorId: string;
  debtorName: string;
  totalOwed: number;
  totalPaid: number;
  balance: number;
}

interface DailyData {
  date: string;
  total: number;
}

interface ReportData {
  balances: BalanceItem[];
  dailyData: DailyData[];
  paymentData: DailyData[];
  totalAmount: number;
  totalPayments: number;
}

import DebtorAvatar from "@/components/ui/DebtorAvatar";

export default function DashboardPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [data, setData] = useState<ReportData | null>(null);
  const [debtorColors, setDebtorColors] = useState<Map<string, string>>(new Map());
  const [debtorAvatars, setDebtorAvatars] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    Promise.all([
      fetchJson("/api/reports"),
      fetchJson("/api/debtors"),
    ]).then(([reportData, debtorsArr]) => {
      setData(reportData as ReportData);
      if (Array.isArray(debtorsArr)) {
        const m = new Map<string, string>();
        const a = new Map<string, string>();
        for (const d of debtorsArr as { id: string; color: string; avatar?: string }[]) {
          m.set(d.id, d.color);
          if (d.avatar) a.set(d.id, d.avatar);
        }
        setDebtorColors(m);
        setDebtorAvatars(a);
      }
    })
    .catch(() => toast("ไม่สามารถโหลดข้อมูลหน้าแรกได้ กรุณาลองใหม่อีกครั้ง", "error"))
    .finally(() => setLoading(false));
  }, [toast]);

  if (loading) {
    return (
      <div className="space-y-8 max-w-6xl mx-auto">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h2>
          <p className="text-sm text-gray-500  mt-1">ภาพรวมเงินกลางทั้งหมด</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6 space-y-4">
          <div className="animate-pulse bg-gray-200 dark:bg-gray-700 rounded h-5 w-1/4" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between p-3">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full animate-pulse bg-gray-200 dark:bg-gray-700" />
                <div className="animate-pulse bg-gray-200 dark:bg-gray-700 rounded h-4 w-24" />
              </div>
              <div className="space-y-1">
                <div className="animate-pulse bg-gray-200 dark:bg-gray-700 rounded h-3 w-32" />
                <div className="animate-pulse bg-gray-200 dark:bg-gray-700 rounded h-2 w-40" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-full py-24">
        <p className="text-gray-400 dark:text-gray-500">ไม่พบข้อมูล</p>
      </div>
    );
  }

  const totalDebt = data.balances.reduce((s, b) => s + Math.max(0, b.balance), 0);
  const pieData = data.balances
    .filter((b) => b.totalOwed > 0)
    .map((b) => ({
      name: b.debtorName || "ไม่ระบุ",
      value: b.totalOwed,
      color: debtorColors.get(b.debtorId) || "#a3a3a3",
    }));

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Dashboard</h2>
        <p className="text-sm text-gray-500  mt-1">ภาพรวมเงินกลางทั้งหมด</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6">
          <p className="text-sm text-gray-500  font-medium">บิลค่าใช้จ่ายทั้งหมด</p>
          <p className="text-3xl font-bold mt-2 text-gray-900 dark:text-gray-100">฿{data.totalAmount.toLocaleString()}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6">
          <p className="text-sm text-gray-500  font-medium">ชำระแล้วทั้งหมด</p>
          <p className="text-3xl font-bold mt-2 text-emerald-600 dark:text-emerald-400">฿{data.totalPayments.toLocaleString()}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6">
          <p className="text-sm text-gray-500  font-medium">ยอดค้างชำระทั้งหมด</p>
          <p className={`text-3xl font-bold mt-2 ${totalDebt > 0 ? "text-red-500 dark:text-red-400" : "text-gray-900 dark:text-gray-100"}`}>
            ฿{totalDebt.toLocaleString()}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">ค่าใช้จ่ายรายวัน</h3>
          {data.dailyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={data.dailyData}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#333" : "#f0f0f0"} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: unknown) => [`฿${Number(value).toLocaleString()}`, "ยอด"]}
                  {...chartTooltipProps(isDark)}
                />
                <Bar dataKey="total" fill={isDark ? "#e5e5e5" : "#0a0a0a"} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-10">ยังไม่มีข้อมูล</p>
          )}
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">ยอดค่าใช้จ่ายที่เกิดขึ้น/คน</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: unknown) => [`฿${Number(value).toLocaleString()}`, "ยอด"]}
                  {...chartTooltipProps(isDark)}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-10">ยังไม่มีข้อมูล</p>
          )}
        </div>
      </div>

      {data.balances.length > 0 && (
        <div>
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">ยอดการใช้จ่ายของสมาชิก CCoF</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.balances.map((b) => {
              const color = debtorColors.get(b.debtorId);
              const avatar = debtorAvatars.get(b.debtorId);
              return (
                <Link
                  key={b.debtorId}
                  href={`/debtors/${b.debtorId}`}
                  className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md hover:border-gray-300 hover:-translate-y-0.5 transition-all duration-200 p-5 flex flex-col items-center text-center"
                >
                  <DebtorAvatar name={b.debtorName || "?"} color={color || "#a3a3a3"} avatar={avatar} size="md" />
                  <span className="font-semibold text-gray-900 dark:text-gray-100 mt-3">{b.debtorName || "ไม่ระบุ"}</span>
                  <div className="mt-4 w-full space-y-1.5 pt-3 border-t border-gray-100 dark:border-gray-800">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400 dark:text-gray-500">ใช้จ่าย</span>
                      <span className="font-semibold text-gray-900 dark:text-gray-100">
                        ฿{b.totalOwed.toLocaleString()}
                      </span>
                    </div>
                    {b.balance > 0 ? (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400 dark:text-gray-500">ค้างชำระ</span>
                        <span className="font-semibold text-red-500 dark:text-red-400">
                          ฿{b.balance.toLocaleString()}
                        </span>
                      </div>
                    ) : b.balance < 0 ? (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400 dark:text-gray-500">เครดิต</span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          ฿{Math.abs(b.balance).toLocaleString()}
                        </span>
                      </div>
                    ) : (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400 dark:text-gray-500">คงเหลือ</span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">—</span>
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}
      {data.balances.length === 0 && (
        <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-6">ยังไม่มีเพื่อน</p>
      )}
    </div>
  );
}