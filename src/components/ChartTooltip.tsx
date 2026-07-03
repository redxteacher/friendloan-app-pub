"use client";

export function chartTooltipProps(isDark: boolean) {
  return {
    cursor: { fill: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" },
    contentStyle: {
      background: isDark ? "#1a1a1a" : "#ffffff",
      border: `1px solid ${isDark ? "#444" : "#e5e5e5"}`,
      borderRadius: 8,
      fontSize: 13,
      color: isDark ? "#e5e5e5" : "#0a0a0a",
      boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
    },
    labelStyle: { fontWeight: 600 as const, color: isDark ? "#ccc" : "#333" },
  };
}