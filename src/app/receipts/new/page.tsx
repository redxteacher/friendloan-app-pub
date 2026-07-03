"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useDropzone } from "react-dropzone";
import { createWorker } from "tesseract.js";
import { Debtor, generateId } from "@/lib/types";
import { Combobox } from "@/components/Combobox";
import { parseReceiptOCR, preprocessImage } from "@/lib/ocr-parser";
import { useToast } from "@/components/Toast";
import { LoadingModal } from "@/components/LoadingModal";
import { fetchJson } from "@/lib/api";

export default function NewReceiptPage() {
  const router = useRouter();
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [storeName, setStoreName] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [paidBy, setPaidBy] = useState("");
  const [note, setNote] = useState("");
  const [receiptImage, setReceiptImage] = useState<string | null>(null);

  // Items
  interface ItemDraft {
    key: string;
    itemName: string;
    price: number;
    quantity: number;
    assignedTo: string;
  }
  const [items, setItems] = useState<ItemDraft[]>([
    { key: "1", itemName: "", price: 0, quantity: 1, assignedTo: "" },
  ]);

  const { toast } = useToast();
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrText, setOcrText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchJson("/api/debtors")
      .then((data) => {
        if (Array.isArray(data)) setDebtors(data);
      })
      .catch(() => toast("ไม่สามารถโหลดรายชื่อเพื่อนได้", "error"));
  }, [toast]);

  // Dropzone
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setReceiptImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  }, []);
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".png", ".jpg", ".jpeg", ".webp"] },
    maxFiles: 1,
  });

  // OCR
  const runOCR = async () => {
    if (!receiptImage) return;
    setOcrLoading(true);
    setOcrText("");
    try {
      const processed = await preprocessImage(receiptImage);
      const worker = await createWorker("tha+eng");
      const { data } = await worker.recognize(processed);
      await worker.terminate();

      setOcrText(data.text);

      const parsed = parseReceiptOCR(data.text);

      if (parsed.storeName) setStoreName(parsed.storeName);
      if (parsed.date) setDate(parsed.date);

      if (parsed.items.length > 0) {
        setItems(
          parsed.items.map((item: { itemName: string; price: number; quantity: number }) => ({
            key: generateId(),
            itemName: item.itemName,
            price: item.price,
            quantity: item.quantity,
            assignedTo: "",
          }))
        );
      } else if (parsed.total > 0) {
        setItems([
          {
            key: generateId(),
            itemName: parsed.storeName || "รายการ",
            price: parsed.total,
            quantity: 1,
            assignedTo: "",
          },
        ]);
      }
    } catch {
      setOcrText("OCR ไม่สำเร็จ กรุณากรอกข้อมูลด้วยตนเอง");
    }
    setOcrLoading(false);
  };

  const addItem = () => {
    setItems([...items, { key: generateId(), itemName: "", price: 0, quantity: 1, assignedTo: "" }]);
  };
  const removeItem = (key: string) => {
    if (items.length <= 1) return;
    setItems(items.filter((i) => i.key !== key));
  };
  const updateItem = (key: string, field: keyof ItemDraft, value: string | number) => {
    setItems(items.map((i) => (i.key === key ? { ...i, [field]: value } : i)));
  };

  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paidBy) {
      toast("กรุณาเลือกผู้จ่าย", "error");
      return;
    }
    setSubmitting(true);
    try {
      // Upload receipt image to Google Drive
      let receiptImageUrl = "";
      if (receiptImage) {
        const uploadRes = await fetch("/api/upload-slip", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: receiptImage,
            fileName: `receipt-${Date.now()}.jpg`,
          }),
        });
        const uploadData = await uploadRes.json();
        receiptImageUrl = uploadData.url || "";
      }

      const receiptRes = await fetch("/api/receipts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, storeName, total, paidBy, receiptImage: receiptImageUrl, note }),
      });
      const receipt = await receiptRes.json();
      const receiptId = receipt.id;

      for (const i of items) {
        if (!i.itemName.trim()) continue;
        await fetch("/api/receipt-items", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            receiptId,
            itemName: i.itemName,
            price: i.price,
            quantity: i.quantity,
            assignedTo: i.assignedTo,
          }),
        });
      }

      router.push(`/receipts/${receiptId}`);
    } catch (err) {
      console.error("Submit failed:", err);
    }
    setSubmitting(false);
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">สร้างบิลใหม่</h2>
        <p className="text-sm text-gray-500  mt-1">กรอกรายละเอียดบิลค่าใช้จ่าย</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Image Upload */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">อัปโหลดรูปบิล (ถ้ามี)</h3>
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
              isDragActive ? "border-gray-900 bg-gray-50 dark:bg-gray-800/50" : "border-gray-300 "
            }`}
          >
            <input {...getInputProps()} />
            {receiptImage ? (
              <Image src={receiptImage} alt="Receipt" width={400} height={300} unoptimized className="max-h-48 mx-auto rounded-lg object-contain" />
            ) : (
              <div>
                <p className="text-gray-500 ">ลากรูปบิลมาวางที่นี่ หรือคลิกเพื่อเลือกไฟล์</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">รองรับ PNG, JPG, WEBP</p>
              </div>
            )}
          </div>
          {receiptImage && (
            <div className="flex gap-2 mt-3">
              <button type="button" onClick={() => setReceiptImage(null)} className="inline-flex items-center gap-1.5 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300  text-sm font-semibold px-3 py-1.5 rounded-lg hover:bg-gray-50 dark:bg-gray-800/50 transition-all">
                ลบรูป
              </button>
              <button
                type="button"
                onClick={runOCR}
                disabled={ocrLoading}
                className="inline-flex items-center gap-1.5 bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold px-3 py-1.5 rounded-lg transition-all shadow-sm hover:shadow disabled:opacity-50"
              >
                {ocrLoading ? "กำลังอ่าน..." : "อ่านบิลด้วย OCR"}
              </button>
            </div>
          )}
          {ocrText && (
            <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg text-xs text-gray-500  whitespace-pre-wrap max-h-32 overflow-auto border border-gray-100 dark:border-gray-800">
              {ocrText}
            </div>
          )}
        </div>

        {/* Receipt Info */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6 space-y-4">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">ข้อมูลบิล</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-600  mb-1">ชื่อร้าน</label>
              <input className="w-full border border-gray-300  rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent placeholder:text-gray-400 dark:text-gray-500 text-sm" value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="ชื่อร้าน" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600  mb-1">วันที่</label>
              <input className="w-full border border-gray-300  rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent text-sm" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600  mb-1">ผู้จ่าย</label>
              <Combobox
                value={paidBy}
                onChange={setPaidBy}
                options={debtors.map((d) => ({ label: d.name, value: d.id }))}
                placeholder="พิมพ์ชื่อผู้จ่าย..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600  mb-1">หมายเหตุ</label>
              <input className="w-full border border-gray-300  rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent placeholder:text-gray-400 dark:text-gray-500 text-sm" value={note} onChange={(e) => setNote(e.target.value)} placeholder="หมายเหตุ (ถ้ามี)" />
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">รายการสินค้า/บริการ</h3>
            <button type="button" onClick={addItem} className="inline-flex items-center gap-1.5 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300  text-sm font-semibold px-3 py-1.5 rounded-lg hover:bg-gray-50 dark:bg-gray-800/50 transition-all">
              + เพิ่มรายการ
            </button>
          </div>
          <div className="space-y-3">
            {items.map((item, idx) => (
              <div key={item.key} className="flex flex-wrap items-end gap-3 p-3 bg-gray-50 dark:bg-gray-800/50/70 dark:bg-gray-800/50 rounded-xl border border-gray-100 dark:border-gray-800">
                <div className="flex-1 min-w-[120px]">
                  <label className="text-xs text-gray-400 dark:text-gray-500 font-medium">รายการ</label>
                  <input
                    className="w-full border border-gray-300  rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent placeholder:text-gray-400 dark:text-gray-500 text-sm"
                    value={item.itemName}
                    onChange={(e) => updateItem(item.key, "itemName", e.target.value)}
                    placeholder={`รายการที่ ${idx + 1}`}
                  />
                </div>
                <div className="w-24">
                  <label className="text-xs text-gray-400 dark:text-gray-500 font-medium">ราคา</label>
                  <input
                    className="w-full border border-gray-300  rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent placeholder:text-gray-400 dark:text-gray-500 text-sm"
                    type="number"
                    value={item.price || ""}
                    onChange={(e) => updateItem(item.key, "price", parseFloat(e.target.value) || 0)}
                    placeholder="0"
                    min="0"
                    step="0.01"
                  />
                </div>
                <div className="w-20">
                  <label className="text-xs text-gray-400 dark:text-gray-500 font-medium">จำนวน</label>
                  <input
                    className="w-full border border-gray-300  rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent placeholder:text-gray-400 dark:text-gray-500 text-sm"
                    type="number"
                    value={item.quantity}
                    onChange={(e) => updateItem(item.key, "quantity", parseInt(e.target.value) || 1)}
                    min="1"
                  />
                </div>
                <div className="w-32">
                  <label className="text-xs text-gray-400 dark:text-gray-500 font-medium">เพื่อน</label>
                  <select
                    className="w-full border border-gray-300  rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent text-sm bg-white dark:bg-gray-900"
                    value={item.assignedTo}
                    onChange={(e) => updateItem(item.key, "assignedTo", e.target.value)}
                  >
                    <option value="">-- เลือกเพื่อน --</option>
                    {debtors.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.key)}
                  className="text-red-500 dark:text-red-400 text-xs font-semibold hover:text-red-700 pb-2 px-2"
                >
                  ลบ
                </button>
              </div>
            ))}
          </div>
          <div className="mt-4 text-right">
            <p className="text-lg font-bold text-gray-900 dark:text-gray-100">รวม: ฿{total.toLocaleString()}</p>
          </div>
        </div>

        <LoadingModal open={submitting} message="กำลังบันทึก..." />

        <div className="flex gap-3">
          <button type="submit" disabled={submitting} className="inline-flex items-center gap-1.5 bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-all shadow-sm hover:shadow disabled:opacity-50">
            {submitting ? "กำลังบันทึก..." : "บันทึกบิล"}
          </button>
          <button type="button" onClick={() => router.back()} className="inline-flex items-center gap-1.5 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300  text-sm font-semibold px-5 py-2.5 rounded-lg hover:bg-gray-50 dark:bg-gray-800/50 transition-all">
            ยกเลิก
          </button>
        </div>
      </form>
    </div>
  );
}