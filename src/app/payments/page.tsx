"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { Payment, Debtor } from "@/lib/types";
import { ListSkeleton } from "@/components/Skeleton";
import { fetchJson } from "@/lib/api";

const IconClock = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

const IconCheck = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IconPlus = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

import DebtorAvatar from "@/components/ui/DebtorAvatar";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalImage, setModalImage] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [displayCount, setDisplayCount] = useState(20);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const fetchData = useCallback(() => {
    Promise.all([
      fetchJson("/api/payments"),
      fetchJson("/api/debtors"),
    ]).then(([paymentsArr, debtorsArr]) => {
      if (Array.isArray(paymentsArr)) setPayments(paymentsArr);
      if (Array.isArray(debtorsArr)) setDebtors(debtorsArr);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const getDebtor = (id: string) => debtors.find((d) => d.id === id);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      if (dateFrom && p.date < dateFrom) return false;
      if (dateTo && p.date > dateTo) return false;
      return true;
    });
  }, [payments, dateFrom, dateTo]);

  const visiblePayments = useMemo(() => filteredPayments.slice(0, displayCount), [filteredPayments, displayCount]);

  useEffect(() => { setDisplayCount(20); }, [dateFrom, dateTo]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    if (displayCount >= filteredPayments.length) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setDisplayCount((prev) => prev + 20); },
      { threshold: 0.1 }
    );
    obs.observe(sentinel);
    return () => obs.disconnect();
  }, [displayCount, filteredPayments.length]);

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">ชำระหนี้</h2>
          <p className="text-sm text-gray-500 mt-1">รายการชำระหนี้ทั้งหมด</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/verify" className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 text-xs font-medium px-3 py-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
            Verify
          </Link>
          <Link href="/payments/new" className="inline-flex items-center gap-1.5 bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-all shadow-sm hover:shadow"><IconPlus />บันทึกการชำระ</Link>
        </div>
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
      ) : filteredPayments.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
          <p className="text-gray-400 dark:text-gray-500">ยังไม่มีรายการชำระ</p>
          <Link href="/payments/new" className="text-sm text-gray-900 dark:text-gray-100 underline mt-2 inline-block">บันทึกการชำระครั้งแรก</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {visiblePayments.map((p) => {
            const debtor = getDebtor(p.debtorId);
            const creditorDebtor = getDebtor(p.creditor);
            return (
              <div key={p.id} onClick={() => p.slipImage && setModalImage(p.slipImage)} className={`flex items-center justify-between p-4 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md hover:border-gray-300 hover:-translate-y-0.5 transition-all duration-200 ${p.slipImage ? "cursor-pointer" : ""}`}>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <DebtorAvatar name={debtor?.name || "-"} color={debtor?.color || "#a3a3a3"} avatar={debtor?.avatar} />
                    <span className="text-xs text-gray-400">→</span>
                    <DebtorAvatar name={creditorDebtor?.name || "-"} color={creditorDebtor?.color || "#a3a3a3"} avatar={creditorDebtor?.avatar} />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-gray-100">{debtor?.name || "-"} → {creditorDebtor?.name || "-"}</p>
                    <p className="text-sm text-gray-500">{p.date}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                  <div className="text-right"><p className="font-bold text-gray-900 dark:text-gray-100">฿{p.amount.toLocaleString()}</p></div>
                  {p.verified ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ring-1 ring-inset bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 ring-emerald-500/20"><IconCheck /> ยืนยันแล้ว</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ring-1 ring-inset bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 ring-amber-500/20"><IconClock /> รอตรวจสอบ</span>
                  )}
                </div>
              </div>
            );
          })}
          {visiblePayments.length < filteredPayments.length && (
            <div ref={sentinelRef} className="py-6 text-center text-xs text-gray-400 dark:text-gray-500">
              เลื่อนเพื่อโหลดเพิ่ม ({visiblePayments.length} / {filteredPayments.length})
            </div>
          )}
        </div>
      )}

      {modalImage && (
        <div className="fixed -inset-6 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setModalImage(null)}>
          <div className="relative max-w-2xl max-h-[90vh] mx-4" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setModalImage(null)} className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-lg flex items-center justify-center text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 transition-colors z-10">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
            </button>
            <Image src={modalImage} alt="Slip" width={800} height={600} unoptimized className="max-h-[85vh] w-auto rounded-2xl shadow-2xl object-contain bg-white dark:bg-gray-900" />
          </div>
        </div>
      )}
    </div>
  );
}