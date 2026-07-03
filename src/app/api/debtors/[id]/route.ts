import { NextRequest, NextResponse } from "next/server";
import { getSheetData, updateRow, deleteRow } from "@/lib/google-sheets";
import { rowToDebtor } from "@/lib/types";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const [_debtors, _receipts, _items, _payments, _transfers] = await Promise.all([
      getSheetData("debtors"),
      getSheetData("receipts"),
      getSheetData("receipt_items"),
      getSheetData("payments"),
      getSheetData("transfercredit").catch(() => [] as string[][]),
    ]);
    const detail = request.nextUrl.searchParams.get("detail") === "true";

    const debtorRowIndex = _debtors.findIndex((r) => r[0] === params.id);
    if (debtorRowIndex === -1) {
      return NextResponse.json({ error: "Debtor not found" }, { status: 404 });
    }
    const debtor = rowToDebtor(_debtors[debtorRowIndex]);

    if (!detail) {
      return NextResponse.json(debtor);
    }

    // Full detail response — everything the detail page needs
    const debtors = _debtors.filter((_, i) => i > 0).filter((r) => r[0]).map((r) => ({
      id: r[0], name: r[1] || "", avatar: rowToDebtor(r).avatar, color: r[3] || "",
    }));

    const receipts = _receipts.filter((_, i) => i > 0).filter((r) => r[0]).map((r) => ({
      id: r[0], date: r[1] || "", storeName: r[2] || "", total: parseFloat(r[3]) || 0,
      paidBy: r[4] || "", receiptImage: r[5] || "", note: r[6] || "",
    }));

    const items = _items.filter((_, i) => i > 0).filter((r) => r[0]).filter((r) => r[5] === params.id).map((r) => ({
      id: r[0], receiptId: r[1] || "", itemName: r[2] || "", price: parseFloat(r[3]) || 0,
      quantity: parseInt(r[4]) || 1, assignedTo: r[5] || "",
    }));

    const payments = _payments.filter((_, i) => i > 0).filter((r) => r[0]).filter((r) => r[1] === params.id).map((r) => ({
      id: r[0], debtorId: r[1] || "", amount: parseFloat(r[2]) || 0, date: r[3] || "",
      slipImage: r[4] || "", verified: r[5] === "true" || r[5] === "TRUE", creditor: r[6] || "",
    }));

    const transfers = _transfers.filter((_, i) => i > 0).filter((r) => r[0]).filter((r) => r[1] === params.id || r[3] === params.id || r[4] === params.id).map((r) => ({
      id: r[0], from: r[1] || "", amount: parseFloat(r[2]) || 0, to: r[3] || "",
      creditor: r[4] || "", date: r[5] || "", note: r[6] || "",
      fromVerified: r[7] === "true" || r[7] === "TRUE",
      creditorVerified: r[8] === "true" || r[8] === "TRUE",
      status: r[9] || "pending",
    }));

    return NextResponse.json({ debtor, debtors, receipts, items, payments, transfers });
  } catch {
    return NextResponse.json({ error: "Failed to fetch debtor detail" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { name, avatar, color, promptPay, profile, pin } = body;
    const rows = await getSheetData("debtors");
    const rowIndex = rows.findIndex((r) => r[0] === params.id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Debtor not found" }, { status: 404 });
    }
    const existingPinHash = rows[rowIndex][6] || "";
    let pinHash = existingPinHash; // keep existing if not provided
    if (pin !== undefined) {
      if (pin && pin.trim()) {
        const encoder = new TextEncoder();
        const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(pin.trim()));
        pinHash = Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");
      } else {
        pinHash = ""; // clear PIN
      }
    }
    const updated = [params.id, name || "", profile || avatar || "", color || "", promptPay || "", profile || "", pinHash];
    // rowIndex is 0-based, Google Sheets API is 1-based
    await updateRow("debtors", rowIndex + 1, updated);
    return NextResponse.json({ id: params.id, name, avatar: profile || avatar, color, promptPay, pin: pinHash });
  } catch {
    return NextResponse.json({ error: "Failed to update debtor" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const rows = await getSheetData("debtors");
    const rowIndex = rows.findIndex((r) => r[0] === params.id);
    if (rowIndex === -1) {
      return NextResponse.json({ error: "Debtor not found" }, { status: 404 });
    }
    await deleteRow("debtors", rowIndex + 1);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete debtor" }, { status: 500 });
  }
}