import { NextResponse } from "next/server";
import { getSheetData } from "@/lib/google-sheets";

export const dynamic = "force-dynamic";

interface BalanceEntry { owed: number; paid: number; sent: number; received: number }

export async function GET() {
  try {
    const [debtorRows, receiptRows, itemRows, paymentRows, transferRows] = await Promise.all([
      getSheetData("debtors"),
      getSheetData("receipts"),
      getSheetData("receipt_items"),
      getSheetData("payments"),
      getSheetData("transfercredit").catch(() => [] as string[][]),
    ]);

    // Parse debtors
    const debtors = debtorRows
      .filter((_, i) => i > 0)
      .filter((r) => r[0])
      .map((r) => ({ id: r[0], name: r[1] || "" }));

    // Parse receipts — paidBy is now debtorId
    const receipts = receiptRows
      .filter((_, i) => i > 0)
      .filter((r) => r[0])
      .map((r) => ({
        id: r[0],
        date: r[1] || "",
        total: parseFloat(r[3]) || 0,
        paidBy: r[4] || "",
      }));

    // Parse items
    const items = itemRows
      .filter((_, i) => i > 0)
      .filter((r) => r[0])
      .map((r) => ({
        debtorId: r[5] || "",
        receiptId: r[1] || "",
        price: parseFloat(r[3]) || 0,
        quantity: parseInt(r[4]) || 1,
      }));

    // Parse payments
    const payments = paymentRows
      .filter((_, i) => i > 0)
      .filter((r) => r[0])
      .map((r) => ({
        debtorId: r[1] || "",
        amount: parseFloat(r[2]) || 0,
        date: r[3] || "",
        verified: r[5] === "true" || r[5] === "TRUE",
        creditor: r[6] || "",
      }));

    const transfers = transferRows
      .filter((_, i) => i > 0)
      .filter((r) => r[0])
      .map((r) => ({
        from: r[1] || "",
        amount: parseFloat(r[2]) || 0,
        to: r[3] || "",
        creditor: r[4] || "",
        fromVerified: r[7] === "true" || r[7] === "TRUE",
        creditorVerified: r[8] === "true" || r[8] === "TRUE",
        status: r[9] || "pending",
      }));

    // Balance map: debtorId → creditorId → { owed, paid, sent, received }
    const balanceMap = new Map<string, Map<string, BalanceEntry>>();
    for (const d of debtors) {
      balanceMap.set(d.id, new Map());
    }
    const ensure = (debtorId: string, creditorId: string): BalanceEntry => {
      const dm = balanceMap.get(debtorId)!;
      if (!dm.has(creditorId)) dm.set(creditorId, { owed: 0, paid: 0, sent: 0, received: 0 });
      return dm.get(creditorId)!;
    };

    // Build payer map: receiptId → debtorId (paidBy)
    const payerMap = new Map<string, string>();
    for (const r of receipts) {
      if (r.paidBy) payerMap.set(r.id, r.paidBy);
    }

    // Sum owed from items → creditor = receipt.paidBy (debtorId)
    for (const item of items) {
      if (!item.debtorId || !balanceMap.has(item.debtorId)) continue;
      const creditorId = payerMap.get(item.receiptId);
      if (!creditorId || creditorId === item.debtorId) continue;
      const entry = ensure(item.debtorId, creditorId);
      entry.owed += item.price * item.quantity;
    }

    // Sum verified payments: debtorId (Col B) → creditor (Col H, debtorId)
    for (const p of payments) {
      if (!p.verified) continue;
      if (!p.debtorId || !balanceMap.has(p.debtorId)) continue;
      if (!p.creditor || p.creditor === p.debtorId) continue;
      const entry = ensure(p.debtorId, p.creditor);
      entry.paid += p.amount;
    }

    // Sum fully verified transfers (both sides): from→sent, to→received
    for (const t of transfers) {
      const isApproved = t.status === "approved" || (t.fromVerified && t.creditorVerified);
      if (!isApproved) continue;
      if (t.from && balanceMap.has(t.from) && t.creditor) {
        const sentEntry = ensure(t.from, t.creditor);
        sentEntry.sent += t.amount;
      }
      if (t.to && balanceMap.has(t.to) && t.creditor) {
        const recvEntry = ensure(t.to, t.creditor);
        recvEntry.received += t.amount;
      }
    }

    // Compute per-debtor totals
    const balances = debtors.map((d) => {
      const perCreditor = balanceMap.get(d.id) || new Map();
      let totalOwed = 0;
      let totalPaid = 0;
      let totalBalance = 0;
      for (const [, v] of perCreditor) {
        totalOwed += v.owed;
        totalPaid += v.paid;
        const effectivePaid = v.paid - v.sent + v.received;
        totalBalance += Math.max(0, v.owed - effectivePaid);
      }
      return {
        debtorId: d.id,
        debtorName: d.name,
        totalOwed,
        totalPaid,
        balance: totalBalance,
      };
    });

    // Daily charts
    const dailyTotals = new Map<string, number>();
    for (const r of receipts) {
      dailyTotals.set(r.date, (dailyTotals.get(r.date) || 0) + r.total);
    }
    const dailyData = Array.from(dailyTotals.entries())
      .map(([date, total]) => ({ date, total }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const dailyPayments = new Map<string, number>();
    for (const p of payments) {
      if (!p.verified) continue;
      dailyPayments.set(p.date, (dailyPayments.get(p.date) || 0) + p.amount);
    }
    const paymentData = Array.from(dailyPayments.entries())
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const totalAmount = items.reduce((s, item) => s + item.price * item.quantity, 0);

    return NextResponse.json(
      { balances, dailyData, paymentData, totalAmount,
        totalPayments: payments.filter((p) => p.verified).reduce((s, p) => s + p.amount, 0) },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch {
    return NextResponse.json({ error: "Failed to fetch reports" }, { status: 500 });
  }
}