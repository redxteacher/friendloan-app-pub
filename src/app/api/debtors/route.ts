import { NextRequest, NextResponse } from "next/server";
import { getSheetData, appendRow } from "@/lib/google-sheets";
import { Debtor, generateId, rowToDebtor } from "@/lib/types";

export async function GET() {
  try {
    const rows = await getSheetData("debtors");
    // row 0 = header, skip if data exists
    const debtors: Debtor[] = rows
      .filter((_, i) => i > 0) // skip header
      .filter((r) => r.some((c) => c))
      .map(rowToDebtor);
    return NextResponse.json(debtors, {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch debtors" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const id = generateId();
    const { name, avatar, color, promptPay, profile, pin } = body;
    let pinHash = "";
    if (pin && pin.trim()) {
      const encoder = new TextEncoder();
      const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(pin.trim()));
      pinHash = Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    await appendRow("debtors", [id, name || "", profile || avatar || "", color || "#000000", promptPay || "", profile || "", pinHash]);
    const debtor: Debtor = { id, name: name || "", avatar: profile || avatar || "", color: color || "#000000", promptPay: promptPay || "", pin: pinHash };
    return NextResponse.json(debtor, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create debtor" }, { status: 500 });
  }
}