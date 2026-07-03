// OCR text parser for Thai receipts (Makro, CP, retail etc.)

export interface OcrResult {
  storeName: string;
  date: string;
  total: number;
  items: { itemName: string; price: number; quantity: number }[];
  rawText: string;
}

export function preprocessImage(imageSrc: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d")!;
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        const contrast = Math.min(255, Math.max(0, (gray - 100) * 2.5));
        data[i] = contrast;
        data[i + 1] = contrast;
        data[i + 2] = contrast;
      }
      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL("image/png"));
    };
    img.src = imageSrc;
  });
}

function parseAmount(text: string): number {
  // "รวม 905.00" — pre-discount total (the real total)
  const simpleTotal = text.match(/^รวม\s+([\d,]+(?:\.\d{2})?)\s*$/m);
  if (simpleTotal) {
    const num = parseFloat(simpleTotal[1].replace(/,/g, ""));
    if (!isNaN(num) && num > 0) return num;
  }

  const patterns = [
    /รวมยอดที่ชำระ\s*฿?\s*([\d,]+(?:\.\d{2})?)/,
    /รวมยอดที่ชําระ\s*฿?\s*([\d,]+(?:\.\d{2})?)/,
    /จำนวนเงิน\s*฿?\s*([\d,]+(?:\.\d{2})?)\s*บาท/,
    /ยอดรวม\s*฿?\s*([\d,]+(?:\.\d{2})?)/,
    /รวมสุทธิ\s*฿?\s*([\d,]+(?:\.\d{2})?)/,
    /฿\s*([\d,]+(?:\.\d{2})?)\s*(?:บาท)?\s*$/m,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const raw = match[1].replace(/,/g, "");
      const num = parseFloat(raw);
      if (!isNaN(num) && num > 0) return num;
    }
  }

  return 0;
}

function parseThaiDate(text: string): string {
  const thaiMonths: Record<string, number> = {
    "ม.ค.": 1, "ก.พ.": 2, "มี.ค.": 3, "เม.ย.": 4,
    "พ.ค.": 5, "มิ.ย.": 6, "ก.ค.": 7, "ส.ค.": 8,
    "ก.ย.": 9, "ต.ค.": 10, "พ.ย.": 11, "ธ.ค.": 12,
  };

  const datePrefix = /วันที่\s*(\d{1,2}\/\d{1,2}\/\d{4})/;
  const datePrefixMatch = text.match(datePrefix);
  if (datePrefixMatch) {
    const parts = datePrefixMatch[1].split("/");
    const day = parseInt(parts[0]);
    const month = parseInt(parts[1]);
    let year = parseInt(parts[2]);
    if (year > 2500) year -= 543;
    if (day > 0 && month > 0) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  const thaiPattern = /(\d{1,2})\s*(ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.)\s*(\d{4})/;
  const thaiMatch = text.match(thaiPattern);
  if (thaiMatch) {
    const day = parseInt(thaiMatch[1]);
    const month = thaiMonths[thaiMatch[2]];
    const year = parseInt(thaiMatch[3]) - 543;
    if (day > 0 && month > 0) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  const slashPattern = /(\d{1,2})\/(\d{1,2})\/(\d{4})/;
  const slashMatch = text.match(slashPattern);
  if (slashMatch) {
    const day = parseInt(slashMatch[1]);
    const month = parseInt(slashMatch[2]);
    let year = parseInt(slashMatch[3]);
    if (year > 2500) year -= 543;
    if (day > 0 && month > 0) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  const isoPattern = /(\d{4})-(\d{2})-(\d{2})/;
  const isoMatch = text.match(isoPattern);
  if (isoMatch) return isoMatch[0];

  return "";
}

function parseStoreName(text: string): string {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

  for (const line of lines.slice(0, 5)) {
    const companyMatch = line.match(/บริษัท\s+(.+?)\s+จํากัด/);
    if (companyMatch) return `บริษัท ${companyMatch[1]} จํากัด`;
    const companyMatch2 = line.match(/บริษัท\s+(.+?)\s+จำกัด/);
    if (companyMatch2) return `บริษัท ${companyMatch2[1]} จำกัด`;
  }

  for (const line of lines.slice(0, 10)) {
    if (/^\d[\d,\s.-]+$/.test(line)) continue;
    if (/วันที่|เวลา|Ref|เลขที่|หมายเลข|โทร|ภาษี|TAX|INVOICE|ใบกํากับ/i.test(line)) continue;
    if (/[ก-๙]/.test(line) && line.length >= 5 && line.length <= 60) return line;
  }

  return "";
}

/**
 * Parse items from Makro/CP receipt table format.
 * Lines: 4074513               ยูโร่คัสตาร์ดเค้ก 204ก.      1.000    59.000    59.00 V
 *         [product_code]        [item_name]                   [qty]    [unit]    [total] [tax]
 */
function parseCPItems(text: string): { itemName: string; price: number; quantity: number }[] {
  const lines = text.split("\n").map((l) => l.trim());
  const items: { itemName: string; price: number; quantity: number }[] = [];

  let headerIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/รหัสสินค้า|รายการสินค้า|ปริมาณ|ราคา/i.test(lines[i])) { headerIdx = i; break; }
  }
  if (headerIdx === -1) return items;

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^(รวม|ส่วนลด|รวมยอด|ทรุมันนี่|มูลค่า|Total|ผู้จัดทำ|เอกสารนี้)/i.test(line)) break;
    if (!/^\d{5,}/.test(line)) continue;

    const taxMatch = line.match(/\s+([Vฯฟง])\s*$/);
    if (!taxMatch) continue;

    const parts = line.split(/\s{2,}/);
    if (parts.length < 4) continue;

    const lastPart = parts[parts.length - 1];
    const secondLast = parts[parts.length - 2];
    if (secondLast === "-" || lastPart.startsWith("-")) continue;

    const totalStr = lastPart.replace(/\s*[Vฯฟง]\s*$/, "").trim();
    const total = parseFloat(totalStr);
    if (isNaN(total) || total <= 0) continue;

    const nameParts = parts.slice(1, parts.length - 3);
    let itemName = nameParts.join(" ").trim();

    if (!itemName) {
      const withoutCode = line.replace(/^\d+\s+/, "");
      const qtyIdx = withoutCode.search(/\d+\.\d{3}\s/);
      if (qtyIdx > 0) itemName = withoutCode.slice(0, qtyIdx).trim();
    }

    if (itemName && itemName.length > 1) {
      // price = line_total, quantity = 1 (Makro shows line total, not unit price)
      items.push({ itemName, price: total, quantity: 1 });
    }
  }

  return items;
}

