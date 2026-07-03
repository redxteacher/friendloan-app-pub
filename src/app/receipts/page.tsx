"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { Receipt, ReceiptItem, Debtor } from "@/lib/types";
import { ListSkeleton } from "@/components/Skeleton";
import { LoadingModal } from "@/components/LoadingModal";
import { ConfirmModal } from "@/components/ConfirmModal";

import DebtorAvatar from "@/components/ui/DebtorAvatar";

const IconPlus = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

export default function ReceiptsPage() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [receiptItems, setReceiptItems] = useState<ReceiptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [displayCount, setDisplayCount] = useState(20);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const fetchData = useCallback(() => {
    setLoading(true);
    Promise.all([
      fetch("/api/receipts").then((r) => r.json()),
      fetch("/api/debtors").then((r) => r.json()),
      fetch("/api/receipt-items").then((r) => r.json()),
    ]).then(([receiptsData, debtorsData, itemsData]) => {
      if (Array.isArray(receiptsData)) setReceipts(receiptsData);
      if (Array.isArray(debtorsData)) setDebtors(debtorsData);
      if (Array.isArray(itemsData)) setReceiptItems(itemsData as ReceiptItem[]);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const getDebtor = (id: string) => debtors.find((d) => d.id === id);

  const debtorMap = useMemo(() => {
    const map = new Map<string, { id: string; name: string; color: string; avatar?: string }[]>();
    for (const item of receiptItems) {
      if (!item.assignedTo) continue;
      const debtor = debtors.find((d) => d.id === item.assignedTo);
      if (!debtor) continue;
      const list = map.get(item.receiptId) || [];
      if (!list.find((d) => d.id === debtor.id)) list.push({ id: debtor.id, name: debtor.name, color: debtor.color, avatar: debtor.avatar });
      map.set(item.receiptId, list);
    }
    return map;
  }, [receiptItems, debtors]);

  const filteredReceipts = useMemo(() => {
    return receipts.filter((r) => {
      if (dateFrom && r.date < dateFrom) return false;
      if (dateTo && r.date > dateTo) return false;
      return true;
    });
  }, [receipts, dateFrom, dateTo]);

  const visibleReceipts = useMemo(() => filteredReceipts.slice(0, displayCount), [filteredReceipts, displayCount]);

  // Reset when filter changes
  useEffect(() => { setDisplayCount(20); }, [dateFrom, dateTo]);

  // Infinite scroll — IntersectionObserver on sentinel
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    if (displayCount >= filteredReceipts.length) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setDisplayCount((prev) => prev + 20); },
      { threshold: 0.1 }
    );
    obs.observe(sentinel);
    return () => obs.disconnect();
  }, [displayCount, filteredReceipts.length]);

  const handleDeleteConfirm = async () => {
    if (!deleteTargetId) return;
    const id = deleteTargetId;
    setDeleteTargetId(null);
    setDeleting(true);
    try {
      const res = await fetch(`/api/receipts/${id}`, { method: "DELETE" });
      if (res.ok) setReceipts((prev) => prev.filter((r) => r.id !== id));
    } catch { /* silent */ }
    setDeleting(false);
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">บิลค่าใช้จ่าย</h2>
          <p className="text-sm text-gray-500  mt-1">รายการบิลทั้งหมด</p>
        </div>
        <Link href="/receipts/new" className="inline-flex items-center gap-1.5 bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-all shadow-sm hover:shadow"><IconPlus />สร้างบิลใหม่</Link>
      </div>

      <div className="flex items-center gap-2 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm px-4 py-2">
        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">วันที่:</span>
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="border border-gray-300 dark:border-gray-700 rounded-lg px-2 py-1 text-xs bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-900" />
        <span className="text-xs text-gray-400">ถึง</span>
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="border border-gray-300 dark:border-gray-700 rounded-lg px-2 py-1 text-xs bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-1 focus:ring-gray-900" />
        {(dateFrom || dateTo) && (
          <button onClick={() => { setDateFrom(""); setDateTo(""); }} className="text-xs text-red-500 hover:text-red-700 font-medium ml-1">ล้าง</button>
        )}
      </div>

      {loading ? (
        <ListSkeleton items={5} />
      ) : filteredReceipts.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
          <p className="text-gray-400 dark:text-gray-500">ยังไม่มีบิล</p>
          <Link href="/receipts/new" className="text-sm text-gray-900 dark:text-gray-100 underline mt-2 inline-block">สร้างบิลแรก</Link>
        </div>
      ) : (
        <>
        <LoadingModal open={deleting} message="กำลังลบบิล..." />
        <ConfirmModal open={deleteTargetId !== null} title="ลบบิลนี้" message="บิลนี้และรายการทั้งหมดในบิลจะถูกลบออกจากระบบ" confirmLabel="ลบ" cancelLabel="ยกเลิก" destructive onConfirm={handleDeleteConfirm} onCancel={() => setDeleteTargetId(null)} />
        <div className="space-y-3">
          {visibleReceipts.map((r) => {
            const payer = r.paidBy ? getDebtor(r.paidBy) : null;
            const debtorsForReceipt = debtorMap.get(r.id) || [];
            return (
              <div key={r.id} className="p-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md hover:border-gray-300  hover:-translate-y-0.5 transition-all duration-200">
                <Link href={`/receipts/${r.id}`} className="flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">{r.storeName || "ไม่ระบุร้าน"}</p>
                    <div className="flex items-center gap-3 mt-1 text-sm text-gray-500 "><span>{r.date}</span>{r.note && <span className="truncate max-w-[160px]">· {r.note}</span>}</div>
                    {debtorsForReceipt.length > 0 && (
                      <div className="flex items-center gap-1 mt-2">
                        <span className="text-xs text-gray-400 dark:text-gray-500 mr-1">ลูกหนี้:</span>
                        <div className="flex -space-x-1">
                          {debtorsForReceipt.slice(0, 4).map((d) => (<DebtorAvatar key={d.id} name={d.name} color={d.color} avatar={d.avatar} size="xs" />))}
                          {debtorsForReceipt.length > 4 && <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-200 dark:bg-gray-700 text-[9px] font-bold text-gray-600  flex-shrink-0">+{debtorsForReceipt.length - 4}</span>}
                        </div>
                        <span className="text-xs text-gray-400 dark:text-gray-500 ml-1">{debtorsForReceipt.map((d) => d.name).join(", ")}</span>
                      </div>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0 ml-4">
                    <p className="font-bold text-gray-900 dark:text-gray-100">฿{r.total.toLocaleString()}</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 flex items-center justify-end gap-1 mt-0.5">จ่ายโดย:{payer ? <DebtorAvatar name={payer.name} color={payer.color} avatar={payer.avatar} size="sm" /> : <span>{r.paidBy || "-"}</span>}</p>
                  </div>
                </Link>
                <div className="flex justify-end mt-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <button onClick={(e) => { e.preventDefault(); setDeleteTargetId(r.id); }} className="text-xs text-red-500 dark:text-red-400 hover:text-red-700 px-2 py-1 rounded-lg hover:bg-red-50 dark:bg-red-900/20 transition-colors" title="ลบบิล">ลบ</button>
                </div>
              </div>
            );
          })}
        </div>
        {visibleReceipts.length < filteredReceipts.length && (
          <div ref={sentinelRef} className="py-6 text-center text-xs text-gray-400 dark:text-gray-500">
            เลื่อนเพื่อโหลดเพิ่ม ({visibleReceipts.length} / {filteredReceipts.length})
          </div>
        )}
        </>
      )}
    </div>
  );
}