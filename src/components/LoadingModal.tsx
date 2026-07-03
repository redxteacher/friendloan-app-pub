"use client";

interface LoadingModalProps {
  open: boolean;
  message?: string;
}

export function LoadingModal({ open, message = "กำลังโหลด..." }: LoadingModalProps) {
  if (!open) return null;

  return (
    <div className="fixed -inset-6 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm cursor-not-allowed">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-8 flex flex-col items-center gap-4 min-w-[200px]">
        <div className="animate-spin h-10 w-10 border-2 border-[#0a0a0a] border-t-transparent rounded-full" />
        <p className="text-sm text-[#525252] font-medium">{message}</p>
      </div>
    </div>
  );
}