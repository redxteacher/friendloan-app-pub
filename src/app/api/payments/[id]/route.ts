import { NextRequest, NextResponse } from "next/server";
import { getSheetData, updateRow, deleteRow } from "@/lib/google-sheets";
import { PAYMENT_HEADER, rowToPayment } from "@/lib/types";
import { deleteImage } from "@/lib/vercel-blob";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const rows = await getSheetData("payments");
    let foundRowIndex = -1;

    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === id) {
        foundRowIndex = i + 1; // Sheets are 1-indexed, row 1 = header
        break;
      }
    }

    if (foundRowIndex === -1) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    const payment = rowToPayment(rows[foundRowIndex - 1]);

    // Clean up the associated blob image if it exists
    if (payment.slipImage) {
      await deleteImage(payment.slipImage).catch(() => {
        // Blob may have already been deleted — non-fatal
        console.warn("Failed to delete blob:", payment.slipImage);
      });
    }

    await deleteRow("payments", foundRowIndex);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete payment" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    const { verified } = body;

    if (typeof verified !== "boolean") {
      return NextResponse.json({ error: "verified must be a boolean" }, { status: 400 });
    }

    const rows = await getSheetData("payments");
    let foundRowIndex = -1;

    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === id) {
        foundRowIndex = i + 1; // Sheets are 1-indexed, row 1 = header
        break;
      }
    }

    if (foundRowIndex === -1) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    const verifiedIdx = PAYMENT_HEADER.indexOf("verified");
    const row = rows[foundRowIndex - 1]; // Convert back to 0-indexed
    row[verifiedIdx] = verified ? "true" : "false";

    await updateRow("payments", foundRowIndex, row);

    const payment = rowToPayment(row);
    return NextResponse.json(payment);
  } catch {
    return NextResponse.json({ error: "Failed to update payment" }, { status: 500 });
  }
}
