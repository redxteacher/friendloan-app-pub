"use client";

import { useEffect, useState, useCallback } from "react";
import { Payment, Debtor } from "@/lib/types";
import { fetchJson } from "@/lib/api";
import { LoadingModal } from "@/components/LoadingModal";
import { ConfirmModal } from "@/components/ConfirmModal";
import { useToast } from "@/components/Toast";
import DebtorAvatar from "@/components/ui/DebtorAvatar";

export default function AdminVerifyPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const { toast } = useToast();

  // Per-payment PIN input
  const [verifyPin, setVerifyPin] = useState<Record<string, string>>({});
  const [pinError, setPinError] = useState<Record<string, string>>({});
  const [showPinInput, setShowPinInput] = useState<Record<string, boolean>>({});

  const fetchData = useCallback(() => {
    setLoading(true);
    Promise.all([
      fetchJson("/api/payments"),
      fetchJson("/api/debtors"),
    ])
      .then(([p, d]) => {
        setPayments((p as Payment[]).filter((x) => !x.verified));
        setDebtors(d as Debtor[]);
      })
      .catch(() => toast("ไม่สามารถโหลดข้อมูลได้", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const getDebtor = (id: string) => debtors.find((d) => d.id === id);

  const handleApprove = async (paymentId: string, debtorId: string) => {
    const pin = (verifyPin[paymentId] || "").trim();
    if (!pin || pin.length < 6) {
      setPinError({ ...pinError, [paymentId]: "กรุณากรอก PIN 6 หลัก" });
      return;
    }

    // Verify PIN against the debtor's stored hash
    const debtor = debtors.find((d) => d.id === debtorId);
    if (!debtor || !debtor.pin) {
      setPinError({ ...pinError, [paymentId]: "ผู้จ่ายยังไม่ได้ตั้ง PIN — กรุณาตั้ง PIN ที่หน้าเพื่อนก่อน" });
      return;
    }

    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(pin));
    const hashHex = Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");

    if (hashHex !== debtor.pin) {
      setPinError({ ...pinError, [paymentId]: "PIN ไม่ถูกต้อง" });
      setVerifyPin({ ...verifyPin, [paymentId]: "" });
      return;
    }

    setSubmitting(true);
    setPinError({ ...pinError, [paymentId]: "" });
    try {
      await fetch(`/api/payments/${paymentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verified: true }),
      });
      toast("ยืนยันการชำระแล้ว", "success");
      setPayments((prev) => prev.filter((p) => p.id !== paymentId));
      const newPin = { ...verifyPin }; delete newPin[paymentId];
      const newShow = { ...showPinInput }; delete newShow[paymentId];
      const newErr = { ...pinError }; delete newErr[paymentId];
      setVerifyPin(newPin); setShowPinInput(newShow); setPinError(newErr);
    } catch {
      toast("เกิดข้อผิดพลาด", "error");
    }
    setSubmitting(false);
  };

  const handleRejectConfirm = async () => {
    const id = deleteTargetId;
    if (!id) return;
    setDeleteTargetId(null);
    setSubmitting(true);
    try {
      await fetch(`/api/payments/${id}`, { method: "DELETE" });
      toast("ปฏิเสธและลบการชำระแล้ว", "success");
      setPayments((prev) => prev.filter((p) => p.id !== id));
    } catch {
      toast("เกิดข้อผิดพลาด", "error");
    }
    setSubmitting(false);
  };

  const unverified = payments.filter((p) => !p.verified);

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Verify การชำระ</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">ยืนยันหรือปฏิเสธการชำระด้วยเงินสด (ต้องใช้ PIN ของผู้จ่าย)</p>
        </div>
        <button
          onClick={fetchData}
          className="text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          โหลดใหม่
        </button>
      </div>

      <LoadingModal open={submitting || loading} message={loading ? "กำลังโหลด..." : "กำลังดำเนินการ..."} />
      <ConfirmModal
        open={deleteTargetId !== null}
        title="ปฏิเสธการชำระ"
        message="การกดปฏิเสธจะลบรายการนี้ออกจากระบบ ไม่สามารถกู้คืนได้"
        confirmLabel="ปฏิเสธและลบ"
        cancelLabel="ยกเลิก"
        destructive
        onConfirm={handleRejectConfirm}
        onCancel={() => setDeleteTargetId(null)}
      />

      {loading ? (
        <div />
      ) : unverified.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-emerald-50 dark:bg-emerald-900/20 mb-4">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <p className="text-gray-900 dark:text-gray-100 font-semibold text-lg">ไม่มีรายการรอตรวจสอบ</p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">ทุกรายการได้รับการยืนยันแล้ว</p>
        </div>
      ) : (
        <div className="space-y-3">
          {unverified.map((p) => {
            const debtor = getDebtor(p.debtorId);
            const creditorDebtor = getDebtor(p.creditor);
            const showPin = showPinInput[p.id] || false;
            return (
              <div
                key={p.id}
                className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-5"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <DebtorAvatar name={debtor?.name || "-"} color={debtor?.color || "#a3a3a3"} avatar={debtor?.avatar} size="sm" />
                      <span className="text-xs text-gray-400">→</span>
                      <DebtorAvatar name={creditorDebtor?.name || "-"} color={creditorDebtor?.color || "#a3a3a3"} avatar={creditorDebtor?.avatar} size="sm" />
                      <span className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
                        {debtor?.name || "-"} → {creditorDebtor?.name || "-"}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 dark:text-gray-500 ml-1">{p.date}</p>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-lg font-bold text-gray-900 dark:text-gray-100">฿{p.amount.toLocaleString()}</span>
                  </div>
                </div>

                {/* PIN input for verification */}
                {showPin && (
                  <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2">
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      PIN ของ {debtor?.name || "ผู้จ่าย"} (6 หลัก)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={verifyPin[p.id] || ""}
                        onChange={(e) => {
                          setVerifyPin({ ...verifyPin, [p.id]: e.target.value.replace(/\D/g, "").slice(0, 6) });
                          setPinError({ ...pinError, [p.id]: "" });
                        }}
                        placeholder="••••••"
                        className="w-full border border-gray-300 dark:border-gray-700 rounded-xl px-4 py-2 text-center text-lg tracking-[0.3em] font-mono focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-gray-100 focus:border-transparent bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-all"
                        autoFocus
                      />
                      <button
                        onClick={() => handleApprove(p.id, p.debtorId)}
                        disabled={submitting}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all shadow-sm hover:shadow disabled:opacity-50 flex-shrink-0 flex items-center gap-1"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                        ยืนยัน
                      </button>
                    </div>
                    {pinError[p.id] && (
                      <p className="text-red-500 dark:text-red-400 text-xs font-medium">{pinError[p.id]}</p>
                    )}
                    {debtor && !debtor.pin && (
                      <p className="text-amber-600 dark:text-amber-400 text-xs">⚠ {debtor.name} ยังไม่ได้ตั้ง PIN — ต้องไปตั้ง PIN ที่หน้าแก้ไขเพื่อนก่อน</p>
                    )}
                  </div>
                )}

                <div className="flex gap-2 mt-4 pt-3 border-t border-gray-100 dark:border-gray-800">
                  {!showPin ? (
                    <button
                      onClick={() => setShowPinInput({ ...showPinInput, [p.id]: true })}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-all shadow-sm hover:shadow flex items-center justify-center gap-1.5"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                      ยืนยัน
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        const newShow = { ...showPinInput }; delete newShow[p.id];
                        const newPin = { ...verifyPin }; delete newPin[p.id];
                        const newErr = { ...pinError }; delete newErr[p.id];
                        setShowPinInput(newShow); setVerifyPin(newPin); setPinError(newErr);
                      }}
                      className="flex-1 text-sm font-semibold text-gray-500 border border-gray-300 dark:border-gray-700 rounded-xl py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      ยกเลิก
                    </button>
                  )}
                  <button
                    onClick={() => setDeleteTargetId(p.id)}
                    disabled={submitting}
                    className="flex-1 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 text-sm font-semibold px-4 py-2.5 rounded-xl border border-red-200 dark:border-red-800 transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                    ปฏิเสธ
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}