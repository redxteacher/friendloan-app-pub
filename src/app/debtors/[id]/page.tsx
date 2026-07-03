"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useTheme } from "next-themes";
import { useParams } from "next/navigation";
import Image from "next/image";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";
import { Debtor, Receipt, ReceiptItem, Payment, Transfer } from "@/lib/types";
import { ConfirmModal } from "@/components/ConfirmModal";
import { CardSkeleton, ChartSkeleton, TableSkeleton } from "@/components/Skeleton";
import { chartTooltipProps } from "@/components/ChartTooltip";
import { useToast } from "@/components/Toast";
import { fetchJson } from "@/lib/api";

const IconCheck = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IconClock = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

const IconX = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const IconCreditor = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
  </svg>
);

const IconRecipient = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" />
  </svg>
);

const IconAmount = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
  </svg>
);

const IconShield = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><polyline points="9 12 11 14 15 10" />
  </svg>
);

import DebtorAvatar from "@/components/ui/DebtorAvatar";

/** Reusable 6-digit PIN input component */
function PinInput({ value, onChange, idPrefix }: { value: string; onChange: (v: string) => void; idPrefix: string }) {
  return (
    <div className="flex justify-center gap-2">
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const digit = value[i] || "";
        const elId = `${idPrefix}-${i}`;
        return (
          <input
            key={i}
            id={elId}
            ref={(el) => { if (i === 0 && el) setTimeout(() => el.focus(), 50); }}
            className="w-11 h-14 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-center text-xl font-bold text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-white focus:border-transparent transition-all"
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit ? "•" : ""}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "");
              if (!val) return;
              const chars = value.split("");
              chars[i] = val.slice(-1);
              onChange(chars.join("").slice(0, 6));
              if (i < 5) {
                const next = document.getElementById(`${idPrefix}-${i + 1}`);
                if (next) next.focus();
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !value[i] && i > 0) {
                const prev = document.getElementById(`${idPrefix}-${i - 1}`);
                if (prev) prev.focus();
              }
            }}
          />
        );
      })}
    </div>
  );
}

interface ReceiptGroup {
  receipt: Receipt;
  items: ReceiptItem[];
  total: number;
}

interface CreditorBalance {
  creditorId: string;
  creditorName: string;
  totalOwed: number;
  totalPaid: number;
  totalSent: number;
  totalReceived: number;
  effectivePaid: number;
  balance: number; // negative = credit
}

