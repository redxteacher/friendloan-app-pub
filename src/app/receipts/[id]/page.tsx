"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Receipt, ReceiptItem, Debtor, Payment } from "@/lib/types";
import { TableSkeleton } from "@/components/Skeleton";
import { useToast } from "@/components/Toast";
import { fetchJson } from "@/lib/api";

function formatDate(iso: string) {
  if (!iso) return "-";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${Number(y) + 543}`;
}

const IconStore = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" /><line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 01-8 0" />
  </svg>
);
const IconCalendar = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);
const IconUser = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" /><circle cx="12" cy="7" r="4" />
  </svg>
);
const IconNote = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="12" y1="18" x2="12" y2="12" /><line x1="9" y1="15" x2="15" y2="15" />
  </svg>
);
const IconCheck = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
const IconDollar = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
  </svg>
);
const IconArrowLeft = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
  </svg>
);

import DebtorAvatar from "@/components/ui/DebtorAvatar";

export default function ReceiptDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const { toast } = useToast();

  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [items, setItems] = useState<(ReceiptItem & { debtorName?: string; debtorColor?: string; debtorAvatar?: string })[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit modal state
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ itemName: "", price: 0, quantity: 1 });
  const [saving, setSaving] = useState(false);

  const fetchData = () => {
    Promise.all([
      fetchJson(`/api/receipts/${id}`),
      fetchJson(`/api/receipt-items?receiptId=${id}`),
      fetchJson("/api/debtors"),
      fetchJson("/api/payments"),
    ])
      .then(([receiptData, itemsArr, debtorsArr, paymentsArr]) => {
        setReceipt(receiptData as Receipt | null);
        const allDebtors: Debtor[] = Array.isArray(debtorsArr) ? debtorsArr : [];
        setDebtors(allDebtors);
        if (Array.isArray(itemsArr)) {
          setItems((itemsArr as ReceiptItem[]).map((item) => ({
            ...item,
            debtorName: allDebtors.find((d) => d.id === item.assignedTo)?.name,
            debtorColor: allDebtors.find((d) => d.id === item.assignedTo)?.color,
            debtorAvatar: allDebtors.find((d) => d.id === item.assignedTo)?.avatar,
          })));
        }
        if (Array.isArray(paymentsArr)) setPayments(paymentsArr as Payment[]);
      })
      .catch(() => toast("ไม่สามารถโหลดข้อมูลบิลได้", "error"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Edit handlers
  const handleSaveEdit = async () => {
    if (!editingItem) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/receipt-items/${editingItem}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      if (res.ok) { setEditingItem(null); fetchData(); }
    } catch { /* silent */ }
    setSaving(false);
  };

  const handleDeleteItem = async () => {
    if (!editingItem) return;
    if (!confirm("ลบรายการนี้?")) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/receipt-items/${editingItem}`, { method: "DELETE" });
      if (res.ok) { setEditingItem(null); fetchData(); }
    } catch { /* silent */ }
    setSaving(false);
  };

  const byDebtor = useMemo(() => {
    const map = new Map<string, { name: string; color: string; avatar?: string; total: number }>();
    for (const item of items) {
      if (!item.assignedTo) continue;
      if (item.debtorName === receipt?.paidBy) continue;
      const prev = map.get(item.assignedTo) || { name: item.debtorName || "?", color: item.debtorColor || "#a3a3a3", avatar: item.debtorAvatar, total: 0 };
      prev.total += item.price * item.quantity;
      map.set(item.assignedTo, prev);
    }
    return map;
  }, [items, receipt]);

  // Payment summary data — aggregate ALL payments between debtor and the receipt payer
  const paymentStatusMap = useMemo(() => {
    const map = new Map<string, boolean>();
    if (!receipt) return map;
    const paidByDebtorId = debtors.find((d) => d.name === receipt.paidBy)?.id || "";
    if (!paidByDebtorId) return map;
    for (const [debtorId, info] of byDebtor) {
      const totalPaid = payments
        .filter((p) => p.debtorId === debtorId && p.creditor === paidByDebtorId)
        .reduce((s, p) => s + p.amount, 0);
      if (totalPaid > 0) {
        map.set(debtorId, totalPaid >= info.total);
      }
    }
    return map;
  }, [payments, receipt, debtors, byDebtor]);

  // ---- Loading ----
  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 px-0.5">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="animate-pulse bg-[#e5e5e5] dark:bg-gray-700 rounded h-6 w-48" />
            <div className="animate-pulse bg-[#e5e5e5] dark:bg-gray-700 rounded h-4 w-32" />
          </div>
          <div className="animate-pulse bg-[#e5e5e5] dark:bg-gray-700 rounded h-7 w-20" />
        </div>
        <TableSkeleton rows={4} cols={5} />
      </div>
    );
  }

  if (!receipt) {
    return (
      <div className="max-w-3xl mx-auto py-24 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gray-100 dark:bg-gray-800 mb-4"><IconStore /></div>
        <p className="text-gray-400 dark:text-gray-500 text-lg">ไม่พบบิลนี้</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">

      {/* HEADER */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="hidden sm:flex items-center justify-center w-11 h-11 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-800 text-gray-500 flex-shrink-0 mt-0.5"><IconStore /></div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 truncate">{receipt.storeName || "ไม่ระบุร้าน"}</h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-sm text-gray-500 dark:text-gray-400">
                <span className="inline-flex items-center gap-1.5"><IconCalendar />{formatDate(receipt.date)}</span>
                <span className="inline-flex items-center gap-1.5"><IconUser />{receipt.paidBy || "-"}</span>
              </div>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <p className="text-xs text-gray-400 dark:text-gray-500 font-medium uppercase tracking-wider">ยอดรวม</p>
            <p className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100 mt-0.5">฿{receipt.total.toLocaleString()}</p>
          </div>
        </div>
        {receipt.note && (
          <div className="mt-4 flex items-start gap-2 bg-gray-50 dark:bg-gray-800/50 rounded-xl px-4 py-3 text-sm text-gray-600 dark:text-gray-400 border border-gray-100 dark:border-gray-800">
            <span className="text-gray-400 dark:text-gray-500 mt-0.5 flex-shrink-0"><IconNote /></span>
            <span>{receipt.note}</span>
          </div>
        )}
      </div>

      {/* ITEMS TABLE */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="px-5 pt-5 pb-3">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">รายการสินค้า/บริการ</h2>
        </div>
        {items.length > 0 ? (
          <div className="overflow-y-auto overscroll-contain" style={{ maxHeight: items.length > 6 ? 480 : undefined }}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60 text-left text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  <th className="py-3 px-5 font-medium">รายการ</th>
                  <th className="py-3 px-5 font-medium text-right">ราคา</th>
                  <th className="py-3 px-5 font-medium text-right">จำนวน</th>
                  <th className="py-3 px-5 font-medium text-right">รวม</th>
                  <th className="py-3 px-5 font-medium">เพื่อน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {items.map((item) => (
                  <tr key={item.id} onClick={() => { setEditingItem(item.id); setEditForm({ itemName: item.itemName, price: item.price, quantity: item.quantity }); }} className="cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                    <td className="py-3 px-5 text-gray-900 dark:text-gray-100 font-medium">{item.itemName}</td>
                    <td className="py-3 px-5 text-right text-gray-500 dark:text-gray-400">฿{item.price.toFixed(2)}</td>
                    <td className="py-3 px-5 text-right text-gray-500 dark:text-gray-400">{item.quantity}</td>
                    <td className="py-3 px-5 text-right font-semibold text-gray-900 dark:text-gray-100">฿{(item.price * item.quantity).toFixed(2)}</td>
                    <td className="py-3 px-5">{item.debtorName ? <DebtorAvatar name={item.debtorName} color={item.debtorColor || "#a3a3a3"} avatar={item.debtorAvatar} size="sm" /> : <span className="text-gray-300">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-5 pb-5"><div className="rounded-xl bg-gray-50 dark:bg-gray-800/50 py-8 text-center text-sm text-gray-400 dark:text-gray-500">ไม่มีรายการสินค้า</div></div>
        )}
      </div>

      {/* PAYMENT SUMMARY */}
      {byDebtor.size > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">สรุปยอดต่อเพื่อน</h2>
          <div className="space-y-3">
            {Array.from(byDebtor.entries()).map(([debtorId, info]) => {
              const status = paymentStatusMap.get(debtorId);
              return (
                <div key={debtorId} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                  <div className="flex items-center gap-3 min-w-0">
                    <DebtorAvatar name={info.name} color={info.color} avatar={info.avatar} size="sm" />
                    <span className="font-medium text-gray-900 dark:text-gray-100 truncate">{info.name}</span>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="font-bold text-gray-900 dark:text-gray-100 tabular-nums">฿{info.total.toLocaleString()}</span>
                    {status ? (
                      <span className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 text-sm font-semibold px-3.5 py-1.5 rounded-lg ring-1 ring-inset ring-emerald-500/20"><IconCheck />ชำระแล้ว</span>
                    ) : (
                      <Link href={`/payments/new?debtorId=${debtorId}&creditor=${debtors.find((d) => d.name === receipt.paidBy)?.id || ""}&receiptId=${receipt.id}&amount=${info.total}`} className="inline-flex items-center gap-1.5 bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold px-4 py-1.5 rounded-lg transition-all shadow-sm hover:shadow"><IconDollar />ชำระเงิน</Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingItem && (
        <div className="fixed -inset-6 z-50 flex items-center justify-center bg-black/40" onClick={() => setEditingItem(null)}>
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl p-6 w-full max-w-sm mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">แก้ไขรายการ</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">ชื่อรายการ</label>
                <input value={editForm.itemName} onChange={(e) => setEditForm({ ...editForm, itemName: e.target.value })} className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-400 outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">ราคา (฿)</label>
                  <input type="number" value={editForm.price || ""} onChange={(e) => setEditForm({ ...editForm, price: parseFloat(e.target.value) || 0 })} className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">จำนวน</label>
                  <input type="number" value={editForm.quantity || ""} onChange={(e) => setEditForm({ ...editForm, quantity: parseInt(e.target.value) || 1 })} className="w-full border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-400 outline-none" />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between mt-5">
              <button onClick={handleDeleteItem} disabled={saving} className="text-sm text-red-500 hover:text-red-700 font-medium disabled:opacity-50">ลบ</button>
              <div className="flex gap-2">
                <button onClick={() => setEditingItem(null)} className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">ยกเลิก</button>
                <button onClick={handleSaveEdit} disabled={saving} className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50">{saving ? "กำลังบันทึก..." : "บันทึก"}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BACK BUTTON */}
      <div className="flex items-center justify-between pt-1 pb-4">
        <button onClick={() => router.back()} className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors">
          <IconArrowLeft />กลับ
        </button>
      </div>
    </div>
  );
}