export function parseSlipAmount(ocrText: string): number {
  const patterns = [
    /(?:จำนวนเงิน|ยอดโอน|จำนวนเงินโอน|ยอดเงิน)\s*฿?\s*([\d,]+(?:\.\d{2})?)/i,
    /(?:โอนเงิน|โอนแล้ว)\s*฿?\s*([\d,]+(?:\.\d{2})?)/i,
    /฿\s*([\d,]+(?:\.\d{2})?)/,
    /([\d,]+(?:\.\d{2})?)\s*บาท/i,
  ];

  for (const pattern of patterns) {
    const match = ocrText.match(pattern);
    if (match) {
      const raw = match[1].replace(/,/g, "");
      // Only accept up to 4 digits (max 9,999)
      if (/^\d{1,4}(\.\d{2})?$/.test(raw)) {
        const num = parseFloat(raw);
        if (!isNaN(num) && num > 0) return num;
      }
    }
  }

  return 0;
}

export function parseReceiptOCR(ocrText: string): OcrResult {
  const text = ocrText;
  const total = parseAmount(text);
  const date = parseThaiDate(text);
  const storeName = parseStoreName(text);
  let items = parseCPItems(text);

  if (items.length === 0) {
    items = parseGenericItems(text, total);
  }

  return {
    storeName,
    date: date || new Date().toISOString().split("T")[0],
    total: items.reduce((s, i) => s + i.price * i.quantity, 0) || total,
    items,
    rawText: text,
  };
}

function parseGenericItems(
  text: string,
  totalAmount: number
): { itemName: string; price: number; quantity: number }[] {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const items: { itemName: string; price: number; quantity: number }[] = [];

  for (const line of lines) {
    if (/^(จำนวนเงิน|ยอดรวม|รวม|TOTAL|SUBTOTAL|VAT|เงินสด|เงินทอน|change|cash|ยอดสุทธิ|รวมทั้งสิ้น|รวมยอด|ส่วนลด|มูลค่า)/i.test(line)) continue;
    if (/^(วันที่|เวลา|date|time|พนักงาน|โต๊ะ|สาขา|ใบกำกับ|TAX INVOICE|REF|TRACE|เลขที่|รหัสสินค้า|รายการสินค้า|ผู้จัดทำ|เอกสารนี้)/i.test(line)) continue;
    if (line.length < 3 || line.length > 80) continue;

    const qtyXPattern = /(\d+)\s*[xX×]\s*(.+?)\s+([\d,]+\.?\d{0,2})\s*$/;
    const qtyXMatch = line.match(qtyXPattern);
    if (qtyXMatch) {
      const qty = parseInt(qtyXMatch[1]);
      const name = qtyXMatch[2].trim();
      const price = parseFloat(qtyXMatch[3].replace(/,/g, ""));
      if (name && price > 0 && price < totalAmount * 3) {
        items.push({ itemName: name, price, quantity: qty });
        continue;
      }
    }

    const atPattern = /(.+?)\s+@\s*([\d,]+\.?\d{0,2})\s*$/;
    const atMatch = line.match(atPattern);
    if (atMatch) {
      const name = atMatch[1].trim();
      const price = parseFloat(atMatch[2].replace(/,/g, ""));
      if (name && price > 0 && price < totalAmount * 3) {
        items.push({ itemName: name, price, quantity: 1 });
        continue;
      }
    }

    const numberedPattern = /^(\d+)\s+(.+?)\s+([\d,]+\.?\d{0,2})\s*$/;
    const numberedMatch = line.match(numberedPattern);
    if (numberedMatch) {
      const q = parseInt(numberedMatch[1]);
      const name = numberedMatch[2].trim();
      const p = parseFloat(numberedMatch[3].replace(/,/g, ""));
      if (name.length > 2 && q > 0 && p > 0 && p < totalAmount * 3 && !/^\d+$/.test(name)) {
        items.push({ itemName: name, price: p, quantity: q });
        continue;
      }
    }

    const namePricePattern = /^(.+?)\s+([\d,]+\.?\d{1,2})\s*$/;
    const namePriceMatch = line.match(namePricePattern);
    if (namePriceMatch) {
      const candidateName = namePriceMatch[1].trim();
      const candidatePrice = parseFloat(namePriceMatch[2].replace(/,/g, ""));
      if (
        candidatePrice > 0 &&
        candidatePrice < totalAmount * 2 &&
        candidateName.length > 2 &&
        !/^\d+$/.test(candidateName) &&
        !/^(REF|TRACE|วันที่|เวลา)/i.test(candidateName)
      ) {
        items.push({ itemName: candidateName, price: candidatePrice, quantity: 1 });
        continue;
      }
    }
  }

  return items;
}