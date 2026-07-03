# FriendLoan — ระบบเงินกลางแฟลตมหาภพภูมิฯ

ระบบจัดการค่าใช้จ่ายและเงินกลางสำหรับแฟลต — บันทึกบิล แบ่งค่าใช้จ่าย ตรวจสอบสลิปโอนเงินอัตโนมัติ และติดตามหนี้ระหว่างเพื่อน พร้อมระบบโอนย้ายเครดิตระหว่างบุคคล

## Features

| Feature | Description |
|---------|-------------|
| **บิลค่าใช้จ่าย** | สร้าง/แก้ไข/ลบบิล พร้อมรายการสินค้า — กำหนดลูกหนี้รายคน |
| **OCR อ่านบิล** | อ่านบิล Makro/CP จากรูปด้วย Tesseract.js — auto-fill ฟอร์ม |
| **QR พร้อมเพย์** | สร้าง QR code มาตรฐาน EMVCo (promptpay-qr) สำหรับชำระหนี้ |
| **ตรวจสอบสลิป** | ตรวจสอบสลิปโอนเงินอัตโนมัติ + PromptPay matching |
| **Multi-step Payment Flow** | 5 steps: เลือกเพื่อน → เลือกวิธี → QR/เงินสด → อัปโหลดสลิป → ยืนยัน |
| **Dashboard & รายงาน** | ภาพรวมยอดหนี้, กราฟรายวัน, Pie chart แยกตามบุคคล |
| **เพื่อน** | จัดการรายชื่อ, สีประจำตัว, เลขพร้อมเพย์, รูปโปรไฟล์, **ตั้ง PIN** |
| **โอนย้ายเครดิต** | โอนเครดิตระหว่างบุคคล — verify แบบ dual (จาก + ผู้รับโอน) ด้วย PIN |
| **Admin Verify** | ยืนยัน/ปฏิเสธการชำระเงินสดด้วย PIN ของบุคคลนั้น |
| **Dark Mode** | Light/Dark toggle, รองรับทุกหน้าและทุก component |
| **Responsive** | Mobile top bar + Desktop sidebar |

---

## Tech Stack

| ส่วน | เทคโนโลยี |
|------|----------|
| Framework | Next.js 14.2 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS + `next-themes` |
| Database | Google Sheets (API v4) |
| File Storage | Vercel Blob |
| QR Code | `promptpay-qr` + `qrcode` |
| OCR (บิล) | Tesseract.js |
| Charts | Recharts |
| Font | Geist (Vercel) |

---

## Prerequisites

- Node.js 18+
- บัญชี Vercel (สำหรับ Blob storage)
- Service Account Google Cloud (สำหรับ Sheets API)
- Google Sheets ที่แชร์กับ Service Account

## Getting Started

### 1. Clone และติดตั้ง dependencies

```bash
git clone <repo-url>
cd friendloan-app
npm install
```

### 2. Environment Variables

สร้างไฟล์ `.env.local` (อย่า commit):

```env
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_SERVICE_ACCOUNT_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GOOGLE_DRIVE_SLIPS_FOLDER_ID=folder-id-for-legacy-drive-upload
GOOGLE_SHEETS_SPREADSHEET_ID=your-spreadsheet-id
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_...
```

### 3. เตรียม Google Sheets

สร้าง Spreadsheet ที่มี 5 Sheets:

| Sheet | Headers |
|-------|---------|
| `debtors` | id, name, avatar, color, promptPay, profile, **pin** |
| `receipts` | id, date, storeName, total, **paidBy**, receiptImage, note |
| `receipt_items` | id, receiptId, itemName, price, quantity, assignedTo |
| `payments` | id, debtorId, amount, date, slipImage, verified, creditor |
| `transfercredit` | id, from, amount, to, creditor, date, note, from_verified, creditor_verified, status |

แชร์ Spreadsheet นี้กับ Service Account Email ด้วยสิทธิ์ Editor

**⚠️ Breaking Change:** `paidBy` ใน receipts เปลี่ยนจาก **debtor name** → **debtorId**. Payments ไม่มี `receiptId` อีกต่อไปแล้ว.

### 4. รัน dev server

```bash
npm run dev
```

