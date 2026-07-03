import { NextRequest, NextResponse } from "next/server";
import { getSheetData, updateRow } from "@/lib/google-sheets";
import { TRANSFER_HEADER, rowToTransfer } from "@/lib/types";

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const debtorId = request.nextUrl.searchParams.get("debtorId") || "";

    const rows = await getSheetData("transfercredit");
    let foundRowIndex = -1;

    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === id) {
        foundRowIndex = i + 1;
        break;
      }
    }

    if (foundRowIndex === -1) {
      return NextResponse.json({ error: "Transfer not found" }, { status: 404 });
    }

    const transfer = rowToTransfer(rows[foundRowIndex - 1]);

    if (transfer.fromVerified && transfer.creditorVerified) {
      return NextResponse.json({ error: "Cannot delete a fully verified transfer" }, { status: 400 });
    }

    // Only from or creditor can delete
    const isFrom = transfer.from === debtorId;
    const isCreditor = transfer.creditor === debtorId;
    if (!isFrom && !isCreditor) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    // From: can only delete if both not verified yet
    if (isFrom && (transfer.fromVerified || transfer.creditorVerified)) {
      return NextResponse.json({ error: "Cannot delete after any side has verified" }, { status: 400 });
    }

    // Creditor: can delete/reject if they haven't verified yet (even if from verified)
    if (isCreditor && transfer.creditorVerified) {
      return NextResponse.json({ error: "You have already verified this transfer" }, { status: 400 });
    }

    // Instead of deleting, mark as rejected to preserve audit trail
    const row = rows[foundRowIndex - 1];
    row[TRANSFER_HEADER.indexOf("status")] = "rejected";
    await updateRow("transfercredit", foundRowIndex, row);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete transfer" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    const { pin, debtorId } = body;

    if (!pin || !debtorId) {
      return NextResponse.json({ error: "PIN and debtorId are required" }, { status: 400 });
    }

    const rows = await getSheetData("transfercredit");
    let foundRowIndex = -1;

    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === id) {
        foundRowIndex = i + 1;
        break;
      }
    }

    if (foundRowIndex === -1) {
      return NextResponse.json({ error: "Transfer not found" }, { status: 404 });
    }

    const transfer = rowToTransfer(rows[foundRowIndex - 1]);

    // Determine which side is verifying
    const isFrom = transfer.from === debtorId;
    const isCreditor = transfer.creditor === debtorId;

    if (!isFrom && !isCreditor) {
      return NextResponse.json({ error: "Only the credit owner (from) or creditor can verify" }, { status: 403 });
    }

    if (isFrom && transfer.fromVerified) {
      return NextResponse.json({ error: "From side already verified" }, { status: 400 });
    }
    if (isCreditor && transfer.creditorVerified) {
      return NextResponse.json({ error: "Creditor side already verified" }, { status: 400 });
    }

    // Verify PIN against debtor's stored hash
    const debtorRows = await getSheetData("debtors");
    const debtorRow = debtorRows.find((r) => r[0] === debtorId);
    if (!debtorRow) {
      return NextResponse.json({ error: "Debtor not found" }, { status: 404 });
    }
    const storedPinHash = debtorRow[6] || "";
    if (!storedPinHash) {
      return NextResponse.json({ error: "Please set your PIN first in the debtors page" }, { status: 400 });
    }

    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(pin));
    const hashHex = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    if (hashHex !== storedPinHash) {
      return NextResponse.json({ error: "Incorrect PIN" }, { status: 401 });
    }

    const row = rows[foundRowIndex - 1];
    if (isFrom) {
      row[TRANSFER_HEADER.indexOf("from_verified")] = "true";
    } else {
      row[TRANSFER_HEADER.indexOf("creditor_verified")] = "true";
    }

    // Ensure status column exists for old rows missing column 9
    while (row.length < 10) row.push("");
    // Check if both sides are now verified
    const fromOk = String(row[TRANSFER_HEADER.indexOf("from_verified")]).toLowerCase() === "true";
    const creditorOk = String(row[TRANSFER_HEADER.indexOf("creditor_verified")]).toLowerCase() === "true";
    const bothVerified = fromOk && creditorOk;
    if (bothVerified) {
      row[TRANSFER_HEADER.indexOf("status")] = "approved";
    } else {
      row[TRANSFER_HEADER.indexOf("status")] = row[TRANSFER_HEADER.indexOf("status")] || "pending";
    }

    await updateRow("transfercredit", foundRowIndex, row);
    const updated = rowToTransfer(row);

    // Auto-create payment + receipt_item when transfer becomes approved
    if (bothVerified) {
      const { appendRow } = await import("@/lib/google-sheets");
      const { generateId } = await import("@/lib/types");
      try {
        // payment: from pays to (to debtor) — tracks transfer credit in balance via existing formula
        await appendRow("payments", [
          generateId(),
          updated.from,
          updated.amount,
          updated.date,
          "",
          "true",
          updated.to,
        ]);
      } catch { /* non-critical — balance still handled via sent/received fallback */ }
    }

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Failed to verify transfer" }, { status: 500 });
  }
}
