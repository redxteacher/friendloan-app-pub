"use client";

import { Suspense, useEffect, useState, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { useDropzone } from "react-dropzone";
import promptpayQr from "promptpay-qr";
import QRCode from "qrcode";
import { Debtor } from "@/lib/types";
import { LoadingModal } from "@/components/LoadingModal";
import { useToast } from "@/components/Toast";

type PaymentMethod = "cash" | "promptpay";

type Step = "select" | "method" | "promptpay-confirm" | "cash" | "slip" | "done";

const STEP_ORDER: Step[] = ["select", "method", "promptpay-confirm", "slip", "done"];
const STEP_LABEL: Record<Step, string> = {
  select: "",
  method: "วิธีชำระ",
  "promptpay-confirm": "QR พร้อมเพย์",
  cash: "เงินสด",
  slip: "อัปโหลดสลิป",
  done: "สำเร็จ",
};

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm ${className}`}>{children}</div>;
}

function StepIndicator({ current }: { current: Step }) {
  const idx = STEP_ORDER.indexOf(current);
  if (idx < 1) return null;

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-4 mb-6">
      <div className="flex items-center justify-between max-w-md mx-auto">
        {STEP_ORDER.slice(1, -1).map((s, i) => {
          const si = i + 1;
          const done = si < idx;
          const active = si === idx;
          const upcoming = si > idx;

          return (
            <div key={s} className="flex items-center flex-1 last:flex-none">
              <div className="flex flex-col items-center gap-1">
                <div
                  className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold transition-all duration-300 ${
                    done
                      ? "bg-emerald-500 text-white shadow-sm shadow-emerald-200"
                      : active
                      ? "bg-gray-900 dark:bg-white text-white dark:text-gray-900 ring-2 ring-gray-200 dark:ring-gray-700 shadow-md"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500"
                  }`}
                >
                  {done ? (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  ) : (
                    si
                  )}
                </div>
                <span className={`text-[11px] font-medium whitespace-nowrap ${
                  active ? "text-gray-900 dark:text-gray-100" : done ? "text-emerald-600 dark:text-emerald-400" : "text-gray-400 dark:text-gray-500"
                }`}>
                  {STEP_LABEL[s]}
                </span>
              </div>
              {i < 2 && (
                <div className="flex-1 h-px mx-2 mt-[-12px] rounded-full transition-colors duration-300" style={{ background: done ? "#10b981" : "#e5e7eb" }}>
                  {upcoming && <div className="h-full w-0 bg-emerald-500" />}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PromptPayQrImage({ promptPayId, amount }: { promptPayId: string; amount: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const QR_SIZE = 260;

  useEffect(() => {
    if (!canvasRef.current || !amount || !promptPayId) return;
    const payload = promptpayQr(promptPayId, { amount });
    QRCode.toCanvas(canvasRef.current, payload, { width: QR_SIZE, margin: 1, color: { dark: "#0a0a0a", light: "#ffffff" } }, (err) => {
      if (err) console.error("QR render error:", err);
    });
  }, [promptPayId, amount]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-center gap-2">
        <Image
          src="/Thai_QR_Logo.svg.webp"
          alt="Thai QR"
          width={48}
          height={48}
          className="w-10 h-10 object-contain"
          unoptimized
        />
        <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">พร้อมเพย์</span>
      </div>
      <canvas ref={canvasRef} className="block rounded-xl mx-auto" />
    </div>
  );
}

function PaymentForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [debtorId, setDebtorId] = useState(searchParams.get("debtorId") || "");
  const [creditor, setCreditor] = useState(searchParams.get("creditor") || "");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  
  const [step, setStep] = useState<Step>("select");
  const initialAmount = parseFloat(searchParams.get("amount") || "0") || 0;
  const [amount, setAmount] = useState<number>(initialAmount);
  const [qrAmount, setQrAmount] = useState<number>(initialAmount);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Uncontrolled input — update QR only after user stops typing 1.5s
  const handleAmountChange = () => {
    const raw = inputRef.current?.value || "";
    const val = parseFloat(raw) || 0;
    setAmount(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setQrAmount(val), 1500);
  };
  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current); }, []);

  const [slipImage, setSlipImage] = useState<string | null>(null);
  const [slipAmount, setSlipAmount] = useState<number | null>(null);
  const [slipVerified, setSlipVerified] = useState(false);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrError, setOcrError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();
  const ocrSeq = useRef(0);

  useEffect(() => {
    fetch("/api/debtors")
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setDebtors(data); })
      .catch(console.error);
  }, []);

  const startFlow = () => {
    if (!debtorId || !creditor) { toast("กรุณาเลือกผู้จ่ายและผู้รับเงิน", "error"); return; }
    if (debtorId === creditor) { toast("ผู้จ่ายและผู้รับเงินต้องเป็นคนละคน", "error"); return; }
    setStep("method");
  };

  const selectMethod = (m: PaymentMethod) => {
    setStep(m === "cash" ? "cash" : "promptpay-confirm");
  };

  const runSlipOCR = useCallback(async (imageSrc: string) => {
    const seq = ++ocrSeq.current;
    setOcrRunning(true);
    setOcrError("");
    setSlipVerified(false);
    setSlipAmount(null);
    try {
      const res = await fetch("/api/verify-slip", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: imageSrc, creditorId: creditor }) });
      const data = await res.json();
      if (ocrSeq.current !== seq) return;
      if (data.success && data.amount) {
        setSlipAmount(data.amount);
        if (data.promptPayMatch === false) {
          setSlipVerified(false);
          setOcrError("สลิปนี้ไม่ได้โอนเข้าบัญชี PromptPay ของผู้รับเงินที่เลือก — กรุณาตรวจสอบ");
        } else {
          setSlipVerified(true);
          setStep("done");
        }
      } else {
        setOcrError("ไม่สามารถอ่านสลิปได้ — กรุณาลองใหม่ด้วยรูปที่ชัดขึ้น");
      }
    } catch {
      if (ocrSeq.current !== seq) return;
      setOcrError("เกิดข้อผิดพลาดในการตรวจสอบสลิป — กรุณาลองใหม่");
    }
    if (ocrSeq.current === seq) setOcrRunning(false);
  }, [creditor]);

  const onDrop = useCallback((files: File[]) => {
    const file = files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result as string;
      setSlipImage(src);
      setSlipAmount(null);
      setSlipVerified(false);
      setOcrError("");
      runSlipOCR(src);
    };
    reader.readAsDataURL(file);
  }, [runSlipOCR]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, accept: { "image/*": [".png", ".jpg", ".jpeg"] }, maxFiles: 1 });

  const retrySlip = () => { setSlipImage(null); setSlipAmount(null); setSlipVerified(false); setOcrError(""); setStep("slip"); };

  const handleSubmitCash = async () => {
    if (!amount || amount <= 0) { toast("กรุณากรอกจำนวนเงิน", "error"); return; }
    setSubmitting(true);
    try {
      await fetch("/api/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ debtorId, amount, date, slipImage: "", verified: false, creditor }) });
      router.push("/payments");
    } catch { toast("เกิดข้อผิดพลาด กรุณาลองใหม่", "error"); }
    setSubmitting(false);
  };

  const handleSubmitSlip = async () => {
    if (!slipVerified || !slipAmount) return;
    setSubmitting(true);
    try {
      let slipUrl = "";
      if (slipImage) {
        const uploadRes = await fetch("/api/upload-slip", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: slipImage, fileName: `slip-${Date.now()}.jpg` }) });
        const uploadData = await uploadRes.json();
        slipUrl = uploadData.url || "";
      }
      await fetch("/api/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ debtorId, amount: slipAmount, date, slipImage: slipUrl, verified: true, creditor }) });
      router.push("/payments");
    } catch { toast("เกิดข้อผิดพลาด กรุณาลองใหม่", "error"); }
    setSubmitting(false);
  };

  const creditorPromptPay = debtors.find((d) => d.id === creditor)?.promptPay || "";
  const debtorName = debtors.find((d) => d.id === debtorId)?.name || "";
  const creditorName = debtors.find((d) => d.id === creditor)?.name || "";

  const inputClass = "w-full border border-gray-300 dark:border-gray-700 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-gray-100 focus:border-transparent text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-all";

  return (
    <div className="max-w-xl mx-auto space-y-6 pb-10">
      {/* HEADER */}
      <div className="text-center pt-4">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 mb-3">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-600 dark:text-gray-300"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-2">บันทึกการชำระหนี้</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">บันทึกการโอนเงินระหว่างเพื่อน</p>
      </div>

      {/* STEP INDICATOR */}
      {step !== "select" && <StepIndicator current={step} />}

      {/* STEP 1: SELECT */}
      {step === "select" && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6 space-y-5">
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/50 rounded-xl px-4 py-3 border border-gray-100 dark:border-gray-800">
              <span>👥</span>
              <span>เลือกผู้จ่ายและผู้รับเงินก่อนดำเนินการ</span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">ผู้จ่าย (ลูกหนี้)</label>
                <select className={inputClass} value={debtorId} onChange={(e) => setDebtorId(e.target.value)} required>
                  <option value="">-- เลือกผู้จ่าย --</option>
                  {debtors.map((d) => (<option key={d.id} value={d.id}>{d.name}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">ผู้รับเงิน (เจ้าหนี้)</label>
                <select className={inputClass} value={creditor} onChange={(e) => setCreditor(e.target.value)} required>
                  <option value="">-- เลือกผู้รับเงิน --</option>
                  {debtors.filter((d) => d.id !== debtorId).map((d) => (<option key={d.id} value={d.id}>{d.name}</option>))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">วันที่</label>
                <input className={inputClass} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
              </div>
            </div>
          </div>

          <button type="button" onClick={startFlow} className="w-full bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-white text-sm font-semibold px-5 py-3 rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.98]">
            ถัดไป
          </button>

        </div>
      )}

      {/* STEP 2.5: CASH */}
      {step === "cash" && (
        <Card className="p-6 space-y-5">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 mb-2">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">ชำระด้วยเงินสด</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{debtorName} จ่ายให้ {creditorName}</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">จำนวนเงิน</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium text-sm">฿</span>
              <input
                className="w-full border border-gray-300 dark:border-gray-700 rounded-xl pl-8 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-gray-100 focus:border-transparent text-lg font-bold bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-all"
                type="number"
                value={amount || ""}
                onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
                min="0"
                step="0.01"
                required
                autoFocus
              />
            </div>
          </div>

          <LoadingModal open={submitting} message="กำลังบันทึก..." />

          <div className="flex gap-3 pt-1">
            <button onClick={handleSubmitCash} disabled={submitting} className="flex-1 bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-white text-sm font-semibold px-5 py-3 rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.98] disabled:opacity-50">
              {submitting ? "กำลังบันทึก..." : "บันทึก (เงินสด)"}
            </button>
            <button type="button" onClick={() => setStep("method")} className="px-5 py-3 text-sm font-semibold text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
              ย้อนกลับ
            </button>
          </div>
        </Card>
      )}

      {/* STEP 2: METHOD */}
      {step === "method" && (
        <Card className="p-6 space-y-4">
          <div className="text-center mb-2">
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">เลือกวิธีชำระ</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{debtorName} จ่ายให้ {creditorName}</p>
          </div>

          <button onClick={() => selectMethod("promptpay")} className="w-full flex items-center gap-4 p-5 rounded-2xl border-2 border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-blue-900/10 transition-all text-left group">
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:scale-105 transition-transform">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="4" /><line x1="18" y1="12" x2="22" y2="12" /><line x1="6" y1="12" x2="10" y2="12" /></svg>
            </div>
            <div>
              <p className="font-bold text-gray-900 dark:text-gray-100">พร้อมเพย์ QR</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">สแกนจ่ายผ่าน Mobile Banking พร้อมยืนยันด้วยสลิป</p>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-300 dark:text-gray-600 ml-auto"><polyline points="9 18 15 12 9 6" /></svg>
          </button>

          <button onClick={() => selectMethod("cash")} className="w-full flex items-center gap-4 p-5 rounded-2xl border-2 border-gray-200 dark:border-gray-700 hover:border-emerald-400 dark:hover:border-emerald-500 hover:bg-emerald-50/30 dark:hover:bg-emerald-900/10 transition-all text-left group">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-transform">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>
            </div>
            <div>
              <p className="font-bold text-gray-900 dark:text-gray-100">เงินสด</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">บันทึกการจ่ายเงินสด ยืนยันเองภายหลัง</p>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-300 dark:text-gray-600 ml-auto"><polyline points="9 18 15 12 9 6" /></svg>
          </button>

          <button type="button" onClick={() => router.back()} className="w-full mt-2 text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 py-2 transition-colors">ยกเลิก</button>
        </Card>
      )}

      {/* STEP 3: PROMPTPAY CONFIRM */}
      {step === "promptpay-confirm" && (
        <Card className="p-6 space-y-5">
          <div className="text-center">
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">สแกน QR พร้อมเพย์</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{debtorName} จ่ายให้ {creditorName}</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">จำนวนเงิน</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium text-sm">฿</span>
              <input
                ref={inputRef}
                className="w-full border border-gray-300 dark:border-gray-700 rounded-xl pl-8 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-gray-900 dark:focus:ring-gray-100 focus:border-transparent text-lg font-bold bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-all"
                type="number"
                defaultValue={initialAmount || ""}
                onChange={handleAmountChange}
                placeholder="0.00"
                min="0"
                step="0.01"
              />
            </div>
          </div>

          {creditorPromptPay && qrAmount > 0 && (
            <div className="text-center space-y-4">
              <div className="inline-flex items-center justify-center p-4 bg-gradient-to-b from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-inner">
                <PromptPayQrImage promptPayId={creditorPromptPay} amount={qrAmount} />
              </div>
              <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                สแกนด้วย Mobile Banking ทุกธนาคาร
              </div>
            </div>
          )}

          {!creditorPromptPay && (
            <div className="flex items-center gap-2 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
              ผู้รับเงินยังไม่มี PromptPay — กรุณาเพิ่มในหน้าเพื่อน
            </div>
          )}

          {amount > 0 && creditorPromptPay && (
            <button onClick={() => setStep("slip")} className="w-full bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-white text-sm font-semibold px-5 py-3 rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.98]">
              สแกนแล้ว — อัปโหลดสลิป
            </button>
          )}
        </Card>
      )}

      {/* STEP 4: SLIP UPLOAD */}
      {step === "slip" && (
        <Card className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">อัปโหลดสลิปโอนเงิน</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">ระบบจะอ่านจำนวนเงินและตรวจสอบ PromptPay โดยอัตโนมัติ</p>
            </div>
          </div>

          <div {...getRootProps()} className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
            isDragActive ? "border-gray-900 dark:border-gray-100 bg-gray-50 dark:bg-gray-800/50 scale-[1.01]" : "border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-600"
          }`}>
            <input {...getInputProps()} />
            {slipImage ? (
              <Image src={slipImage} alt="Slip" width={400} height={300} unoptimized className="max-h-52 mx-auto rounded-xl object-contain shadow-sm" />
            ) : (
              <div className="space-y-2">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gray-100 dark:bg-gray-800 mb-1">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400"><rect x="3" y="3" width="18" height="18" rx="2" ry="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline points="21 15 16 10 5 21" /></svg>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400">ลากรูปสลิปมาวาง หรือคลิกเลือก</p>
                <p className="text-xs text-gray-400 dark:text-gray-500">รองรับ PNG, JPG</p>
              </div>
            )}
          </div>

          {ocrRunning && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
              <span className="w-5 h-5 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
              <span className="text-sm text-gray-600 dark:text-gray-300 font-medium">กำลังตรวจสอบสลิป...</span>
            </div>
          )}

          {slipVerified && slipAmount && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
              <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-600 dark:text-emerald-400"><polyline points="20 6 9 17 4 12" /></svg>
              </div>
              <div>
                <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">ตรวจสอบสลิปสำเร็จ</p>
                <p className="text-xs text-emerald-600 dark:text-emerald-400">จำนวนเงิน ฿{slipAmount.toLocaleString()}</p>
              </div>
            </div>
          )}

          {ocrError && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-500 mt-0.5 flex-shrink-0"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
              <div>
                <p className="text-sm font-medium text-red-700 dark:text-red-300">{ocrError}</p>
                {!slipVerified && (
                  <button onClick={retrySlip} className="mt-2 text-sm font-semibold text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 underline underline-offset-2">
                    ลองอัปโหลดสลิปใหม่
                  </button>
                )}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* STEP 5: DONE */}
      {step === "done" && slipVerified && (
        <Card className="p-8 space-y-6 text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900/30 shadow-sm shadow-emerald-200">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-600"><polyline points="20 6 9 17 4 12" /></svg>
          </div>

          <div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">ตรวจสอบสลิปสำเร็จ</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {debtorName} จ่ายให้ {creditorName}
            </p>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-3">฿{slipAmount?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500 bg-gray-50 dark:bg-gray-800/50 rounded-full px-4 py-1.5">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
            ยืนยันอัตโนมัติเมื่อบันทึก
          </div>

          <LoadingModal open={submitting} message="กำลังบันทึก..." />

          <div className="flex gap-3 pt-2">
            <button onClick={handleSubmitSlip} disabled={submitting} className="flex-1 bg-gray-900 hover:bg-gray-800 dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-white text-sm font-semibold px-5 py-3 rounded-xl transition-all shadow-sm hover:shadow-md active:scale-[0.98] disabled:opacity-50">
              {submitting ? "กำลังบันทึก..." : "บันทึกการชำระ"}
            </button>
            <button onClick={retrySlip} className="px-5 py-3 text-sm font-semibold text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
              อัปโหลดใหม่
            </button>
          </div>
        </Card>
      )}

    </div>
  );
}

export default function NewPaymentPage() {
  return (
    <Suspense>
      <PaymentForm />
    </Suspense>
  );
}