เปิด [http://localhost:3000](http://localhost:3000)

### 5. Build

```bash
npm run build
```

---

## Google Sheets Data Model

### debtors

| id | name | avatar | color | promptPay | profile | pin |
|----|------|--------|-------|-----------|---------|-----|
| auto | string | URL | hex | string (0XXXXXXXXX) | URL (Blob) | SHA-256 hash |

`pin` = SHA-256 hash of 6-digit PIN (used for payment verification & transfer confirmation)

### receipts

| id | date | storeName | total | paidBy | receiptImage | note |
|----|------|-----------|-------|--------|--------------|------|
| auto | ISO date | string | number | **debtorId** | blob URL | string |

### receipt_items

| id | receiptId | itemName | price | quantity | assignedTo |
|----|-----------|----------|-------|----------|------------|
| auto | receipt.id | string | number | number | debtor.id |

### payments

| id | debtorId | amount | date | slipImage | verified | creditor |
|----|----------|--------|------|-----------|----------|----------|
| auto | debtor.id | number | ISO date | blob URL | boolean | debtor.id |

### transfercredit

| id | from | amount | to | creditor | date | note | from_verified | creditor_verified | status |
|----|------|--------|-----|----------|------|------|---------------|-------------------|--------|
| auto | debtor.id | number | debtor.id | debtor.id | ISO date | string | boolean | boolean | pending/approved/rejected |

**status:** `pending` | `approved` | `rejected` (ไม่เคยลบ row จริง — reject → status="rejected")

---

## การคำนวณ Balance

Balance คำนวณต่อ debtor, แยกตาม creditor (paidBy):

```
owed[debtor][creditor] = sum(item.price × quantity) where item.assignedTo = debtor, receipt.paidBy = creditor
paid[debtor][creditor] = sum(payment.amount) where payment.debtorId = debtor, payment.creditor = creditor (verified only)
balance[debtor][creditor] = owed - paid
```

**Transfer credit:** เมื่อ transfer approved → auto-create payment `from → to` → balance ถูกปรับอัตโนมัติ

---

## ระบบโอนย้ายเครดิต (Transfer Credit)

### Flow

1. **A (เจ้าของเครดิต)** เห็นเครดิตคงเหลือในตาราง "ยอดแยกตามเจ้าหนี้" (balance < 0 = เครดิต)
2. กด **"โอนเครดิต"** → เลือก creditor, to debtor, จำนวน
3. กรอก PIN 6 หลัก → **A verify** → `fromVerified=true`
4. **B (to debtor)** มายืนยันที่หน้า detail ของตัวเอง
5. กรอก PIN 6 หลัก → **B verify** → `creditorVerified=true` → `status="approved"`
6. Auto-create payment: `from → to` → balance อัปเดตทันที

### Dual Verification

- **A** = `from` — เจ้าของเครดิต
- **B** = `to` — ผู้รับโอนเครดิต
- Transfer active เมื่อทั้งคู่ verify (`fromVerified && creditorVerified`)
- ไม่มีการลบ transfer — ใช้ `status` ระบุสถานะ (`pending`/`approved`/`rejected`)

### การปฏิเสธ/ยกเลิก

- A **ยกเลิก** ได้เมื่อทั้งคู่ยังไม่ verify → `status="rejected"`
- B **ปฏิเสธ** ได้เมื่อ A verify แล้วแต่ B ยังไม่ verify → `status="rejected"`
- B ทั้งสองมี ConfirmModal ก่อนดำเนินการ

---

## PIN Management

- ตั้ง PIN ครั้งแรกที่หน้า detail ของ debtor (/debtors/[id])
- เปลี่ยน PIN: ต้องกรอก PIN ปัจจุบันก่อน
- PIN ห้ามเป็น weak PINs (000000, 123456, etc.)
- SHA-256 hash ฝั่ง server

**ใช้ PIN สำหรับ:**
- Verify การโอนเครดิต (จาก from + to)
- Verify การชำระด้วยเงินสด (หน้า /admin/verify)

---

## Admin Verification

หน้า `/admin/verify` — ยืนยัน/ปฏิเสธการชำระเงินสด:

1. กด **"ยืนยัน"** → ใส่ PIN ของผู้จ่าย (debtor) 6 หลัก
2. ระบบ hash ด้วย SHA-256 → เทียบกับ debtor.pin
3. ถ้าถูก → `PATCH /api/payments/[id]` `{ verified: true }`
4. ถ้า debtor ยังไม่เคยตั้ง PIN → แสดงคำเตือน

---

## Project Structure

```
src/
├── app/
│   ├── layout.tsx                   # Root layout (Sidebar + Providers)
│   ├── Providers.tsx                # ThemeProvider + ToastProvider
│   ├── page.tsx                     # Dashboard (home)
│   ├── api/
│   │   ├── debtors/                 # CRUD เพื่อน + PIN management
│   │   │   └── [id]/pin/            # Set/change PIN
│   │   ├── payments/                # CRUD ชำระหนี้ (ไม่มี receiptId)
│   │   ├── receipts/                # CRUD บิล (paidBy = debtorId)
│   │   ├── receipt-items/           # CRUD รายการในบิล
│   │   ├── transfers/               # CRUD โอนเครดิต + verify
│   │   ├── reports/                 # ข้อมูลรายงาน
│   │   ├── upload-slip/             # อัปโหลดรูปสลิป → Vercel Blob
│   │   └── upload-profile/          # อัปโหลดรูปโปรไฟล์ → Vercel Blob
│   ├── admin/verify/                # Admin verify (ใช้ PIN ของ debtor)
│   ├── debtors/[id]/                # หน้า detail debtor — เครดิต, ตั้ง PIN, โอนเครดิต, ประวัติ
│   ├── payments/                    # หน้าชำระหนี้ + new (multi-step)
│   ├── receipts/                    # หน้าบิล + detail + new
│   └── reports/                     # หน้ารายงาน
├── components/
│   ├── ChartTooltip.tsx             # Recharts tooltip (dark/light)
│   ├── Combobox.tsx                 # Autocomplete select
│   ├── ConfirmModal.tsx             # Modal ยืนยัน (delete confirmation)
│   ├── LoadingModal.tsx             # Spinner modal overlay
│   ├── Sidebar.tsx                  # Navigation (mobile + desktop)
│   ├── Skeleton.tsx                 # Loading skeletons
│   ├── Toast.tsx                    # Toast notification system
│   └── ui/
│       └── DebtorAvatar.tsx         # Shared avatar component
└── lib/
    ├── api.ts                       # fetchJson wrapper
    ├── google-sheets.ts             # Google Sheets API (CRUD)
    ├── types.ts                     # TypeScript interfaces + row parsers
    ├── vercel-blob.ts               # Vercel Blob upload/delete
    └── ocr-parser.ts               # Thai receipt OCR parser
```

---

## Deploy บน Vercel

```bash
npm i -g vercel
vercel login
vercel --prod
```

ตั้งค่า Environment Variables ทั้งหมดใน **Vercel Dashboard → Project → Settings → Environment Variables**

**หมายเหตุ:** Vercel Blob store ต้องตั้งเป็น **Public** → Vercel Dashboard → Storage → Blob Store → Settings → Visibility → Public