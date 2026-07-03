import Image from "next/image";

interface DebtorAvatarProps {
  name: string;
  color: string;
  avatar?: string; // Blob URL — optional
  size?: "xs" | "sm" | "md" | "lg";
}

const SIZE_MAP = {
  xs: "w-5 h-5 text-[9px]",
  sm: "w-7 h-7 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-lg",
};

export default function DebtorAvatar({ name, color, avatar, size = "md" }: DebtorAvatarProps) {
  const initial = (name || "?").charAt(0).toUpperCase();
  const szClass = SIZE_MAP[size];

  if (avatar) {
    return (
      <Image
        src={avatar}
        alt={name}
        width={40}
        height={40}
        unoptimized
        className={`${szClass} rounded-full object-cover flex-shrink-0 border-2 border-white dark:border-gray-900 shadow-sm`}
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center ${szClass} rounded-full text-white font-bold flex-shrink-0`}
      style={{ backgroundColor: color || "#a3a3a3" }}
    >
      {initial}
    </span>
  );
}