export interface Debtor {
  id: string;
  name: string;
  avatar: string;
  color: string;
  promptPay: string;
  pin: string; // SHA-256 hash of 6-digit PIN (empty if not set)
}

export interface Receipt {
  id: string;
  date: string;
  storeName: string;
  total: number;
  paidBy: string; // debtorId of who paid
  receiptImage: string;
  note: string;
}

export interface ReceiptItem {
  id: string;
  receiptId: string;
  itemName: string;
  price: number;
  quantity: number;
  assignedTo: string; // debtor id, empty string if unassigned
}

export interface Payment {
  id: string;
  debtorId: string;
  amount: number;
  date: string;
  slipImage: string;
  verified: boolean;
  creditor: string; // debtorId of who receives the money
}

export interface Transfer {
  id: string;
  from: string; // debtorId who owns the credit
  amount: number;
  to: string; // debtorId who receives the credit
  creditor: string; // debtorId of the creditor this credit is with
  date: string;
  note: string;
  fromVerified: boolean;
  creditorVerified: boolean;
  status: string; // "pending" | "approved" | "rejected"
}

export type DebtorWithBalance = Debtor & {
  totalOwed: number;
  totalPaid: number;
  balance: number;
};

// Row indices in Google Sheets (1-based, row 1 = header)
export const DEBTOR_HEADER = ["id", "name", "avatar", "color", "promptPay", "profile", "pin"];
export const RECEIPT_HEADER = ["id", "date", "storeName", "total", "paidBy", "receiptImage", "note"];
export const RECEIPT_ITEM_HEADER = ["id", "receiptId", "itemName", "price", "quantity", "assignedTo"];
export const PAYMENT_HEADER = ["id", "debtorId", "amount", "date", "slipImage", "verified", "creditor"];
export const TRANSFER_HEADER = ["id", "from", "amount", "to", "creditor", "date", "note", "from_verified", "creditor_verified", "status"];

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

export function rowToDebtor(row: string[]): Debtor {
  return {
    id: row[0] || generateId(),
    name: row[1] || "",
    avatar: row[5] || row[2] || "", // column F (profile) first, fallback to column C (avatar legacy)
    color: row[3] || "",
    promptPay: row[4] || "",
    pin: row[6] || "",
  };
}

export function rowToReceipt(row: string[]): Receipt {
  return {
    id: row[0] || generateId(),
    date: row[1] || "",
    storeName: row[2] || "",
    total: parseFloat(row[3]) || 0,
    paidBy: row[4] || "",
    receiptImage: row[5] || "",
    note: row[6] || "",
  };
}

export function rowToReceiptItem(row: string[]): ReceiptItem {
  return {
    id: row[0] || generateId(),
    receiptId: row[1] || "",
    itemName: row[2] || "",
    price: parseFloat(row[3]) || 0,
    quantity: parseInt(row[4]) || 1,
    assignedTo: row[5] || "",
  };
}

export function rowToPayment(row: string[]): Payment {
  return {
    id: row[0] || generateId(),
    debtorId: row[1] || "",
    amount: parseFloat(row[2]) || 0,
    date: row[3] || "",
    slipImage: row[4] || "",
    verified: row[5] === "true" || row[5] === "TRUE",
    creditor: row[6] || "",
  };
}

export function rowToTransfer(row: string[]): Transfer {
  return {
    id: row[0] || generateId(),
    from: row[1] || "",
    amount: parseFloat(row[2]) || 0,
    to: row[3] || "",
    creditor: row[4] || "",
    date: row[5] || "",
    note: row[6] || "",
    fromVerified: row[7] === "true" || row[7] === "TRUE",
    creditorVerified: row[8] === "true" || row[8] === "TRUE",
    status: row[9] || "pending",
  };
}
