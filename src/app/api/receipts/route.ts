import { NextRequest, NextResponse } from "next/server";
import { getSheetData, appendRow } from "@/lib/google-sheets";
import { Receipt, generateId, rowToReceipt } from "@/lib/types";

export async function GET() {
  try {
    const rows = await getSheetData("receipts");
    const receipts: Receipt[] = rows
      .filter((_, i) => i > 0)
      .filter((r) => r.some((c) => c))
      .map(rowToReceipt)
      .sort((a, b) => b.date.localeCompare(a.date));
    return NextResponse.json(receipts);
  } catch {
    return NextResponse.json({ error: "Failed to fetch receipts" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const id = generateId();
    const { date, storeName, total, paidBy, note } = body;
    await appendRow("receipts", [
      id,
      date || new Date().toISOString().split("T")[0],
      storeName || "",
      total || 0,
      paidBy || "",
      "",
      note || "",
    ]);
    const receipt: Receipt = {
      id,
      date: date || new Date().toISOString().split("T")[0],
      storeName: storeName || "",
      total: total || 0,
      paidBy: paidBy || "",
      receiptImage: "",
      note: note || "",
    };
    return NextResponse.json(receipt, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create receipt" }, { status: 500 });
  }
}