export default function DebtorDetailPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const params = useParams();
  const id = params.id as string;
  const { toast } = useToast();

  const [debtor, setDebtor] = useState<Debtor | null>(null);
  const [allDebtors, setAllDebtors] = useState<Debtor[]>([]);
  const [items, setItems] = useState<ReceiptItem[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [allReceipts, setAllReceipts] = useState<Receipt[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [profilePreview, setProfilePreview] = useState<string | null>(null);
  const [selectedReceiptId, setSelectedReceiptId] = useState<string | null>(null);

  // Transfer modal state
  const [showTransferForm, setShowTransferForm] = useState(false);
  const [transferTo, setTransferTo] = useState("");
  const [transferCreditor, setTransferCreditor] = useState("");
  const [transferAmount, setTransferAmount] = useState(0);
  const [transferPin, setTransferPin] = useState("");
  const [transferSubmitting, setTransferSubmitting] = useState(false);
  const [transferStep, setTransferStep] = useState(1);
  const [activeTab, setActiveTab] = useState<"overview" | "receipts" | "payments" | "transfers">("overview");

  // Cancel/Reject confirmation
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);

  // PIN management modal
  const [showPinForm, setShowPinForm] = useState(false);
  const [pinNew, setPinNew] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [pinCurrent, setPinCurrent] = useState("");
  const [pinSubmitting, setPinSubmitting] = useState(false);

  // Creditor verify PIN per transfer
  const [verifyTransferId, setVerifyTransferId] = useState<string | null>(null);
  const [verifyTransferPinInput, setVerifyTransferPinInput] = useState("");
  const [verifyTransferSubmitting, setVerifyTransferSubmitting] = useState(false);

  const handleCreditorVerify = async (transferId: string) => {
    if (!verifyTransferPinInput || verifyTransferPinInput.length < 6) {
      toast("กรุณากรอก PIN 6 หลัก", "error");
      return;
    }
    setVerifyTransferSubmitting(true);
    try {
      const verifyRes = await fetch(`/api/transfers/${transferId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: verifyTransferPinInput, debtorId: id }),
      });
      const verifyData = await verifyRes.json();
      if (verifyRes.ok) {
        toast("ยืนยันสำเร็จ", "success");
        setVerifyTransferId(null);
        setVerifyTransferPinInput("");
        loadData();
      } else {
        toast(verifyData.error || "PIN ไม่ถูกต้อง", "error");
        setVerifyTransferPinInput("");
      }
    } catch {
      toast("เกิดข้อผิดพลาด", "error");
    }
    setVerifyTransferSubmitting(false);
  };

  const loadData = useCallback(() => {
    setLoading(true);
    fetchJson(`/api/debtors/${id}?detail=true`)
      .then((raw) => {
        const data = raw as { debtor: Debtor | null; debtors: Debtor[]; items: ReceiptItem[]; receipts: Receipt[]; payments: Payment[]; transfers: Transfer[] };
        setDebtor(data.debtor);
        setAllDebtors(data.debtors);
        setItems(data.items);
        setAllReceipts(data.receipts);
        setPayments(data.payments);
        setTransfers(data.transfers);
      })
      .catch(() => toast("ไม่สามารถโหลดข้อมูลของเพื่อนได้", "error"))
      .finally(() => setLoading(false));
  }, [id, toast]);

  useEffect(() => { loadData(); }, [loadData]);

  const receiptMap = useMemo(() => new Map(allReceipts.map((r) => [r.id, r])), [allReceipts]);
  const debtorIdMap = useMemo(() => new Map(allDebtors.map((d) => [d.id, d])), [allDebtors]);

  // Group items by receipt
  const receiptGroups = useMemo((): ReceiptGroup[] => {
    const groupMap = new Map<string, ReceiptItem[]>();
    for (const item of items) {
      if (!item.receiptId) continue;
      if (!groupMap.has(item.receiptId)) groupMap.set(item.receiptId, []);
      groupMap.get(item.receiptId)!.push(item);
    }
    return Array.from(groupMap.entries())
      .map(([receiptId, groupItems]) => {
        const receipt = receiptMap.get(receiptId);
        const total = groupItems.reduce((s, i) => s + i.price * i.quantity, 0);
        return { receipt: receipt || { id: receiptId } as Receipt, items: groupItems, total };
      })
      .sort((a, b) => {
        const da = a.receipt?.date || "";
        const db = b.receipt?.date || "";
        return db.localeCompare(da);
      });
  }, [items, receiptMap]);

  // Aggregate verified payments for this debtor grouped by creditor
  const paymentsByCreditor = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of payments) {
      if (!p.verified) continue;
      if (!p.creditor) continue;
      map.set(p.creditor, (map.get(p.creditor) || 0) + p.amount);
    }
    return map;
  }, [payments]);

  // Calculate balances per creditor (paidBy is now debtorId)
  // Transfer credits are auto-created as receipt_items + payments, so balance works naturally
  const creditorBalances = useMemo((): CreditorBalance[] => {
    const map = new Map<string, { owed: number; paid: number; name: string }>();
    // Sum owed from items grouped by receipt's paidBy (debtorId)
    for (const group of receiptGroups) {
      const creditorId = group.receipt?.paidBy;
      if (!creditorId || creditorId === id) continue; // skip self
      const creditorDebtor = debtorIdMap.get(creditorId);
      if (!creditorDebtor) continue;
      const prev = map.get(creditorId);
      if (prev) {
        prev.owed += group.total;
      } else {
        map.set(creditorId, { owed: group.total, paid: 0, name: creditorDebtor.name });
      }
    }
    // Add payments
    for (const [creditorVal, amount] of paymentsByCreditor) {
      const matched = debtorIdMap.get(creditorVal);
      const creditorId = matched?.id || creditorVal;
      const creditorName = matched?.name || creditorVal;
      const prev = map.get(creditorId);
      if (prev) {
        prev.paid += amount;
      } else if (creditorId !== id) {
        map.set(creditorId, { owed: 0, paid: amount, name: creditorName });
      }
    }
    return Array.from(map.entries()).map(([creditorId, v]) => ({
      creditorId,
      creditorName: v.name,
      totalOwed: v.owed,
      totalPaid: v.paid,
      totalSent: 0,
      totalReceived: 0,
      effectivePaid: v.paid,
      balance: v.owed - v.paid,
    }));
  }, [receiptGroups, debtorIdMap, id, paymentsByCreditor]);

  const totalOwed = creditorBalances.reduce((s, c) => s + c.totalOwed, 0);
  const totalPaid = creditorBalances.reduce((s, c) => s + c.totalPaid, 0);
  // overallBalance: sum of positive balances (actual debt), exclude credits
  const overallBalance = creditorBalances.reduce((s, c) => s + Math.max(0, c.balance), 0);

  // Available creditors with credit (balance < 0)
  const creditCreditors = creditorBalances.filter((c) => c.balance < 0);

  // Daily chart data
  const chartData = useMemo(() => {
    const dailyMap = new Map<string, number>();
    for (const group of receiptGroups) {
      const d = group.receipt?.date || "ไม่ระบุ";
      dailyMap.set(d, (dailyMap.get(d) || 0) + group.total);
    }
    return Array.from(dailyMap.entries())
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [receiptGroups]);

  const paymentChartData = useMemo(() => {
    const dailyMap = new Map<string, number>();
    for (const p of payments) {
      if (!p.verified) continue;
      dailyMap.set(p.date, (dailyMap.get(p.date) || 0) + p.amount);
    }
    return Array.from(dailyMap.entries())
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [payments]);

  const selectedGroup = selectedReceiptId
    ? receiptGroups.find((g) => g.receipt?.id === selectedReceiptId) || null
    : null;

  const handleCancelConfirm = async () => {
    const tId = cancelTargetId;
    if (!tId) return;
    setCancelTargetId(null);
    const res = await fetch(`/api/transfers/${tId}?debtorId=${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      loadData();
    } else {
      toast(data.error || "ไม่สามารถลบรายการได้", "error");
    }
  };

  const handleTransfer = async () => {
    if (!transferTo || !transferCreditor || transferAmount <= 0) {
      toast("กรุณากรอกข้อมูลให้ครบ", "error");
      return;
    }
    if (transferTo === id) {
      toast("ไม่สามารถโอนให้ตัวเองได้", "error");
      return;
    }
    if (!transferPin || transferPin.length < 6) {
      toast("กรุณากรอก PIN 6 หลัก", "error");
      return;
    }
    setTransferSubmitting(true);
    try {
      // Create transfer
      const res = await fetch("/api/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          from: id, amount: transferAmount, to: transferTo, creditor: transferCreditor,
          date: new Date().toISOString().split("T")[0],
          note: `โอนเครดิตจาก ${debtor?.name} ไป ${debtorIdMap.get(transferTo)?.name || transferTo}`,
        }),
      });
      const transfer = await res.json();
      if (!transfer.id) { toast("สร้างคำขอไม่สำเร็จ", "error"); return; }

      // Verify immediately with PIN
      const verifyRes = await fetch(`/api/transfers/${transfer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: transferPin, debtorId: id }),
      });
      const verifyData = await verifyRes.json();
      if (verifyRes.ok) {
        toast("โอนเครดิตสำเร็จ", "success");
        setShowTransferForm(false);
        setTransferStep(1);
        setTransferPin("");
        loadData();
      } else {
        // Mark transfer as rejected (status will be set to "rejected")
        await fetch(`/api/transfers/${transfer.id}`, { method: "DELETE" });
        toast(verifyData.error || "PIN ไม่ถูกต้อง", "error");
        loadData();
      }
    } catch {
      toast("เกิดข้อผิดพลาด", "error");
    }
    setTransferSubmitting(false);
  };

  const handlePinSubmit = async () => {
    if (!pinNew || pinNew.length !== 6) { toast("PIN ต้องเป็น 6 หลัก", "error"); return; }
    if (pinNew !== pinConfirm) { toast("PIN ไม่ตรงกัน", "error"); return; }
    setPinSubmitting(true);
    try {
      const body: Record<string, string> = { newPin: pinNew };
      if (debtor?.pin) { body.currentPin = pinCurrent; }
      const res = await fetch(`/api/debtors/${id}/pin`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (res.ok) {
        toast(debtor?.pin ? "เปลี่ยน PIN สำเร็จ" : "ตั้ง PIN สำเร็จ", "success");
        setShowPinForm(false);
        setPinNew(""); setPinConfirm(""); setPinCurrent("");
        loadData();
      } else {
        toast(data.error || "เกิดข้อผิดพลาด", "error");
      }
    } catch { toast("เกิดข้อผิดพลาด", "error"); }
    setPinSubmitting(false);
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full animate-pulse bg-gray-200 dark:bg-gray-700" />
          <div className="space-y-2">
            <div className="animate-pulse bg-gray-200 dark:bg-gray-700 rounded h-6 w-40" />
            <div className="animate-pulse bg-gray-200 dark:bg-gray-700 rounded h-4 w-56" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <CardSkeleton /><CardSkeleton /><CardSkeleton />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartSkeleton /><ChartSkeleton />
        </div>
        <TableSkeleton rows={4} cols={6} />
        <TableSkeleton rows={3} cols={3} />
      </div>
    );
  }

  if (!debtor) {
    return (
      <div className="max-w-3xl mx-auto py-24 text-center">
        <p className="text-gray-400 dark:text-gray-500 text-lg">ไม่พบเพื่อนนี้</p>
      </div>
    );
  }

  const inputClass = "w-full border border-gray-300 dark:border-gray-700 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-gray-100 focus:border-transparent text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-all";

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10">

      {/* Header */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 sm:gap-4">
            {debtor.avatar ? (
              <button onClick={() => setProfilePreview(debtor.avatar)} className="flex-shrink-0 hover:opacity-80 transition-opacity rounded-full">
                <DebtorAvatar name={debtor.name} color={debtor.color} avatar={debtor.avatar} size="lg" />
              </button>
            ) : (
              <DebtorAvatar name={debtor.name} color={debtor.color} size="lg" />
            )}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">{debtor.name}</h2>
              <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ring-1 ring-inset mt-1 ${
                overallBalance > 0
                  ? "bg-red-50 dark:bg-red-900/20 text-red-700 ring-red-500/20"
                  : "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20"
              }`}>
                {overallBalance > 0 ? "ค้างชำระ (ลูกหนี้)" : "ไม่มีหนี้คงค้าง"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={() => { setShowPinForm(true); setPinNew(""); setPinConfirm(""); setPinCurrent(""); }}
              className="inline-flex items-center gap-1.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-semibold px-4 py-2 rounded-lg transition-all shadow-sm"
              title={debtor?.pin ? "เปลี่ยน PIN" : "ตั้ง PIN"}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
              {debtor?.pin ? "เปลี่ยน PIN" : "ตั้ง PIN"}
            </button>
            {creditCreditors.length > 0 && (
              <button
                onClick={() => { setShowTransferForm(true); setTransferTo(""); setTransferCreditor(""); setTransferAmount(0); setTransferPin(""); setTransferStep(1); }}
                className="inline-flex items-center gap-1.5 bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-all shadow-sm"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></svg>
                โอนเครดิต
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tab navigation */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="flex overflow-x-auto">
          {[
            { key: "overview" as const, label: "ภาพรวม" },
            { key: "receipts" as const, label: "รายการใช้จ่าย" },
            { key: "payments" as const, label: "การชำระหนี้" },
            { key: "transfers" as const, label: "การโอนเครดิต" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 min-w-fit px-4 py-3 text-sm font-semibold text-center border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.key
                  ? "border-gray-900 dark:border-white text-gray-900 dark:text-gray-100"
                  : "border-transparent text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab: Overview */}
      {activeTab === "overview" && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5">
              <p className="text-sm text-gray-500 font-medium">ยอดหนี้รวม</p>
              <p className="text-2xl font-bold mt-1 text-gray-900 dark:text-gray-100">฿{totalOwed.toLocaleString()}</p>
            </div>
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5">
              <p className="text-sm text-gray-500 font-medium">ชำระรวม</p>
              <p className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">฿{totalPaid.toLocaleString()}</p>
            </div>
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5">
              <p className="text-sm text-gray-500 font-medium">คงเหลือรวม</p>
              <p className={`text-2xl font-bold mt-1 ${overallBalance > 0 ? "text-red-500 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"}`}>
                ฿{overallBalance.toLocaleString()}
              </p>
            </div>
          </div>
          {creditorBalances.length > 0 && (
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
              <div className="px-5 pt-5 pb-3">
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">ยอดแยกตามเจ้าหนี้</h3>
                <p className="text-xs text-gray-500 mt-0.5">หนี้ที่ค้างแต่ละบุคคล (ไม่หักลบกัน)</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-y border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      <th className="py-3 px-5 font-medium">เจ้าหนี้</th>
                      <th className="py-3 px-5 font-medium text-right">ยอดหนี้</th>
                      <th className="py-3 px-5 font-medium text-right">ชำระแล้ว</th>
                      <th className="py-3 px-5 font-medium text-right">คงเหลือ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                    {creditorBalances.map((c) => (
                      <tr key={c.creditorId} className="hover:bg-gray-100 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="py-3 px-5 text-gray-900 dark:text-gray-200 font-medium">{c.creditorName}</td>
                        <td className="py-3 px-5 text-right text-gray-600 dark:text-gray-400">฿{c.totalOwed.toLocaleString()}</td>
                        <td className="py-3 px-5 text-right text-emerald-600 dark:text-emerald-400 font-medium">฿{c.totalPaid.toLocaleString()}</td>
                        <td className={`py-3 px-5 text-right font-semibold ${
                          c.balance > 0 ? "text-red-500 dark:text-red-400" : c.balance < 0 ? "text-emerald-600 dark:text-emerald-400" : "text-gray-500"
                        }`}>
                          {c.balance > 0 ? `฿${c.balance.toLocaleString()} (ค้าง)` :
                           c.balance < 0 ? `฿${Math.abs(c.balance).toLocaleString()} (เครดิต)` :
                           "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5">
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">ค่าใช้จ่ายรายวัน</h3>
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#333" : "#f0f0f0"} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: unknown) => [`฿${Number(v).toLocaleString()}`, "ยอด"]} {...chartTooltipProps(isDark)} />
                    <Bar dataKey="amount" fill={isDark ? "#e5e5e5" : "#0a0a0a"} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-8">ยังไม่มีข้อมูล</p>
              )}
            </div>
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5">
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-3">การชำระหนี้รายวัน</h3>
              {paymentChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={paymentChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#333" : "#f0f0f0"} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: unknown) => [`฿${Number(v).toLocaleString()}`, "ชำระ"]} {...chartTooltipProps(isDark)} />
                    <Bar dataKey="amount" fill="#16a34a" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-gray-400 dark:text-gray-500 text-sm text-center py-8">ยังไม่มีการชำระ</p>
              )}
            </div>
          </div>
        </>
      )}

      {/* Tab: Receipts */}
      {activeTab === "receipts" && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="px-5 pt-5 pb-3">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">รายการใช้จ่าย (แยกตามบิล)</h3>
          </div>
          {receiptGroups.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60 text-left text-xs font-semibold text-gray-500 dark:text-gray-500 uppercase tracking-wider">
                    <th className="py-3 px-5 font-medium">วันที่</th>
                    <th className="py-3 px-5 font-medium">ร้านค้า</th>
                    <th className="py-3 px-5 font-medium">เจ้าของบิล</th>
                    <th className="py-3 px-5 font-medium text-right">รายการ</th>
                    <th className="py-3 px-5 font-medium text-right">ยอดรวม</th>
                    <th className="py-3 px-5 font-medium text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {receiptGroups.map((group) => {
                    const receipt = group.receipt;
                    const payerDebtor = receipt?.paidBy ? debtorIdMap.get(receipt.paidBy) : undefined;
                    return (
                      <tr key={receipt?.id || ""} className="hover:bg-gray-100 dark:hover:bg-gray-800/50 transition-colors cursor-pointer"
                        onClick={() => receipt?.id && setSelectedReceiptId(receipt.id)}>
                        <td className="py-3 px-5 text-gray-900 dark:text-gray-200">{receipt?.date || "-"}</td>
                        <td className="py-3 px-5 text-gray-600 dark:text-gray-400">{receipt?.storeName || "-"}</td>
                        <td className="py-3 px-5">
                          {payerDebtor ? (
                            <span className="inline-flex items-center gap-1.5">
                              <DebtorAvatar name={payerDebtor.name} color={payerDebtor.color} avatar={payerDebtor.avatar} size="xs" />
                              <span className="text-gray-700 dark:text-gray-300">{payerDebtor.name}</span>
                            </span>
                          ) : (
                            <span className="text-gray-400 dark:text-gray-500">{receipt?.paidBy || "-"}</span>
                          )}
                        </td>
                        <td className="py-3 px-5 text-right text-gray-600 dark:text-gray-400">{group.items.length} รายการ</td>
                        <td className="py-3 px-5 text-right font-semibold text-gray-900 dark:text-gray-200">฿{group.total.toLocaleString()}</td>
                        <td className="py-3 px-5 text-center"><span className="text-gray-400 dark:text-gray-500 text-xs underline">ดูรายละเอียด</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 pb-5"><div className="rounded-xl bg-gray-50 dark:bg-gray-800/50 py-8 text-center text-sm text-gray-400 dark:text-gray-500">ยังไม่มีรายการ</div></div>
          )}
        </div>
      )}

      {/* Tab: Payments */}
      {activeTab === "payments" && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="px-5 pt-5 pb-3"><h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">ประวัติการชำระหนี้</h3></div>
          {payments.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50/60 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <th className="py-3 px-5 font-medium">วันที่</th>
                    <th className="py-3 px-5 font-medium">จ่ายให้</th>
                    <th className="py-3 px-5 font-medium text-right">จำนวน</th>
                    <th className="py-3 px-5 font-medium">สถานะ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50 dark:bg-gray-800/50/40 transition-colors">
                      <td className="py-3 px-5 text-gray-900 dark:text-gray-100">{p.date}</td>
                      <td className="py-3 px-5">
                        {(() => {
                          const c = debtorIdMap.get(p.creditor);
                          return c ? (
                            <span className="inline-flex items-center gap-1.5">
                              <DebtorAvatar name={c.name} color={c.color} avatar={c.avatar} size="xs" />
                              <span className="text-gray-700 dark:text-gray-300">{c.name}</span>
                            </span>
                          ) : (
                            <span className="text-gray-400 dark:text-gray-500">{p.creditor || "-"}</span>
                          );
                        })()}
                      </td>
                      <td className="py-3 px-5 text-right font-semibold text-emerald-600 dark:text-emerald-400">฿{p.amount.toLocaleString()}</td>
                      <td className="py-3 px-5">
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ring-1 ring-inset ${
                          p.verified ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20"
                                     : "bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 ring-amber-500/20"
                        }`}>
                          {p.verified ? <><IconCheck /> ยืนยันแล้ว</> : <><IconClock /> รอตรวจสอบ</>}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 pb-5"><div className="rounded-xl bg-gray-50 dark:bg-gray-800/50 py-8 text-center text-sm text-gray-400 dark:text-gray-500">ยังไม่มีการชำระ</div></div>
          )}
        </div>
      )}

      {/* Tab: Transfers */}
      {activeTab === "transfers" && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="px-5 pt-5 pb-3"><h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">ประวัติการโอนเครดิต</h3></div>
          {transfers.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-y border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50/60 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <th className="py-3 px-5 font-medium">วันที่</th>
                    <th className="py-3 px-5 font-medium">จาก</th>
                    <th className="py-3 px-5 font-medium">ไปยัง</th>
                    <th className="py-3 px-5 font-medium">เจ้าหนี้</th>
                    <th className="py-3 px-5 font-medium text-right">จำนวน</th>
                    <th className="py-3 px-5 font-medium">สถานะ</th>
                    <th className="py-3 px-5 font-medium">หมายเหตุ</th>
                    <th className="py-3 px-5 font-medium"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {transfers.map((t) => {
                    const fromD = debtorIdMap.get(t.from);
                    const toD = debtorIdMap.get(t.to);
                    const credD = debtorIdMap.get(t.creditor);
                    return (
                      <tr key={t.id} className="hover:bg-gray-50 dark:bg-gray-800/50/40 transition-colors">
                        <td className="py-3 px-5 text-gray-900 dark:text-gray-100">{t.date}</td>
                        <td className="py-3 px-5 text-gray-700 dark:text-gray-300">{fromD?.name || t.from}</td>
                        <td className="py-3 px-5 text-gray-700 dark:text-gray-300">{toD?.name || t.to}</td>
                        <td className="py-3 px-5 text-gray-500 dark:text-gray-400">{credD?.name || t.creditor}</td>
                        <td className="py-3 px-5 text-right font-semibold text-gray-900 dark:text-gray-200">฿{t.amount.toLocaleString()}</td>
                        <td className="py-3 px-5">
                          {t.status === "rejected" ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400">ปฎิเสธ/ยกเลิก</span>
                          ) : t.fromVerified && t.creditorVerified ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400">ยืนยันแล้ว</span>
                          ) : t.fromVerified ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400">รอเจ้าหนี้ยืนยัน</span>
                          ) : t.creditorVerified ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400">รอเจ้าของเครดิตยืนยัน</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400">รอตรวจสอบ</span>
                          )}
                        </td>
                        <td className="py-3 px-5 text-gray-400 dark:text-gray-500 text-xs max-w-[120px] truncate">{t.note || "-"}</td>
                        <td className="py-3 px-5">
                          <div className="flex flex-col gap-1">
                            {t.status === "pending" && !t.fromVerified && !t.creditorVerified && t.from === id && (
                              <button
                                onClick={() => setCancelTargetId(t.id)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 transition-colors"
                              >
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                                ยกเลิก
                              </button>
                            )}
                            {t.status === "pending" && t.fromVerified && !t.creditorVerified && t.creditor === id && (
                              <button
                                onClick={() => setCancelTargetId(t.id)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 transition-colors"
                              >
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                                ปฏิเสธ
                              </button>
                            )}
                            {t.fromVerified && !t.creditorVerified && t.creditor === id && (
                              <button
                                onClick={() => { setVerifyTransferId(t.id); setVerifyTransferPinInput(""); }}
                                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors"
                              >
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="20 6 9 17 4 12" />
                                </svg>
                                ยืนยัน
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 pb-5"><div className="rounded-xl bg-gray-50 dark:bg-gray-800/50 py-8 text-center text-sm text-gray-400 dark:text-gray-500">ยังไม่มีการโอน</div></div>
          )}
        </div>
      )}

      {/* Receipt detail modal */}
      {selectedGroup && (
        <div className="fixed -inset-6 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setSelectedReceiptId(null)}>
          <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 w-full max-w-2xl mx-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 z-10 bg-white dark:bg-gray-900 flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 rounded-t-2xl">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{selectedGroup.receipt?.storeName || "บิล"}</h3>
                <p className="text-sm text-gray-500 mt-0.5">
                  {selectedGroup.receipt?.date || ""}
                  {selectedGroup.receipt?.paidBy ? (
                    <> · เจ้าของบิล: <span className="font-medium text-gray-700 dark:text-gray-300">
                      {debtorIdMap.get(selectedGroup.receipt.paidBy)?.name || selectedGroup.receipt.paidBy}
                    </span></>
                  ) : null}
                </p>
              </div>
              <button onClick={() => setSelectedReceiptId(null)} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"><IconX /></button>
            </div>
            <div className="px-6 py-4">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <th className="py-2.5 font-medium">รายการ</th>
                    <th className="py-2.5 font-medium text-right">ราคา</th>
                    <th className="py-2.5 font-medium text-right">จำนวน</th>
                    <th className="py-2.5 font-medium text-right">รวม</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {selectedGroup.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 text-gray-900 dark:text-gray-200 font-medium">{item.itemName}</td>
                      <td className="py-3 text-right text-gray-500 dark:text-gray-400">฿{item.price.toLocaleString()}</td>
                      <td className="py-3 text-right text-gray-500 dark:text-gray-400">{item.quantity}</td>
                      <td className="py-3 text-right font-semibold text-gray-900 dark:text-gray-200">฿{(item.price * item.quantity).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex justify-between">
                <span className="text-sm text-gray-500">{selectedGroup.items.length} รายการ</span>
                <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">รวม ฿{selectedGroup.total.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Transfer form modal — step form */}
      {showTransferForm && (
        <div className="fixed -inset-6 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => { setShowTransferForm(false); setTransferStep(1); }}>
          <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 w-full max-w-md mx-4 overflow-hidden"
            onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">โอนเครดิต</h3>
              <button onClick={() => { setShowTransferForm(false); setTransferStep(1); }} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"><IconX /></button>
            </div>

            {/* Step Indicator */}
            <div className="px-6 pt-5 pb-2">
              <div className="flex items-center justify-between">
                {[
                  { icon: <IconCreditor />, label: "เจ้าหนี้" },
                  { icon: <IconRecipient />, label: "ผู้รับโอน" },
                  { icon: <IconAmount />, label: "จำนวน" },
                  { icon: <IconShield />, label: "ยืนยัน" },
                ].map((item, i) => {
                  const step = i + 1;
                  return (
                    <div key={step} className="flex items-center flex-1 last:flex-none">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 flex-shrink-0 ${
                        transferStep > step
                          ? "bg-gray-900 dark:bg-white dark:text-gray-900 text-white"
                          : transferStep === step
                            ? "bg-gray-900 dark:bg-white dark:text-gray-900 text-white ring-2 ring-offset-2 ring-gray-900 dark:ring-white"
                            : "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500"
                      }`}>
                        {transferStep > step ? <IconCheck /> : item.icon}
                      </div>
                      {step < 4 && (
                        <div className={`flex-1 h-0.5 mx-1 transition-colors duration-300 ${
                          transferStep > step ? "bg-gray-900 dark:bg-white" : "bg-gray-200 dark:bg-gray-700"
                        }`} />
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="flex justify-between mt-2 px-0">
                {["เจ้าหนี้", "ผู้รับโอน", "จำนวน", "ยืนยัน"].map((label, i) => (
                  <span key={i} className={`text-[12px] text-center font-medium transition-colors duration-300 whitespace-nowrap ${
                    transferStep > i + 1 ? "text-gray-900 dark:text-gray-200" : transferStep === i + 1 ? "text-gray-900 dark:text-gray-200" : "text-gray-400 dark:text-gray-500"
                  }`}>{label}</span>
                ))}
              </div>
            </div>

            {/* Step Content */}
            <div className="px-6 py-5 min-h-[200px]">
              {transferStep === 1 && (
                <div className="space-y-3 animate-in fade-in duration-200">
                  <p className="text-sm text-gray-500 dark:text-gray-400">เลือกเจ้าหนี้ที่คุณมีเครดิตคงเหลือ</p>
                  <select className={inputClass} value={transferCreditor} onChange={(e) => { setTransferCreditor(e.target.value); setTransferAmount(0); }}>
                    <option value="">-- เลือกเจ้าหนี้ --</option>
                    {creditCreditors.map((c) => (
                      <option key={c.creditorId} value={c.creditorId}>
                        {c.creditorName} (เครดิต ฿{Math.abs(c.balance).toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {transferStep === 2 && (
                <div className="space-y-3 animate-in fade-in duration-200">
                  <p className="text-sm text-gray-500 dark:text-gray-400">เลือกผู้รับโอนเครดิต</p>
                  <select className={inputClass} value={transferTo} onChange={(e) => setTransferTo(e.target.value)}>
                    <option value="">-- เลือกผู้รับโอน --</option>
                    {allDebtors.filter((d) => d.id !== id).map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {transferStep === 3 && (
                <div className="space-y-3 animate-in fade-in duration-200">
                  <p className="text-sm text-gray-500 dark:text-gray-400">ระบุจำนวนเครดิตที่ต้องการโอน</p>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium text-sm">฿</span>
                    <input className={`${inputClass} pl-8`} type="number" value={transferAmount || ""}
                      onChange={(e) => setTransferAmount(parseFloat(e.target.value) || 0)}
                      placeholder="0.00" min="0"
                      max={Math.abs(creditCreditors.find((c) => c.creditorId === transferCreditor)?.balance || 0)}
                      step="0.01" autoFocus />
                  </div>
                  <p className="text-xs text-gray-400">
                    เครดิตคงเหลือ: ฿{Math.abs(creditCreditors.find((c) => c.creditorId === transferCreditor)?.balance || 0).toLocaleString()}
                  </p>
                </div>
              )}

              {transferStep === 4 && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <p className="text-sm text-gray-500 dark:text-gray-400">ตรวจสอบข้อมูลและยืนยันการโอนเครดิต</p>
                  <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 space-y-3 border border-gray-100 dark:border-gray-700/50">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">เจ้าหนี้ (เครดิตจาก)</span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                        {(() => { const d = debtorIdMap.get(transferCreditor); return d ? <><DebtorAvatar name={d.name} color={d.color} avatar={d.avatar} size="xs" />{d.name}</> : transferCreditor; })()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">โอนไปยัง</span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                        {(() => { const d = debtorIdMap.get(transferTo); return d ? <><DebtorAvatar name={d.name} color={d.color} avatar={d.avatar} size="xs" />{d.name}</> : transferTo; })()}
                      </span>
                    </div>
                    <div className="border-t border-gray-200 dark:border-gray-700 pt-3 flex justify-between items-baseline">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">จำนวน</span>
                      <span className="text-lg font-bold text-gray-900 dark:text-gray-100">฿{transferAmount.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      PIN 6 หลักของ <span className="font-semibold text-gray-700 dark:text-gray-300">{debtor?.name}</span>
                    </p>
                    <PinInput value={transferPin} onChange={setTransferPin} idPrefix="transfer-pin" />
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex gap-3">
              {transferStep > 1 ? (
                <button onClick={() => setTransferStep((s) => s - 1)} className="flex-1 text-sm font-semibold text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 rounded-xl py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  ย้อนกลับ
                </button>
              ) : (
                <button onClick={() => { setShowTransferForm(false); setTransferStep(1); }} className="flex-1 text-sm font-semibold text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 rounded-xl py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                  ยกเลิก
                </button>
              )}
              {transferStep < 4 ? (
                <button
                  onClick={() => setTransferStep((s) => s + 1)}
                  disabled={
                    (transferStep === 1 && !transferCreditor) ||
                    (transferStep === 2 && !transferTo) ||
                    (transferStep === 3 && (!transferAmount || transferAmount <= 0))
                  }
                  className="flex-1 bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.98] disabled:opacity-50">
                  ถัดไป
                </button>
              ) : (
                <button
                  onClick={handleTransfer}
                  disabled={transferSubmitting || transferPin.length < 6}
                  className="flex-1 bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.98] disabled:opacity-50">
                  {transferSubmitting ? "กำลังโอน..." : "ยืนยันโอน"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Creditor verify PIN modal */}
      {verifyTransferId && (
        <div className="fixed -inset-6 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => { setVerifyTransferId(null); setVerifyTransferPinInput(""); }}>
          <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 w-full max-w-sm mx-4"
            onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">ยืนยันการโอนเครดิต</h3>
              <button onClick={() => { setVerifyTransferId(null); setVerifyTransferPinInput(""); }} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"><IconX /></button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                กรุณากรอก PIN 6 หลักของ <span className="font-semibold text-gray-700 dark:text-gray-300">{debtor?.name}</span> เพื่อยืนยันการรับโอนเครดิต
              </p>
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">PIN (6 หลัก)</label>
                <input className={inputClass} type="password" inputMode="numeric" maxLength={6}
                  value={verifyTransferPinInput}
                  onChange={(e) => setVerifyTransferPinInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="••••••"
                  autoFocus />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex gap-3">
              <button
                onClick={() => { setVerifyTransferId(null); setVerifyTransferPinInput(""); }}
                className="flex-1 text-sm font-semibold text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 rounded-xl py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
              >ยกเลิก</button>
              <button
                onClick={() => handleCreditorVerify(verifyTransferId)}
                disabled={verifyTransferSubmitting || verifyTransferPinInput.length < 6}
                className="flex-1 bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.98] disabled:opacity-50"
              >
                {verifyTransferSubmitting ? "กำลังยืนยัน..." : "ยืนยัน"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PIN form modal */}
      {showPinForm && (
        <div className="fixed -inset-6 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setShowPinForm(false)}>
          <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 w-full max-w-md mx-4"
            onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{debtor?.pin ? "เปลี่ยน PIN" : "ตั้ง PIN"}</h3>
              <button onClick={() => setShowPinForm(false)} className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"><IconX /></button>
            </div>
            <div className="px-6 py-4 space-y-4">
              {debtor?.pin && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">PIN ปัจจุบัน</label>
                  <input className={inputClass} type="password" inputMode="numeric" maxLength={6}
                    value={pinCurrent} onChange={(e) => setPinCurrent(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="••••••" />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">PIN ใหม่ (6 หลัก)</label>
                <input className={inputClass} type="password" inputMode="numeric" maxLength={6}
                  value={pinNew} onChange={(e) => setPinNew(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="••••••" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">ยืนยัน PIN ใหม่</label>
                <input className={inputClass} type="password" inputMode="numeric" maxLength={6}
                  value={pinConfirm} onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="••••••" />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex gap-3">
              <button onClick={() => setShowPinForm(false)} className="flex-1 text-sm font-semibold text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 rounded-xl py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">ยกเลิก</button>
              <button onClick={handlePinSubmit} disabled={pinSubmitting || pinNew.length < 6 || pinNew !== pinConfirm || (!!debtor?.pin && !pinCurrent)}
                className="flex-1 bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.98] disabled:opacity-50">
                {pinSubmitting ? "กำลังบันทึก..." : "บันทึก"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={cancelTargetId !== null}
        title={(() => {
          const t = transfers.find((x) => x.id === cancelTargetId);
          return t?.from === id ? "ยกเลิกการโอนเครดิต" : "ปฏิเสธการโอนเครดิต";
        })()}
        message="คุณแน่ใจหรือไม่ว่าต้องการดำเนินการนี้? การดำเนินการนี้ไม่สามารถเรียกคืนได้"
        confirmLabel="ยืนยัน"
        cancelLabel="ยกเลิก"
        destructive
        onConfirm={handleCancelConfirm}
        onCancel={() => setCancelTargetId(null)}
      />

      {profilePreview && (
        <div className="fixed -inset-6 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setProfilePreview(null)}>
          <div className="relative max-w-2xl max-h-[90vh] mx-4" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setProfilePreview(null)} className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg flex items-center justify-center text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 transition-colors z-10"><IconX /></button>
            <Image src={profilePreview} alt="รูปโปรไฟล์" width={600} height={600} unoptimized className="max-h-[85vh] w-auto rounded-2xl shadow-2xl object-contain bg-white dark:bg-gray-900" />
          </div>
        </div>
      )}
    </div>
  );
}