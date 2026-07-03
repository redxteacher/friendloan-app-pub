import { NextRequest, NextResponse } from "next/server";
import { getSheetData, appendRow } from "@/lib/google-sheets";
import { ReceiptItem, generateId, rowToReceiptItem } from "@/lib/types";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const receiptId = searchParams.get("receiptId");
    const rows = await getSheetData("receipt_items");
    let items: ReceiptItem[] = rows
      .filter((_, i) => i > 0)
      .filter((r) => r.some((c) => c))
      .map(rowToReceiptItem);
    if (receiptId) {
      items = items.filter((item) => item.receiptId === receiptId);
    }
    return NextResponse.json(items);
  } catch {
    return NextResponse.json({ error: "Failed to fetch items" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const id = generateId();
    const { receiptId, itemName, price, quantity, assignedTo } = body;
    await appendRow("receipt_items", [
      id,
      receiptId || "",
      itemName || "",
      price || 0,
      quantity || 1,
      assignedTo || "",
    ]);
    const item: ReceiptItem = {
      id,
      receiptId: receiptId || "",
      itemName: itemName || "",
      price: price || 0,
      quantity: quantity || 1,
      assignedTo: assignedTo || "",
    };
    return NextResponse.json(item, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create item" }, { status: 500 });
  }
}