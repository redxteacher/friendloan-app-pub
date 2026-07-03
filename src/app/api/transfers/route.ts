import { NextRequest, NextResponse } from "next/server";
import { getSheetData, appendRow } from "@/lib/google-sheets";
import { Transfer, generateId, rowToTransfer } from "@/lib/types";

export async function GET() {
  try {
    const rows = await getSheetData("transfercredit");
    const transfers: Transfer[] = rows
      .filter((_, i) => i > 0)
      .filter((r) => r.some((c) => c))
      .map(rowToTransfer);
    return NextResponse.json(transfers);
  } catch {
    // Sheet may not exist yet — return empty
    return NextResponse.json([]);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const id = generateId();
    const { from, amount, to, creditor } = body;
    if (!from || !to || !creditor || !amount || amount <= 0) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    await appendRow("transfercredit", [
      id,
      from,
      amount,
      to,
      creditor,
      body.date || new Date().toISOString().split("T")[0],
      body.note || "",
      "false",
      "false",
      "pending",
    ]);
    const transfer: Transfer = {
      id,
      from,
      amount,
      to,
      creditor,
      date: body.date || new Date().toISOString().split("T")[0],
      note: body.note || "",
      fromVerified: false,
      creditorVerified: false,
      status: "pending",
    };
    return NextResponse.json(transfer, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create transfer" }, { status: 500 });
  }
}