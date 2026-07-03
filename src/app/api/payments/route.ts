import { NextRequest, NextResponse } from "next/server";
import { getSheetData, appendRow } from "@/lib/google-sheets";
import { Payment, generateId, rowToPayment } from "@/lib/types";

export async function GET() {
  try {
    const rows = await getSheetData("payments");
    const payments: Payment[] = rows
      .filter((_, i) => i > 0)
      .filter((r) => r.some((c) => c))
      .map(rowToPayment);
    return NextResponse.json(payments);
  } catch {
    return NextResponse.json({ error: "Failed to fetch payments" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const id = generateId();
    const { debtorId, amount, date, slipImage, verified, creditor } = body;
    await appendRow("payments", [
      id,
      debtorId || "",
      amount || 0,
      date || new Date().toISOString().split("T")[0],
      slipImage || "",
      verified ? "true" : "false",
      creditor || "",
    ]);
    const payment: Payment = {
      id,
      debtorId: debtorId || "",
      amount: amount || 0,
      date: date || new Date().toISOString().split("T")[0],
      slipImage: slipImage || "",
      verified: verified || false,
      creditor: creditor || "",
    };
    return NextResponse.json(payment, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create payment" }, { status: 500 });
  }
}