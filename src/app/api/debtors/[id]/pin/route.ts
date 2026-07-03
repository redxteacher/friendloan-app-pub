import { NextRequest, NextResponse } from "next/server";
import { getSheetData, updateRow } from "@/lib/google-sheets";

async function sha256(text: string): Promise<string> {
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(text));
  return Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { newPin } = body;

    if (!newPin || !/^\d{6}$/.test(newPin)) {
      return NextResponse.json({ error: "PIN must be exactly 6 digits" }, { status: 400 });
    }

    // Block obvious weak PINs
    const weakPins = ["000000", "111111", "222222", "333333", "444444", "555555", "666666", "777777", "888888", "999999", "123456", "654321"];
    if (weakPins.includes(newPin)) {
      return NextResponse.json({ error: "PIN ง่ายเกินไป — กรุณาเลือก PIN ที่เดายากกว่านี้" }, { status: 400 });
    }

    const rows = await getSheetData("debtors");
    const rowIndex = rows.findIndex((r) => r[0] === params.id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Debtor not found" }, { status: 404 });
    }

    const hasPin = !!(rows[rowIndex][6] || "").trim();
    const currentPin = body.currentPin as string | undefined;

    // If debtor already has a PIN, verify current PIN before changing
    if (hasPin) {
      if (!currentPin || !/^\d{6}$/.test(currentPin)) {
        return NextResponse.json({ error: "ต้องใส่ PIN ปัจจุบันเพื่อเปลี่ยน PIN" }, { status: 400 });
      }
      const currentHash = await sha256(currentPin);
      if (currentHash !== rows[rowIndex][6]) {
        return NextResponse.json({ error: "PIN ปัจจุบันไม่ถูกต้อง" }, { status: 401 });
      }
    }

    const newHash = await sha256(newPin);
    const updated = [...rows[rowIndex]];
    updated[6] = newHash;

    await updateRow("debtors", rowIndex + 1, updated);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to update PIN" }, { status: 500 });
  }
}