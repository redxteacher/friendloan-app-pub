import { NextRequest, NextResponse } from "next/server";
import { getSheetData } from "@/lib/google-sheets";
import { Debtor, rowToDebtor } from "@/lib/types";

const SLIPOK_URL = process.env.SLIPOK_API_URL!;
const SLIPOK_KEY = process.env.SLIPOK_API_KEY!;
const MAX_IMAGE_BYTES = 4_500_000; // 4.5 MB — Vercel serverless body limit headroom

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { image, creditorId } = body;

    if (!image) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    if (typeof image === "string" && image.length > MAX_IMAGE_BYTES) {
      return NextResponse.json({ success: false, amount: null, error: "Image too large" }, { status: 413 });
    }

    // Require creditorId and promptPay
    if (!creditorId) {
      return NextResponse.json({ success: false, amount: null, error: "Missing creditorId" }, { status: 400 });
    }

    let creditorPromptPay = "";
    let creditorName = "";
    try {
      const rows = await getSheetData("debtors");
      const debtorRow = rows.find((r) => r[0] === creditorId);
      if (debtorRow) {
        const debtor: Debtor = rowToDebtor(debtorRow);
        creditorPromptPay = (debtor.promptPay || "").trim();
        creditorName = (debtor.name || "").trim();
      }
    } catch {
      return NextResponse.json({ success: false, amount: null, error: "Failed to look up creditor" }, { status: 500 });
    }

    if (!creditorPromptPay) {
      return NextResponse.json({ success: false, amount: null, error: "Creditor has no promptPay configured" }, { status: 400 });
    }

    const payload = {
      files: image,
      log: false,
    };

    const res = await fetch(SLIPOK_URL, {
      method: "POST",
      headers: {
        "x-authorization": SLIPOK_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
    });

    const raw = await res.json();

    if (!raw.success || !raw.data?.success) {
      return NextResponse.json({ success: false, amount: null, error: "Slip verification failed" }, { status: 200 });
    }

    const slip = raw.data;

    // Strict check: slip receiver proxy/account MUST match creditor's promptPay
    const receiverProxy = (slip.receiver?.proxy?.value || "").trim();
    const receiverAccountValue = (slip.receiver?.account?.value || "").trim();

    const receiverName = (slip.receiver?.displayName || "").trim();

    // Match by proxy/account value, receiver name, or last 4 digits (SlipOK masks proxy as xxx-xxx-NNNN)
    const last4Proxy = receiverProxy.replace(/^.*(\d{4})$/, "$1");
    const last4PromptPay = creditorPromptPay.slice(-4);
    const promptPayMatch = receiverProxy === creditorPromptPay ||
      receiverAccountValue === creditorPromptPay ||
      (last4Proxy.length === 4 && last4Proxy === last4PromptPay) ||
      (receiverName && creditorName && receiverName.includes(creditorName));

    if (!promptPayMatch) {
      return NextResponse.json({
        success: true,
        amount: slip.amount || null,
        sendingBank: slip.sendingBank || "",
        receivingBank: slip.receivingBank || "",
        transRef: slip.transRef || "",
        transDate: slip.transDate || "",
        transTime: slip.transTime || "",
        senderName: slip.sender?.displayName || "",
        receiverName: slip.receiver?.displayName || "",
        promptPayMatch: false,
        error: `PromptPay mismatch: slip receiver does not match ${creditorPromptPay}`,
      });
    }

    return NextResponse.json({
      success: true,
      amount: slip.amount || null,
      sendingBank: slip.sendingBank || "",
      receivingBank: slip.receivingBank || "",
      transRef: slip.transRef || "",
      transDate: slip.transDate || "",
      transTime: slip.transTime || "",
      senderName: slip.sender?.displayName || "",
      receiverName: slip.receiver?.displayName || "",
      promptPayMatch: true,
    });
  } catch {
    return NextResponse.json({ success: false, amount: null, error: "Slip verification failed" }, { status: 500 });
  }
}
