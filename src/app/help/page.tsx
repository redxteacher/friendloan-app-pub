"use client";

import { useEffect, useRef, useState } from "react";

export default function HelpPage() {
  return (
    <div className="space-y-12 max-w-3xl mx-auto py-4 pb-20">
      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(251, 191, 36, 0.4); }
          50% { box-shadow: 0 0 0 8px rgba(251, 191, 36, 0); }
        }
        .animate-on-scroll {
          opacity: 0;
          transform: translateY(24px);
          transition: opacity 0.6s ease-out, transform 0.6s ease-out;
        }
        .animate-on-scroll.visible {
          opacity: 1;
          transform: translateY(0);
        }
        .animate-on-scroll-delay-1 { transition-delay: 0.1s; }
        .animate-on-scroll-delay-2 { transition-delay: 0.2s; }
        .animate-on-scroll-delay-3 { transition-delay: 0.3s; }
        .animate-on-scroll-delay-4 { transition-delay: 0.4s; }
        .animate-on-scroll-delay-5 { transition-delay: 0.5s; }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-8px); max-height: 0; }
          to { opacity: 1; transform: translateY(0); max-height: 200px; }
        }
        @keyframes badgePop {
          0% { opacity: 0; transform: scale(0); }
          60% { opacity: 1; transform: scale(1.15); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes cursorBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        @keyframes fillBar {
          from { width: 0%; }
          to { width: 100%; }
        }
        .mock-slide-down {
          animation: slideDown 0.4s ease-out forwards;
        }
        .mock-badge-pop {
          animation: badgePop 0.4s ease-out forwards;
        }
        .mock-cursor-blink {
          animation: cursorBlink 1s ease-in-out infinite;
        }
      `}</style>

      {/* ─── HERO ─── */}
      <ScrollReveal>
        <div className="text-center space-y-4 py-8">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gray-100 dark:bg-gray-800 text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            CCoF v1.4.0
          </div>
          <h1 className="text-4xl font-extrabold text-gray-900 dark:text-gray-100 tracking-tight">
            วิธีใช้งาน <span className="text-gray-600 dark:text-gray-300">CCoF</span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-xl font-light">
            ระบบจัดการหนี้สินระหว่างเพื่อน
          </p>
          <p className="text-sm text-gray-400 dark:text-gray-500 max-w-lg mx-auto leading-relaxed">
            แอปจัดการหนี้สินระหว่างเพื่อน — บันทึกบิล แบ่งค่าใช้จ่าย ติดตามหนี้
            และบันทึกการโอนเงินระหว่างสมาชิกด้วยระบบ OCR ตรวจสอบสลิปอัตโนมัติ
          </p>
        </div>
      </ScrollReveal>

      {/* ═══ SECTION 1: ADD FRIENDS ═══ */}
      <ScrollReveal>
        <Card>
          <div className="flex items-center gap-3 mb-2">
            <IconBox color="bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"><IconUser /></IconBox>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">เริ่มต้น — เพิ่มสมาชิก</h2>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            ก่อนเริ่มบันทึกบิลหรือชำระหนี้ ต้องเพิ่มสมาชิกก่อน
          </p>

          <MockBrowser title="หน้า &ldquo;เพื่อน&rdquo;">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="h-4 w-16 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                  <div className="h-3 w-24 bg-gray-100 dark:bg-gray-800 rounded mt-1" />
                </div>
                <MockButton green>เพิ่มเพื่อน</MockButton>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { name: "สมชาย", color: "#2563eb", delay: 0 },
                  { name: "สมหญิง", color: "#dc2626", delay: 100 },
                  { name: "สมศักดิ์", color: "#16a34a", delay: 200 },
                ].map((p) => (
                  <MockAvatarCard key={p.name} name={p.name} color={p.color} delay={p.delay} />
                ))}
                <MockAddCard delay={300} />
              </div>
            </div>
          </MockBrowser>

          <div className="space-y-5 mt-6">
            <ScrollReveal delay={1}><Step n={1} title="ไปที่หน้า &ldquo;เพื่อน&rdquo;"><p>คลิก <strong>เพื่อน</strong> ใน Sidebar</p></Step></ScrollReveal>
            <ScrollReveal delay={2}><Step n={2} title="กด &ldquo;เพิ่มเพื่อน&rdquo;"><p>กรอกชื่อ, เลือกสี Avatar, <strong>อัปโหลดรูปโปรไฟล์</strong> (คลิกที่วงกลม), และกรอก <strong>เลขพร้อมเพย์</strong> (เบอร์โทร 10 หลัก หรือเลขบัตร ปชช 13 หลัก)</p></Step></ScrollReveal>
            <ScrollReveal delay={3}><Step n={3} title="แตะการ์ดสมาชิก"><p>ดูยอดหนี้และประวัติ — <span className="text-red-500">แดง=หนี้</span>, <span className="text-emerald-500">เขียว=ไม่มีหนี้</span>, <span className="text-amber-500">เหลือง=รอตรวจสอบ</span></p></Step></ScrollReveal>
            <ScrollReveal delay={4}><Tip>เลขพร้อมเพย์ใช้สำหรับสร้าง QR Code และตรวจสอบสลิปว่าโอนเข้าถูกคน</Tip></ScrollReveal>
          </div>
        </Card>
      </ScrollReveal>

      {/* ═══ SECTION 2: CREATE RECEIPT ═══ */}
      <ScrollReveal>
        <Card>
          <div className="flex items-center gap-3 mb-2">
            <IconBox color="bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400"><IconReceipt /></IconBox>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">สร้างบิลค่าใช้จ่าย</h2>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            เมื่อมีคนออกเงินซื้อของให้กลุ่ม — บันทึกบิลเพื่อให้ระบบคำนวณว่าใครต้องจ่ายคืนเท่าไหร่
          </p>

          <MockBrowser title="หน้า &ldquo;สร้างบิลใหม่&rdquo;">
            <div className="space-y-2">
              <MockInput label="ชื่อร้าน" value="ร้านอาหารเจ๊ไก่" delay={0} />
              <div className="flex gap-2">
                <div className="flex-1"><MockInput label="ยอดรวม" value="฿350" delay={150} /></div>
                <div className="flex-1"><MockInput label="วันที่" value="30/06/2569" delay={300} /></div>
              </div>
              <MockSelect label="ผู้จ่าย" value="สมชาย" delay={450} />
              <div className="border-t border-gray-100 dark:border-gray-800 pt-2 mt-2">
                <div className="text-xs font-medium text-gray-500 mb-1">รายการสินค้า</div>
                <MockItemRow name="ข้าวผัดปู" qty="×2" price="฿200" who="สมหญิง" delay={600} />
                <MockItemRow name="ต้มยำกุ้ง" qty="×1" price="฿150" who="สมศักดิ์" delay={750} />
              </div>
            </div>
          </MockBrowser>

          <div className="space-y-5 mt-6">
            <ScrollReveal delay={1}><Step n={1} title="ไปที่ &ldquo;บิลค่าใช้จ่าย&rdquo; → &ldquo;สร้างบิลใหม่&rdquo;"><p>ใช้เมื่อมีคนออกเงินแล้วต้องการแบ่ง</p></Step></ScrollReveal>
            <ScrollReveal delay={2}><Step n={2} title="กรอกชื่อร้าน ยอดรวม วันที่ ผู้จ่าย"><p>ผู้จ่ายจะไม่ถูกคิดหนี้ในบิลนี้</p></Step></ScrollReveal>
            <ScrollReveal delay={3}><Step n={3} title="เพิ่มรายการ + เลือกสมาชิกที่ใช้"><p>ตัวอย่าง: ข้าวผัด ฿50 × 2 → assign สมาชิก A</p></Step></ScrollReveal>
            <ScrollReveal delay={4}><Tip>OCR อ่านบิลอัตโนมัติ — รองรับไทย+อังกฤษ (Tesseract.js)</Tip></ScrollReveal>
          </div>
        </Card>
      </ScrollReveal>

      {/* ═══ SECTION 3: VIEW RECEIPT ═══ */}
      <ScrollReveal>
        <Card>
          <div className="flex items-center gap-3 mb-2">
            <IconBox color="bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400"><IconSearch /></IconBox>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">ดูรายละเอียดบิลและการชำระ</h2>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            หลังจากสร้างบิล — เข้าไปดูว่าใครติดใครเท่าไหร่ และกดชำระจากหน้านี้
          </p>

          <MockBrowser title="หน้า &ldquo;รายละเอียดบิล&rdquo;">
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <div className="h-4 w-28 bg-gray-800 dark:bg-gray-200 rounded" />
                  <div className="h-3 w-20 bg-gray-300 dark:bg-gray-600 rounded mt-1" />
                </div>
                <div className="text-right">
                  <div className="h-3 w-10 bg-gray-300 dark:bg-gray-600 rounded" />
                  <div className="h-5 w-16 bg-gray-800 dark:bg-gray-200 rounded mt-0.5" />
                </div>
              </div>
              <div className="border-t border-gray-100 dark:border-gray-800 pt-2">
                <MockItemRow name="ข้าวผัดปู" qty="×2" price="฿200" who="สมหญิง" delay={0} />
                <MockItemRow name="ต้มยำกุ้ง" qty="×1" price="฿150" who="สมศักดิ์" delay={0} />
              </div>
              <div className="border-t border-gray-100 dark:border-gray-800 pt-2">
                <div className="text-xs font-medium text-gray-500 mb-1">สรุปยอดต่อสมาชิก</div>
                <MockPayerRow name="สมหญิง" amount="฿200" delay={100} status="pay" />
                <MockPayerRow name="สมศักดิ์" amount="฿150" delay={250} status="pending" />
              </div>
            </div>
          </MockBrowser>

          <div className="space-y-5 mt-6">
            <ScrollReveal delay={1}><Step n={1} title="กดที่บิลในรายการ"><p>แสดงชื่อร้าน วันที่ ยอดรวม ผู้จ่าย และรายการสินค้า</p></Step></ScrollReveal>
            <ScrollReveal delay={2}><Step n={2} title="ดูสรุปยอดต่อสมาชิก"><p>บอกว่าใครติดเงินผู้จ่ายเท่าไหร่ พร้อมปุ่มชำระ</p></Step></ScrollReveal>
            <ScrollReveal delay={3}><Step n={3} title="กด &ldquo;ชำระเงิน&rdquo;"><p>ระบบกรอกข้อมูลให้อัตโนมัติ — ผู้จ่าย ผู้รับ จำนวนเงิน</p></Step></ScrollReveal>
            <ScrollReveal delay={4}><Tip>ระบบตรวจสอบการชำระจากทุก payment ในระบบ — ไม่ใช่แค่บิลนี้</Tip></ScrollReveal>
          </div>
        </Card>
      </ScrollReveal>

      {/* ═══ SECTION 4: RECORD PAYMENT ═══ */}
      <ScrollReveal>
        <Card>
          <div className="flex items-center gap-3 mb-2">
            <IconBox color="bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400"><IconDollar /></IconBox>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">บันทึกการชำระหนี้</h2>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            เมื่อสมาชิกโอนเงินคืนให้กัน — เลือกวิธีชำระ (เงินสด หรือ พร้อมเพย์ QR) และอัปโหลดสลิปเพื่อให้ระบบตรวจสอบอัตโนมัติ
          </p>

          <MockBrowser title="หน้า &ldquo;บันทึกการชำระ&rdquo; — Step 1: เลือกผู้จ่าย/ผู้รับ">
            <div className="space-y-2">
              <MockSelect label="ผู้จ่าย (ลูกหนี้)" value="สมหญิง" delay={0} />
              <MockSelect label="ผู้รับเงิน (เจ้าหนี้)" value="สมชาย" delay={150} />
              <MockInput label="วันที่" value="30/06/2569" delay={300} />
              <MockButton green full>ถัดไป</MockButton>
            </div>
          </MockBrowser>

          <div className="mt-3 text-center text-[10px] text-gray-400">↓ Step 2: เลือกวิธีชำระ</div>

          <div className="grid grid-cols-2 gap-2 mt-1">
            <div className="rounded-lg border-2 border-blue-200 dark:border-blue-700 bg-blue-50/30 dark:bg-blue-900/10 p-3 text-center">
              <div className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-900/20 mx-auto mb-1 flex items-center justify-center">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-blue-600"><rect x="2" y="2" width="20" height="20" rx="4" /><line x1="18" y1="12" x2="22" y2="12" /></svg>
              </div>
              <span className="text-[11px] font-bold text-gray-800 dark:text-gray-200">พร้อมเพย์ QR</span>
            </div>
            <div className="rounded-lg border-2 border-gray-100 dark:border-gray-700 p-3 text-center">
              <div className="w-6 h-6 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 mx-auto mb-1 flex items-center justify-center">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-600"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>
              </div>
              <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">เงินสด</span>
            </div>
          </div>

          <div className="mt-3 text-center text-[10px] text-gray-400">↓ Step 3: กรอกจำนวนเงิน + QR</div>

          <MockBrowser title="กรอกจำนวนเงิน & QR พร้อมเพย์">
            <div className="space-y-2">
              <MockInput label="จำนวนเงิน (฿)" value="200" delay={0} />
              <div className="flex items-center justify-center gap-2 bg-gray-50 dark:bg-gray-800/30 rounded-lg p-3">
                <div className="w-8 h-8 rounded bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-[8px] text-gray-400">QR</div>
                <div className="text-[11px] text-gray-600 dark:text-gray-300">สแกนด้วย Mobile Banking</div>
              </div>
              <MockButton full>สแกนแล้ว — อัปโหลดสลิป</MockButton>
            </div>
          </MockBrowser>

          <div className="mt-3 text-center text-[10px] text-gray-400">↓ Step 4: อัปโหลดสลิป</div>

          <div className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg p-3 text-center mt-1 bg-gray-50 dark:bg-gray-800/30">
            <div className="h-5 w-5 mx-auto mb-1 rounded bg-gray-200 dark:bg-gray-700" />
            <div className="text-xs text-gray-400">ลากสลิปมาวาง หรือคลิกเลือก</div>
            <div className="text-[10px] text-gray-300 dark:text-gray-600 mt-0.5">SlipOK ตรวจสอบ PromptPay ✨</div>
          </div>

          <div className="mt-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1.5 flex items-center gap-1.5">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-500"><polyline points="20 6 9 17 4 12" /></svg>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">ตรวจสอบสลิปสำเร็จ — verified ทันที</span>
          </div>

          <div className="space-y-5 mt-6">
            <ScrollReveal delay={1}><Step n={1} title="เลือกผู้จ่ายและผู้รับเงิน"><p>คนละคน — dropdown เลือกจากสมาชิกทั้งหมด จากนั้นกด ถัดไป</p></Step></ScrollReveal>
            <ScrollReveal delay={2}><Step n={2} title="เลือกวิธีชำระ"><p><strong>พร้อมเพย์ QR</strong> — สแกนจ่ายผ่าน Mobile Banking พร้อมอัปโหลดสลิปยืนยัน / <strong>เงินสด</strong> — กรอกจำนวนเงิน บันทึกทันที (verified=false)</p></Step></ScrollReveal>
            <ScrollReveal delay={3}><Step n={3} title="กรอกจำนวนเงิน + QR"><p>กรอกจำนวนเงิน → แสดง QR พร้อมเพย์ (EMVCo มาตรฐาน ทุกธนาคาร) → สแกน → กด สแกนแล้ว</p></Step></ScrollReveal>
            <ScrollReveal delay={4}><Step n={4} title="อัปโหลดสลิป"><p>ลากวาง — ระบบใช้ SlipOK API อ่านจำนวนเงินและตรวจสอบ PromptPay กับผู้รับเงิน</p></Step></ScrollReveal>
            <ScrollReveal delay={5}><Step n={5} title="ตรวจสอบ + บันทึก"><p>✅ สำเร็จ — บันทึกอัตโนมัติ verified=true / ❌ ไม่ผ่าน — กดลองใหม่ได้ไม่จำกัด</p></Step></ScrollReveal>
            <ScrollReveal delay={6}><Tip>เงินสด = verified: false เสมอ | พร้อมเพย์ผ่าน SlipOK = verified: true</Tip></ScrollReveal>
          </div>
        </Card>
      </ScrollReveal>

      {/* ═══ SECTION 5: CREDIT ═══ */}
      <ScrollReveal>
        <Card>
          <div className="flex items-center gap-3 mb-2">
            <IconBox color="bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400"><IconBalance /></IconBox>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">เครดิตและยอดคงเหลือ</h2>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">ระบบคำนวณยอดแบบคู่ — เครดิตส่วนเกินใช้หักบิลในอนาคตอัตโนมัติ</p>
          <div className="space-y-4 text-sm text-gray-600 dark:text-gray-300">
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-5 space-y-4 border border-gray-100 dark:border-gray-800">
              <CreditStep n={1} color="red">A เป็นหนี้ B <strong>฿500</strong> — จากบิลที่ B ออกให้</CreditStep>
              <CreditStep n={2} color="amber">A โอนให้ B <strong>฿800</strong> → <span className="text-amber-600 dark:text-amber-400 font-semibold">B มีเครดิตให้ A ฿300</span></CreditStep>
              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <CreditStep n={3} color="emerald">A ฝาก B ซื้อของ <strong>฿400</strong> → ฿400 - เครดิต ฿300 = <span className="text-red-500 font-semibold">A จ่ายเพิ่ม ฿100</span></CreditStep>
              </div>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-4 border border-gray-100 dark:border-gray-800">
              <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 mb-2 uppercase tracking-wider">สูตรคงเหลือ</p>
              <code className="text-sm text-gray-900 dark:text-gray-100 bg-gray-100 dark:bg-gray-700 rounded-lg px-3 py-2 block">
                balance = totalOwed - totalPaid
              </code>
              <p className="text-xs text-gray-400 mt-2">totalOwed = คนอื่นออกให้ | totalPaid = เราจ่ายคืนแล้ว</p>
            </div>
            <BalanceBadges />
          </div>
        </Card>
      </ScrollReveal>

      {/* ═══ SECTION 6: TRANSFER CREDIT ═══ */}
      <ScrollReveal>
        <Card>
          <div className="flex items-center gap-3 mb-2">
            <IconBox color="bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400"><IconTransfer /></IconBox>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">โอนเครดิตระหว่างสมาชิก</h2>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            เมื่อสมาชิกมีเครดิตส่วนเกินจากเจ้าหนี้ — โอนเครดิตนั้นให้สมาชิกคนอื่น เพื่อใช้หักล้างกับบิลในอนาคต
          </p>

          <MockBrowser title="หน้ารายละเอียดสมาชิก — Tab โอนเครดิต">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-gray-500">เครดิตคงเหลือ</span>
                <MockButton green full={false}>โอนเครดิต</MockButton>
              </div>
              <div className="border-t border-gray-100 dark:border-gray-800 pt-2">
                <div className="text-[10px] text-gray-400 mb-1">ประวัติการโอนเครดิต</div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-[11px] text-gray-700 dark:text-gray-300">สมชาย → สมศักดิ์</span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400">ยืนยันแล้ว</span>
                </div>
              </div>
            </div>
          </MockBrowser>

          <div className="mt-3 text-center text-[10px] text-gray-400">↓ Step Wizard — 4 ขั้นตอน</div>

          <div className="mt-2 grid grid-cols-4 gap-1">
            {[
              { icon: "👤", label: "เจ้าหนี้", active: true },
              { icon: "📤", label: "ผู้รับโอน", active: false },
              { icon: "💰", label: "จำนวน", active: false },
              { icon: "🔐", label: "ยืนยัน", active: false },
            ].map((s, i) => (
              <div key={i} className={`rounded-lg p-2 text-center border-2 transition-colors ${s.active ? "border-gray-900 dark:border-white bg-gray-50 dark:bg-gray-800" : "border-gray-100 dark:border-gray-700"}`}>
                <div className="text-lg">{s.icon}</div>
                <div className={`text-[9px] font-medium ${s.active ? "text-gray-900 dark:text-gray-100" : "text-gray-400"}`}>{s.label}</div>
              </div>
            ))}
          </div>

          <div className="space-y-5 mt-6">
            <ScrollReveal delay={1}><Step n={1} title="กด &ldquo;โอนเครดิต&rdquo; จากหน้าโปรไฟล์สมาชิก"><p>{`ปุ่มจะปรากฏเฉพาะเมื่อสมาชิกมีเครดิตส่วนเกิน (balance < 0) จากเจ้าหนี้คนใดคนหนึ่ง`}</p></Step></ScrollReveal>
            <ScrollReveal delay={2}><Step n={2} title="Step 1: เลือกเจ้าหนี้ → Step 2: เลือกผู้รับโอน → Step 3: ระบุจำนวน"><p>Step Wizard 4 ขั้นตอน — เลือกเจ้าหนี้ที่มีเครดิต → เลือกสมาชิกที่จะรับเครดิตนี้ → กรอกจำนวนเงิน (ไม่เกินเครดิตคงเหลือ)</p></Step></ScrollReveal>
            <ScrollReveal delay={3}><Step n={3} title="Step 4: ยืนยันด้วย PIN 6 หลัก"><p>ทบทวนข้อมูล — เจ้าหนี้, ผู้รับโอน, จำนวนเงิน — แล้วกรอก PIN ส่วนตัวเพื่อยืนยันการโอน</p></Step></ScrollReveal>
            <ScrollReveal delay={4}><Step n={4} title="เจ้าหนี้ต้องยืนยันอีกฝั่ง"><p>ระบบต้องการการยืนยันจากทั้งสองฝั่ง: เจ้าของเครดิต (ผู้โอน) และเจ้าหนี้ — เมื่อทั้งคู่ยืนยันแล้ว สถานะเป็น approved และสร้างรายการชำระอัตโนมัติ</p></Step></ScrollReveal>
            <ScrollReveal delay={5}><Step n={5} title="ยกเลิก / ปฏิเสธ"><p>ผู้โอนสามารถยกเลิกคำขอก่อนมีใครยืนยัน / เจ้าหนี้สามารถปฏิเสธคำขอ — สถานะเป็น rejected</p></Step></ScrollReveal>
            <ScrollReveal delay={6}><Tip>ทั้ง 2 ฝั่งยืนยันแล้วระบบจะสร้าง payment อัตโนมัติ — verified=true ทันที</Tip></ScrollReveal>
          </div>
        </Card>
      </ScrollReveal>

      {/* ═══ SECTION 7: ADMIN VERIFY ═══ */}
      <ScrollReveal>
        <Card>
          <div className="flex items-center gap-3 mb-2">
            <IconBox color="bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400"><IconShieldCheck /></IconBox>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">ยืนยันการชำระเงินสด (Admin Verify)</h2>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
            การชำระด้วยเงินสดต้องได้รับการยืนยันจากผู้จ่ายด้วย PIN ส่วนตัว — คนอื่นสามารถช่วย verify ได้ถ้ารู้ PIN
          </p>

          <MockBrowser title="หน้า &ldquo;Verify การชำระ&rdquo;">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg border border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-1.5">
                  <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center text-white text-[8px] font-bold">ส</div>
                  <span className="text-[10px]">→</span>
                  <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center text-white text-[8px] font-bold">ญ</div>
                  <span className="text-[10px] text-gray-700 dark:text-gray-300">สมชาย → สมหญิง</span>
                </div>
                <span className="text-[10px] font-bold">฿200</span>
              </div>
              <div className="flex gap-1.5">
                <MockButton green full={false}>ยืนยัน</MockButton>
                <div className="flex-1 rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 flex items-center justify-center text-[10px] font-semibold text-red-600">ปฏิเสธ</div>
              </div>
              <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg p-2 flex items-center gap-1.5 text-[10px] text-amber-700 dark:text-amber-300">
                <span>🔐</span> ต้องใช้ PIN 6 หลักของสมชาย
              </div>
            </div>
          </MockBrowser>

          <div className="space-y-5 mt-6">
            <ScrollReveal delay={1}><Step n={1} title="ไปที่หน้า &ldquo;Admin Verify&rdquo;"><p>URL: /admin/verify — แสดงรายการเงินสดที่รอตรวจสอบทั้งหมด</p></Step></ScrollReveal>
            <ScrollReveal delay={2}><Step n={2} title="กด &ldquo;ยืนยัน&rdquo; → กรอก PIN 6 หลักของผู้จ่าย"><p>PIN ถูก hash ด้วย SHA-256 ตรวจสอบกับค่าในระบบ — ต้องตรงกันเท่านั้น</p></Step></ScrollReveal>
            <ScrollReveal delay={3}><Step n={3} title="ปฏิเสธการชำระ"><p>กดปุ่มแดง — ลบรายการออกจากระบบ ไม่สามารถกู้คืนได้</p></Step></ScrollReveal>
            <ScrollReveal delay={4}><Tip>ผู้จ่ายต้องตั้ง PIN ก่อนจึงจะ verify ได้ — ไปที่หน้าโปรไฟล์สมาชิก → ตั้ง PIN</Tip></ScrollReveal>
          </div>
        </Card>
      </ScrollReveal>

      {/* ═══ SECTION 8: REPORTS ═══ */}
      <ScrollReveal>
        <Card>
          <div className="flex items-center gap-3 mb-2">
            <IconBox color="bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"><IconChart /></IconBox>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">รายงานและกราฟ</h2>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">ดูภาพรวม — Dashboard พร้อมกราฟแท่งและ Pie Chart</p>
          <div className="space-y-5">
            <ScrollReveal delay={1}><Step n={1} title="ดูที่หน้า Dashboard"><p>ภาพรวมค่าใช้จ่ายและการชำระทั้งหมด</p></Step></ScrollReveal>
            <ScrollReveal delay={2}><Step n={2} title="กราฟ 2 แบบ"><p>กราฟแท่ง = ค่าใช้จ่ายรายวัน | Pie Chart = สัดส่วนค่าใช้จ่ายต่อคน</p></Step></ScrollReveal>
            <ScrollReveal delay={3}><Step n={3} title="สถานะยอดเงินกลาง"><p>ดูยอดค้างชำระแต่ละคน พร้อม progress bar — กดเพื่อดูรายละเอียด</p></Step></ScrollReveal>
            <ScrollReveal delay={4}><Tip>ครบจบในหน้าเดียว — ไม่ต้องสลับไปมา</Tip></ScrollReveal>
          </div>
        </Card>
      </ScrollReveal>

      {/* ═══ SECTION 9: TIPS ═══ */}
      <ScrollReveal>
        <Card>
          <div className="flex items-center gap-3 mb-2">
            <IconBox color="bg-teal-50 dark:bg-teal-900/20 text-teal-600 dark:text-teal-400"><IconStar /></IconBox>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">เทคนิคและข้อควรรู้</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            {[
              { icon: "📱", text: "รองรับ Desktop และมือถือ — Sidebar เป็นแฮมเบอร์เกอร์บนจอเล็ก" },
              { icon: "🌙", text: "Dark Mode — กดปุ่มมุมล่างซ้ายของ Sidebar" },
              { icon: "📋", text: "กดรายการสินค้าเพื่อแก้ไขหรือลบ — อัปเดตยอดรวมอัตโนมัติ" },
              { icon: "🖼️", text: "อัปโหลดรูปโปรไฟล์ให้สมาชิก — เก็บใน Vercel Blob แสดงผลทุกหน้า" },
              { icon: "🔐", text: "หน้า Admin Verify — ยืนยันหรือปฏิเสธการชำระเงินสดด้วย PIN (SHA-256)" },
              { icon: "🔄", text: "เครดิตใช้ข้ามบิลอัตโนมัติ — ไม่ต้องคำนวณเอง" },
              { icon: "✅", text: "ไม่ต้อง verify เอง — ระบบตรวจสอบสลิปก่อนบันทึก ถ้าผ่าน = ยืนยันทันที" },
            ].map((t, i) => (
              <div key={i} className="flex items-start gap-2 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50">
                <span className="text-lg flex-shrink-0">{t.icon}</span>
                <span className="text-gray-600 dark:text-gray-300">{t.text}</span>
              </div>
            ))}
          </div>
        </Card>
      </ScrollReveal>

      <div className="text-center space-y-2 pb-4">
        <p className="text-xs text-gray-400 dark:text-gray-500">CCoF v1.4.0</p>
        <p className="text-xs text-gray-400 dark:text-gray-500">ระบบจัดการหนี้สินระหว่างเพื่อน — Built with Next.js + Google Sheets</p>
      </div>
    </div>
  );
}

/* ═══════════════════════════ Reusable Components ═══════════════════════════ */

function ScrollReveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.unobserve(node); } },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, []);
  return (
    <div ref={ref} className={`animate-on-scroll animate-on-scroll-delay-${delay} ${visible ? "visible" : ""}`}>
      {children}
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <div className="flex-shrink-0 flex items-center justify-center w-7 h-7 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 text-xs font-bold mt-0.5">{n}</div>
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-1">{title}</h3>
        <div className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed space-y-1">{children}</div>
      </div>
    </div>
  );
}

function Tip({ children }: { children: React.ReactNode }) {
  return (
    <div className="inline-flex items-start gap-2 text-xs bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 px-4 py-2.5 rounded-xl border border-amber-200 dark:border-amber-700" style={{ animation: "pulse-glow 2s ease-in-out 1" }}>
      <span className="mt-0.5 flex-shrink-0 text-base">💡</span><span>{children}</span>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md transition-shadow duration-300 p-6">{children}</div>;
}

function IconBox({ color, children }: { color: string; children: React.ReactNode }) {
  return <div className={`flex items-center justify-center w-10 h-10 rounded-xl ${color}`}>{children}</div>;
}

function BalanceBadges() {
  return (
    <div className="flex flex-wrap gap-2 text-xs">
      <span className="inline-flex items-center gap-1.5 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 px-3 py-1.5 rounded-full font-medium"><span className="w-1.5 h-1.5 rounded-full bg-red-500" />{"balance > 0 = ยังเป็นหนี้"}</span>
      <span className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 px-3 py-1.5 rounded-full font-medium"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />{"balance = 0 = ไม่มีหนี้"}</span>
      <span className="inline-flex items-center gap-1.5 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 px-3 py-1.5 rounded-full font-medium"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" />{"balance < 0 = มีเครดิต"}</span>
    </div>
  );
}

function CreditStep({ n, color, children }: { n: number; color: string; children: React.ReactNode }) {
  const bg = color === "red" ? "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400"
    : color === "amber" ? "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
    : "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400";
  return (
    <div className="flex items-start gap-3">
      <span className={`flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full ${bg} text-xs font-bold`}>{n}</span>
      <div>{children}</div>
    </div>
  );
}

/* ═══════════════════════════ Mockup Components ═══════════════════════════ */

function MockBrowser({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden bg-gray-50 dark:bg-gray-950 shadow-sm">
      <div className="flex items-center gap-1.5 px-3 py-2 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800">
        <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
        <span className="ml-2 text-[10px] text-gray-400 dark:text-gray-500 truncate">{title}</span>
      </div>
      <div className="p-3 text-xs">{children}</div>
    </div>
  );
}

function MockButton({ green, full, children }: { green?: boolean; full?: boolean; children: React.ReactNode }) {
  return (
    <div className={`${full ? "w-full" : ""} inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white ${green ? "bg-emerald-500" : "bg-gray-800 dark:bg-gray-200 dark:text-gray-900"}`}>
      {green && <span className="text-base leading-none">+</span>}
      {children}
    </div>
  );
}

function MockInput({ label, value, delay }: { label: string; value: string; delay: number }) {
  return (
    <div>
      <div className="text-[10px] text-gray-400 mb-0.5">{label}</div>
      <div className="h-7 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2 flex items-center text-xs text-gray-700 dark:text-gray-300 relative overflow-hidden">
        <span className="mock-badge-pop" style={{ animationDelay: `${delay}ms`, opacity: 0, animationFillMode: "forwards" }}>{value}</span>
        <span className="ml-0.5 w-0.5 h-3.5 bg-gray-400 mock-cursor-blink" style={{ animationDelay: `${delay + 400}ms` }} />
      </div>
    </div>
  );
}

function MockSelect({ label, value, delay }: { label: string; value: string; delay: number }) {
  return (
    <div>
      <div className="text-[10px] text-gray-400 mb-0.5">{label}</div>
      <div className="h-7 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2 flex items-center justify-between">
        <span className="text-xs text-gray-700 dark:text-gray-300 mock-badge-pop" style={{ animationDelay: `${delay}ms`, opacity: 0, animationFillMode: "forwards" }}>{value}</span>
        <svg className="w-3 h-3 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
      </div>
    </div>
  );
}

function MockAvatarCard({ name, color, delay }: { name: string; color: string; delay: number }) {
  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2 flex items-center gap-2 mock-badge-pop" style={{ animationDelay: `${delay}ms`, opacity: 0, animationFillMode: "forwards" }}>
      <div className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-white text-[10px] font-bold" style={{ backgroundColor: color }}>{name.charAt(0)}</div>
      <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300 truncate">{name}</span>
    </div>
  );
}

function MockAddCard({ delay }: { delay: number }) {
  return (
    <div className="rounded-lg border-2 border-dashed border-gray-200 dark:border-gray-700 p-2 flex items-center justify-center mock-badge-pop" style={{ animationDelay: `${delay}ms`, opacity: 0, animationFillMode: "forwards" }}>
      <span className="text-xl text-gray-300 dark:text-gray-600">+</span>
    </div>
  );
}

function MockItemRow({ name, qty, price, who, delay }: { name: string; qty: string; price: string; who: string; delay: number }) {
  return (
    <div className="flex items-center justify-between py-1 border-b border-gray-50 dark:border-gray-800/50 mock-slide-down" style={{ animationDelay: `${delay}ms`, opacity: 0, animationFillMode: "forwards" }}>
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[11px] text-gray-700 dark:text-gray-300 truncate">{name}</span>
        <span className="text-[10px] text-gray-400">{qty}</span>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <span className="text-[11px] font-medium text-gray-700 dark:text-gray-300">{price}</span>
        <div className="w-5 h-5 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-[9px] font-bold text-gray-500">{who.charAt(0)}</div>
      </div>
    </div>
  );
}

function MockPayerRow({ name, amount, delay, status }: { name: string; amount: string; delay: number; status: "pay" | "pending" }) {
  return (
    <div className="flex items-center justify-between py-1.5 mock-slide-down" style={{ animationDelay: `${delay}ms`, opacity: 0, animationFillMode: "forwards" }}>
      <div className="flex items-center gap-2">
        <div className="w-5 h-5 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center text-[9px] font-bold text-white">{name.charAt(0)}</div>
        <span className="text-[11px] text-gray-700 dark:text-gray-300">{name}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-bold text-gray-800 dark:text-gray-200">{amount}</span>
        {status === "pay" ? (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400">ชำระแล้ว</span>
        ) : (
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900 mock-badge-pop" style={{ animationDelay: `${delay + 300}ms`, opacity: 0, animationFillMode: "forwards" }}>ชำระเงิน</span>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════ Icons ═══════════════════════════ */
function IconUser() { return (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>); }
function IconReceipt() { return (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1Z" /><path d="M8 7h8" /><path d="M8 11h8" /><path d="M8 15h5" /></svg>); }
function IconSearch() { return (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>); }
function IconDollar() { return (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>); }
function IconBalance() { return (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23" /><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" /></svg>); }
function IconChart() { return (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>); }
function IconStar() { return (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>); }
function IconTransfer() { return (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></svg>); }
function IconShieldCheck() { return (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><polyline points="9 12 11 14 15 10" /></svg>); }
