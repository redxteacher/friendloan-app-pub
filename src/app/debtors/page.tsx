"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Debtor } from "@/lib/types";
import { GridSkeleton } from "@/components/Skeleton";
import { useToast } from "@/components/Toast";
import { ConfirmModal } from "@/components/ConfirmModal";
import { LoadingModal } from "@/components/LoadingModal";
import { fetchJson } from "@/lib/api";

import Image from "next/image";
import DebtorAvatar from "@/components/ui/DebtorAvatar";
const IconPlus = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const PRESET_COLORS = [
  "#0a0a0a", "#404040", "#737373", "#a3a3a3",
  "#dc2626", "#2563eb", "#16a34a", "#ca8a04",
];

export default function DebtorsPage() {
  const [debtors, setDebtors] = useState<Debtor[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#0a0a0a");
  const [promptPay, setPromptPay] = useState("");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<string | null>(null); // base64 data URI
  const [oldAvatarUrl, setOldAvatarUrl] = useState<string>("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchDebtors = useCallback(() => {
    return fetchJson("/api/debtors")
      .then((data) => {
        if (Array.isArray(data)) setDebtors(data);
      })
      .catch(() => toast("ไม่สามารถโหลดรายชื่อเพื่อนได้", "error"));
  }, [toast]);

  useEffect(() => {
    fetchDebtors().finally(() => setLoading(false));
  }, [fetchDebtors]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      let avatar = oldAvatarUrl || "";
      // Upload new avatar to Vercel Blob in profile/ folder
      if (avatarFile) {
        const uploadRes = await fetch("/api/upload-profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: avatarFile }),
        });
        const uploadData = await uploadRes.json();
        if (uploadData.url) {
          // Delete old avatar from blob if it exists
          if (oldAvatarUrl) {
            try { await fetch("/api/upload-profile", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: oldAvatarUrl }) }); } catch { /* non-critical */ }
          }
          avatar = uploadData.url;
        }
      }
      const body = { name, color, promptPay, avatar, profile: avatar };

      if (editId) {
        await fetch(`/api/debtors/${editId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } else {
        await fetch("/api/debtors", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }

      toast(editId ? "บันทึกการแก้ไขแล้ว" : "เพิ่มเพื่อนแล้ว", "success");
      setName("");
      setColor("#0a0a0a");
      setPromptPay("");
      setAvatarPreview(null);
      setAvatarFile(null);
      setOldAvatarUrl("");
      setShowForm(false);
      setEditId(null);
      fetchDebtors();
    } catch {
      toast("เกิดข้อผิดพลาด กรุณาลองใหม่", "error");
    }
    setSaving(false);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTargetId) return;
    const id = deleteTargetId;
    setDeleteTargetId(null);
    setDeleting(true);
    try {
      await fetch(`/api/debtors/${id}`, { method: "DELETE" });
      toast("ลบเพื่อนแล้ว", "success");
      fetchDebtors();
    } catch {
      toast("เกิดข้อผิดพลาด กรุณาลองใหม่", "error");
    }
    setDeleting(false);
  };

  const handleEdit = (d: Debtor) => {
    setName(d.name);
    setColor(d.color);
    setPromptPay(d.promptPay || "");
    setAvatarPreview(d.avatar || null);
    setAvatarFile(null);
    setOldAvatarUrl(d.avatar || "");
    setEditId(d.id);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    setDeleteTargetId(id);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">เพื่อน</h2>
          <p className="text-sm text-gray-500  mt-1">จัดการรายชื่อเพื่อน (ลูกหนี้/เจ้าหนี้)</p>
        </div>
        <button
          className="inline-flex items-center gap-1.5 bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-all shadow-sm hover:shadow"
          onClick={() => {
            setEditId(null);
            setName("");
            setColor("#0a0a0a");
            setPromptPay("");
            setAvatarPreview(null);
            setAvatarFile(null);
            setOldAvatarUrl("");
            setShowForm(!showForm);
          }}
        >
          {showForm ? "ปิด" : <><IconPlus /> เพิ่มเพื่อน</>}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6 space-y-4">
          <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">{editId ? "แก้ไขเพื่อน" : "เพิ่มเพื่อนใหม่"}</h3>
          <div className="flex items-center gap-4">
            <div className="relative">
              {avatarPreview ? (
                <Image src={avatarPreview} alt="Avatar preview" width={56} height={56} unoptimized className="w-14 h-14 rounded-full object-cover border-2 border-gray-200 dark:border-gray-700" />
              ) : (
                <DebtorAvatar name={name || "?"} color={color} size="lg" />
              )}
              <input
                type="file"
                accept="image/*"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer rounded-full"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    const src = reader.result as string;
                    setAvatarPreview(src);
                    setAvatarFile(src);
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-600  mb-1">ชื่อ</label>
              <input
                className="w-full border border-gray-300  rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent placeholder:text-gray-400 dark:text-gray-500 text-sm"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ชื่อเพื่อน"
                autoFocus
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600  mb-1">
              เลขพร้อมเพย์ <span className="text-gray-300 font-normal">(เบอร์โทร / เลขบัตร ปชช)</span>
            </label>
            <input
              className="w-full border border-gray-300  rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent placeholder:text-gray-400 dark:text-gray-500 text-sm"
              type="text"
              inputMode="numeric"
              maxLength={13}
              value={promptPay}
              onChange={(e) => setPromptPay(e.target.value.replace(/\D/g, "").slice(0, 13))}
              placeholder="0XXXXXXXXX หรือ 1XXXXXXXXXXXX"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600  mb-1">สี</label>
            <div className="flex gap-1.5 items-center">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`w-7 h-7 rounded-full border-2 transition-all ${
                    color === c ? "border-gray-900" : "border-transparent"
                  }`}
                  style={{ backgroundColor: c }}
                  onClick={() => setColor(c)}
                />
              ))}
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-7 h-7 rounded-full cursor-pointer p-0 border-0 bg-transparent"
                title="เลือกสีเอง"
              />
            </div>
          </div>
          <button type="submit" className="inline-flex items-center gap-1.5 bg-gray-900 hover:bg-gray-800 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-all shadow-sm hover:shadow">
            {editId ? "บันทึก" : "เพิ่ม"}
          </button>
        </form>
      )}

      <LoadingModal open={saving} message="กำลังบันทึก..." />
      <LoadingModal open={deleting} message="กำลังลบ..." />
      <ConfirmModal
        open={deleteTargetId !== null}
        title="ลบเพื่อนคนนี้"
        message="การลบเพื่อนจะไม่ลบประวัติการชำระหรือบิลที่เกี่ยวข้อง"
        confirmLabel="ลบ"
        cancelLabel="ยกเลิก"
        destructive
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTargetId(null)}
      />

      {loading ? (
        <GridSkeleton cards={6} />
      ) : debtors.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-12 text-center">
          <p className="text-gray-400 dark:text-gray-500">ยังไม่มีเพื่อน</p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">คลิก &ldquo;เพิ่มเพื่อน&rdquo; เพื่อเริ่มต้น</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {debtors.map((d) => (
<Link key={d.id} href={`/debtors/${d.id}`} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-4 hover:border-gray-300 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
              <div className="flex items-center gap-3">
                <DebtorAvatar name={d.name} color={d.color} avatar={d.avatar} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">{d.name}</p>
                </div>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    handleEdit(d);
                  }}
                  className="text-xs text-gray-500  hover:text-gray-900 dark:text-gray-100 px-2 py-1 rounded-lg hover:bg-gray-100 dark:bg-gray-800 transition-colors"
                >
                  แก้ไข
                </button>
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    handleDelete(d.id);
                  }}
                  className="text-xs text-red-500 dark:text-red-400 hover:text-red-700 px-2 py-1 rounded-lg hover:bg-red-50 dark:bg-red-900/20 transition-colors"
                >
                  ลบ
                </button>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}