import { NextRequest, NextResponse } from "next/server";
import { getSheetData, updateRow, deleteRow } from "@/lib/google-sheets";

// Helper: find row index (1-based, row 1 = header) by item id in sheet
async function findItemRowIndex(itemId: string): Promise<number | null> {
  const rows = await getSheetData("receipt_items");
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === itemId) return i + 1; // +1 because Sheets API is 1-indexed
  }
  return null;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    const rowIndex = await findItemRowIndex(id);
    if (!rowIndex) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    const body = await request.json();
    const rows = await getSheetData("receipt_items");
    // Find current row data to fill in missing fields
    const currentRow = rows.find((r) => r[0] === id);
    if (!currentRow) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    const updated = [
      currentRow[0],                              // id (unchanged)
      body.receiptId ?? currentRow[1] ?? "",
      body.itemName ?? currentRow[2] ?? "",
      body.price ?? currentRow[3] ?? 0,
      body.quantity ?? currentRow[4] ?? 1,
      body.assignedTo ?? currentRow[5] ?? "",
    ];

    await updateRow("receipt_items", rowIndex, updated);

    const item = {
      id,
      receiptId: updated[1],
      itemName: updated[2],
      price: parseFloat(String(updated[3])) || 0,
      quantity: parseInt(String(updated[4])) || 1,
      assignedTo: String(updated[5]),
    };
    return NextResponse.json(item);
  } catch {
    return NextResponse.json({ error: "Failed to update item" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const id = params.id;
    const rowIndex = await findItemRowIndex(id);
    if (!rowIndex) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    await deleteRow("receipt_items", rowIndex);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete item" }, { status: 500 });
  }
}