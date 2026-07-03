import { NextRequest, NextResponse } from "next/server";
import { getSheetData, updateRow, deleteRow } from "@/lib/google-sheets";
import { rowToReceipt } from "@/lib/types";
import { deleteImage } from "@/lib/vercel-blob";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const rows = await getSheetData("receipts");
    const rowIndex = rows.findIndex((r) => r[0] === params.id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Receipt not found" }, { status: 404 });
    }
    const receipt = rowToReceipt(rows[rowIndex]);
    return NextResponse.json(receipt);
  } catch {
    return NextResponse.json({ error: "Failed to fetch receipt" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { date, storeName, total, paidBy, receiptImage, note } = body;
    const rows = await getSheetData("receipts");
    const rowIndex = rows.findIndex((r) => r[0] === params.id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Receipt not found" }, { status: 404 });
    }
    await updateRow("receipts", rowIndex + 1, [
      params.id,
      date || "",
      storeName || "",
      total || 0,
      paidBy || "",
      receiptImage || "",
      note || "",
    ]);
    return NextResponse.json({ id: params.id, date, storeName, total, paidBy, receiptImage, note });
  } catch {
    return NextResponse.json({ error: "Failed to update receipt" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // 1. Find receipt row
    const rows = await getSheetData("receipts");
    const rowIndex = rows.findIndex((r) => r[0] === id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Receipt not found" }, { status: 404 });
    }

    const receipt = rowToReceipt(rows[rowIndex]);

    // 2. Clean up receipt image blob if it exists
    if (receipt.receiptImage) {
      await deleteImage(receipt.receiptImage).catch(() => {
        console.warn("Failed to delete receipt image blob:", receipt.receiptImage);
      });
    }

    // 3. Delete all receipt_items that belong to this receipt
    const itemRows = await getSheetData("receipt_items");
    // Collect row indexes to delete (reverse order to avoid index shifting)
    const itemIndexesToDelete: number[] = [];
    for (let i = 1; i < itemRows.length; i++) {
      if (itemRows[i][1] === id) {
        itemIndexesToDelete.push(i);
      }
    }
    // Delete from bottom to top so indexes stay valid
    for (const idx of itemIndexesToDelete.reverse()) {
      await deleteRow("receipt_items", idx + 1);
    }

    // 4. Delete the receipt row itself
    await deleteRow("receipts", rowIndex + 1);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete receipt" }, { status: 500 });
  }
}