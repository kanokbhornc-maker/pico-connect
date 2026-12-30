// React 18 + Tailwind CSS + Shadcn UI — Pico Connect Demo (Zero Emoticons, Lucide SVG Icons + Nano Banana Graphics)
(function () {
  const { useState, useEffect, useRef, useMemo } = React;
  const html = htm.bind(React.createElement);

  // ==================== CRISP LUCIDE-STYLE SVG ICON LIBRARY (NO EMOTICONS) ====================
  const ICON_PATHS = {
    home: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10",
    map: "M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z M8 2v16 M16 6v16",
    mapPin: "M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z M12 10m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0",
    megaphone: "M3 11l18-5v12L3 14v-3z M11.6 16.8a3 3 0 1 1-5.8-1.6",
    search: "M11 11m-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0 M21 21l-4.35-4.35",
    shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
    shieldCheck: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z M9 12l2 2 4-4",
    phone: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z",
    lock: "M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2z M7 11V7a5 5 0 0 1 10 0v4",
    arrowLeft: "M19 12H5 M12 19l-7-7 7-7",
    arrowRight: "M5 12h14 M12 5l7 7-7 7",
    check: "M20 6L9 17l-5-5",
    checkCircle: "M22 11.08V12a10 10 0 1 1-5.93-9.14 M22 4L12 14.01l-3-3",
    alertTriangle: "M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z M12 9v4 M12 17h.01",
    alertOctagon: "M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86L7.86 2z M12 8v4 M12 16h.01",
    paperclip: "M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48",
    upload: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M17 8l-5-5-5 5 M12 3v12",
    mic: "M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z M19 10v2a7 7 0 0 1-14 0v-2 M12 19v4 M8 23h8",
    square: "M6 6h12v12H6z",
    fileText: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8 M10 9H8",
    fileDown: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M12 18v-6 M9 15l3 3 3-3",
    fileSpreadsheet: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h2 M14 13h2 M8 17h2 M14 17h2",
    printer: "M6 9V2h12v7 M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2 M6 14h12v8H6z",
    mail: "M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z M22 6l-10 7L2 6",
    scale: "M16 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z M2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z M7 21h10 M12 3v18 M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2",
    building: "M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2 M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2 M10 6h4 M10 10h4 M10 14h4 M10 18h4",
    landmark: "M3 22h18 M6 18v-7 M10 18v-7 M14 18v-7 M18 18v-7 M12 2l8 5H4l8-5z",
    bell: "M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9 M13.73 21a2 2 0 0 1-3.46 0",
    bellRing: "M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9 M13.73 21a2 2 0 0 1-3.46 0 M2 8c0-2.2.7-4.3 2-6 M22 8a10 10 0 0 0-2-6",
    calendarClock: "M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5 M16 2v4 M8 2v4 M3 10h5 M16 16m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0 M16 14v2l1.5 1",
    clock: "M12 12m-10 0a10 10 0 1 0 20 0a10 10 0 1 0 -20 0 M12 6v6l4 2",
    userCheck: "M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M8.5 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0 M17 11l2 2 4-4",
    fingerprint: "M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4 M14 13.12c0 2.38 0 6.38-1 8.88 M17.29 21.02c.12-.6.43-2.3.5-3.02 M2 12a10 10 0 0 1 18-6 M2 16h.01 M21.8 16c.2-2 .131-5.354 0-6 M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2 M8.65 22c.21-.66.45-1.32.57-2 M9 6.8a6 6 0 0 1 9 5.2v2",
    refreshCw: "M23 4v6h-6 M1 20v-6h6 M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
    logOut: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9",
    folderOpen: "M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z",
    eye: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0",
    x: "M18 6L6 18 M6 6l12 12",
    chevronDown: "M6 9l6 6 6-6",
    send: "M22 2L11 13 M22 2l-7 20-4-9-9-4 20-7z",
    copy: "M9 9h13v13H9z M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1",
    externalLink: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6 M15 3h6v6 M10 14L21 3",
    clipboardList: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2 M9 2h6v4H9z M9 12h6 M9 16h6",
    listOrdered: "M10 6h11 M10 12h11 M10 18h11 M4 6h1v4 M4 10h2 M6 18H4c0-1 2-2 2-3s-1-1.5-2-1",
    sparkles: "M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z",
    bookOpen: "M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z",
    barChart: "M12 20V10 M18 20V4 M6 20v-4",
    info: "M12 12m-10 0a10 10 0 1 0 20 0a10 10 0 1 0 -20 0 M12 16v-4 M12 8h.01",
    penTool: "M12 19l7-7 3 3-7 7-3-3z M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z M2 2l7.586 7.586",
  };

  function Icon({ name, className = "w-4 h-4" }) {
    const d = ICON_PATHS[name] || ICON_PATHS.info;
    return html`
      <svg className=${className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        ${d.split(" ").reduce((acc, tok) => {
          if (/^[M]/.test(tok) && acc.length) acc.push(tok);
          else if (!acc.length) acc.push(tok);
          else acc[acc.length - 1] += " " + tok;
          return acc;
        }, []).map((seg, i) => html`<path key=${i} d=${seg} />`)}
      </svg>
    `;
  }

  window.UI = { Icon };

  // ==================== CUSTOM OFFICIAL-STYLE APP ICON BADGES FOR 3-CHANNEL e-KYC ====================
  function KycAppIcon({ provider }) {
    if (provider === "paotang") {
      return html`
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#00AEEF] to-[#0066B3] shadow-md flex items-center justify-center text-white">
          <svg className="w-9 h-9" viewBox="0 0 32 32" fill="none">
            <rect x="4" y="8" width="24" height="17" rx="4" stroke="white" strokeWidth="2.4"/>
            <path d="M4 13h24" stroke="white" strokeWidth="2"/>
            <circle cx="22.5" cy="19.5" r="2.2" fill="#FDE047"/>
            <path d="M10 8V6.5A2.5 2.5 0 0 1 12.5 4h7A2.5 2.5 0 0 1 22 6.5V8" stroke="white" strokeWidth="2.2"/>
          </svg>
        </div>
      `;
    }
    if (provider === "thangrat") {
      return html`
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#0D9488] to-[#0F4C81] shadow-md flex items-center justify-center text-white">
          <svg className="w-9 h-9" viewBox="0 0 32 32" fill="none">
            <path d="M16 4L5 10.5h22L16 4z" stroke="white" strokeWidth="2.2" strokeLinejoin="round"/>
            <path d="M8.5 13.5v10M13.5 13.5v10M18.5 13.5v10M23.5 13.5v10" stroke="white" strokeWidth="2.2" strokeLinecap="round"/>
            <path d="M5 26h22" stroke="#A7F3D0" strokeWidth="2.5" strokeLinecap="round"/>
          </svg>
        </div>
      `;
    }
    return html`
      <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#1B365D] to-[#0A1E44] shadow-md flex items-center justify-center text-white border border-amber-300/40">
        <svg className="w-9 h-9" viewBox="0 0 32 32" fill="none">
          <rect x="4" y="6" width="24" height="20" rx="3.5" stroke="white" strokeWidth="2.2"/>
          <circle cx="11.5" cy="14" r="2.7" stroke="#FBBF24" strokeWidth="2"/>
          <path d="M7.5 21.5c.8-2.2 2.4-3.2 4-3.2s3.2 1 4 3.2" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round"/>
          <path d="M18.5 12.5h6M18.5 16.5h6M18.5 20.5h4" stroke="white" strokeWidth="2" strokeLinecap="round"/>
        </svg>
      </div>
    `;
  }

  const KYC_CHANNELS = {
    paotang: {
      id: "paotang",
      name: "เป๋าตัง",
      subtitle: "Paotang Digital ID · ธนาคารกรุงไทย",
      color: "#0077C8",
      sampleNid: "1809900412581",
      sampleName: "นายสมศักดิ์ เป๋าตังยืนยัน",
    },
    thangrat: {
      id: "thangrat",
      name: "ทางรัฐ",
      subtitle: "Thang Rat · สำนักงานพัฒนารัฐบาลดิจิทัล (DGA)",
      color: "#0F766E",
      sampleNid: "1800500821194",
      sampleName: "นางสาวสุพัตรา ทางรัฐยืนยัน",
    },
    thaid: {
      id: "thaid",
      name: "ThaiD",
      subtitle: "กรมการปกครอง · กระทรวงมหาดไทย",
      color: "#1B365D",
      sampleNid: "1100800123456",
      sampleName: "นายสมหมาย ยืนยันสิทธิ์",
    },
  };

  const PRIOR_AGENCY_OPTIONS = [
    "สถานีตำรวจ / ตำรวจไซเบอร์ (AOC 1441)",
    "สำนักงานอัยการคุ้มครองสิทธิฯ (สคช.)",
    "ศูนย์ดำรงธรรมจังหวัด",
    "สำนักงานคณะกรรมการคุ้มครองผู้บริโภค (สคบ.)",
    "สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.)",
    "ธนาคารแห่งประเทศไทย / ศคง. 1213",
    "ยังไม่เคยร้องเรียนหน่วยงานอื่น",
  ];

  const PRIOR_STAGE_OPTIONS = [
    "",
    "ลงบันทึกประจำวัน / แจ้งความออนไลน์แล้ว",
    "อยู่ระหว่างพนักงานสอบสวนรวบรวมพยานหลักฐาน",
    "อยู่ระหว่างการไกล่เกลี่ยข้อพิพาท",
    "ส่งเรื่องแล้ว รอผลการพิจารณาจากหน่วยงาน",
    "ได้รับคำแนะนำให้มาร้องเรียนเพิ่มเติมต่อ สศค.",
    "อื่นๆ",
  ];

  const CIRCUMSTANCE_OPTIONS = [
    "",
    "ถูกหักค่าธรรมเนียม/เงินต้นล่วงหน้าก่อนรับเงินจริง",
    "ถูกบังคับสมัครบริการเสริม/ค่าขยายเวลาเพื่อหลีกเลี่ยงเพดานดอกเบี้ย",
    "ปล่อยกู้ผ่านแอปพลิเคชัน/ไลน์ นอกเขตจังหวัดที่ได้รับอนุญาต",
    "ถูกทวงถามหนี้ถี่ผิดปกติ ข่มขู่ หรือโทรหาบุคคลที่สาม/ที่ทำงาน",
    "ผู้ให้กู้ขอสิทธิ์เข้าถึงสมุดโทรศัพท์ รูปภาพ หรือพิกัดในมือถือเกินจำเป็น",
    "ไม่ได้รับคู่ฉบับสัญญา ใบแจ้งหนี้ หรือใบเสร็จรับเงิน",
    "แอบอ้างชื่อหรือเลขที่ใบอนุญาตของผู้ประกอบการพิโกไฟแนนซ์รายอื่น",
    "อื่นๆ (ระบุในรายละเอียดเหตุการณ์ด้านล่าง)",
  ];

  const LICENSE_STATUS = {
    active: { text: "ได้รับอนุญาต (เปิดดำเนินการ)", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    suspended: { text: "ถูกสั่งพัก / ระงับชั่วคราว", cls: "bg-amber-50 text-amber-700 border-amber-200" },
    revoked: { text: "ถูกเพิกถอนใบอนุญาต", cls: "bg-red-50 text-red-700 border-red-200" },
    closed: { text: "เลิกกิจการแล้ว", cls: "bg-slate-100 text-slate-600 border-slate-200" },
  };

  const AGENCY_DIRECTORY = {
    police: {
      name: "ตำรวจไซเบอร์ (บช.สอท.) / สถานีตำรวจท้องที่",
      scope: "แจ้งความดำเนินคดีอาญา กรณีแอปเงินกู้เถื่อน แอบอ้างใบอนุญาต ฉ้อโกง ข่มขู่ทวงหนี้ หรือเรียกดอกเบี้ยเกินอัตราที่กฎหมายกำหนด",
      hotline: "สายด่วน AOC 1441 (ตลอด 24 ชม.) หรือ 191",
      website: "https://thaipoliceonline.go.th",
      websiteLabel: "ระบบรับแจ้งความออนไลน์ สำนักงานตำรวจแห่งชาติ (thaipoliceonline.go.th)",
      address: "กองบัญชาการตำรวจสืบสวนสอบสวนอาชญากรรมทางเทคโนโลยี (บช.สอท.) เมืองทองธานี จ.นนทบุรี หรือสถานีตำรวจภูธร/นครบาลใกล้บ้าน",
      mapQuery: "กองบัญชาการตำรวจสืบสวนสอบสวนอาชญากรรมทางเทคโนโลยี เมืองทองธานี",
      icon: "shield",
      accent: "bg-blue-50 border-blue-200 text-blue-800 hover:bg-blue-100",
    },
    prosecutor: {
      name: "สำนักงานคุ้มครองสิทธิและช่วยเหลือทางกฎหมายแก่ประชาชน (สคช.) สำนักงานอัยการสูงสุด",
      scope: "ขอรับคำปรึกษาทางกฎหมาย การไกล่เกลี่ยประนอมข้อพิพาทหนี้สิน และการช่วยเหลือทางอรรถคดีแก่ประชาชน",
      hotline: "สายด่วนอัยการ 1157",
      email: "lawaid@ago.go.th",
      emailSubjectHint: "Pico Finance",
      website: "https://www.ago.go.th",
      websiteLabel: "สำนักงานอัยการสูงสุด / สคช. (www.ago.go.th)",
      address: "ศูนย์ราชการเฉลิมพระเกียรติฯ อาคารราชบุรีดิเรกฤทธิ์ (อาคาร A) ถ.แจ้งวัฒนะ เขตหลักสี่ กรุงเทพฯ 10210 และสำนักงานอัยการคุ้มครองสิทธิฯ ประจำทุกจังหวัด",
      mapQuery: "สำนักงานคุ้มครองสิทธิและช่วยเหลือทางกฎหมายแก่ประชาชน สำนักงานอัยการสูงสุด แจ้งวัฒนะ",
      icon: "scale",
      accent: "bg-indigo-50 border-indigo-200 text-indigo-800 hover:bg-indigo-100",
    },
    damrong: {
      name: "ศูนย์ดำรงธรรมกระทรวงมหาดไทย / ศูนย์ดำรงธรรมจังหวัด",
      scope: "ร้องเรียนขอความเป็นธรรม ประสานงานแก้ไขปัญหาหนี้นอกระบบ/หนี้พิโกไฟแนนซ์ และการไกล่เกลี่ยในระดับจังหวัดและอำเภอ",
      hotline: "สายด่วนศูนย์ดำรงธรรม 1567 (ตลอด 24 ชม.)",
      website: "https://www.damrongdhama.moi.go.th",
      websiteLabel: "ศูนย์ดำรงธรรม กระทรวงมหาดไทย (damrongdhama.moi.go.th)",
      address: "ศาลากลางจังหวัดทุกจังหวัด และที่ว่าการอำเภอทุกอำเภอทั่วประเทศ",
      mapQuery: "ศาลากลางจังหวัด ศูนย์ดำรงธรรม",
      icon: "landmark",
      accent: "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100",
    },
    pdpc: {
      name: "สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส. / PDPC)",
      scope: "ร้องเรียนกรณีละเมิดข้อมูลส่วนบุคคล (PDPA) เช่น การนำข้อมูลบัตรประชาชน เบอร์โทร หรือรายชื่อผู้ติดต่อลูกหนี้ไปเปิดเผย ประจาน หรือใช้โดยไม่ได้รับความยินยอม",
      hotline: "โทร 02-114-8504 หรือ ศูนย์เฝ้าระวังการละเมิดข้อมูลส่วนบุคคล (PDPC Eagle Eye)",
      website: "https://www.pdpc.or.th",
      websiteLabel: "สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล สคส. (www.pdpc.or.th)",
      address: "120 หมู่ 3 ชั้น 7 อาคารรัฐประศาสนภักดี (อาคาร B) ศูนย์ราชการเฉลิมพระเกียรติฯ ถ.แจ้งวัฒนะ แขวงทุ่งสองห้อง เขตหลักสี่ กรุงเทพฯ 10210",
      mapQuery: "สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล ศูนย์ราชการ แจ้งวัฒนะ อาคาร B",
      icon: "lock",
      accent: "bg-violet-50 border-violet-200 text-violet-800 hover:bg-violet-100",
    },
  };

  function getThaiNowTimestamp() {
    const now = new Date();
    const beYear = now.getFullYear() + 543;
    const pad = n => String(n).padStart(2, "0");
    return `${beYear}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  }

  // ==================== LANDING PAGE (1359.GO.TH MODERNIZED WITH SHADCN + NANO BANANA) ====================
  function LandingPage({ onEnterApp }) {
    const serviceCards = [
      { title: "สินเชื่อรายย่อยระดับจังหวัดภายใต้การกำกับ", desc: "ตรวจสอบรายชื่อผู้ประกอบการพิโกไฟแนนซ์และพิโกพลัส 77 จังหวัด", icon: "building", action: () => onEnterApp("home") },
      { title: "หนี้นอกระบบ", desc: "แนวทางการแก้ไขปัญหาหนี้นอกระบบและช่องทางไกล่เกลี่ย", icon: "scale", action: () => onEnterApp("tracking") },
      { title: "การกู้ยืมเงินที่เป็นการฉ้อโกง (แชร์ลูกโซ่)", desc: "แจ้งเบาะแสและตรวจสอบช่องทางประสานงานหน่วยงานบังคับใช้กฎหมาย", icon: "alertTriangle", action: () => onEnterApp("complaint") },
      { title: "สถาบันการเงินประชาชน", desc: "ข้อมูลการส่งเสริมและกำกับดูแลสถาบันการเงินชุมชน", icon: "landmark", action: () => onEnterApp("home") },
    ];

    return html`
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <!-- Top Utility Bar -->
        <div className="bg-brand-800 text-blue-100 text-xs py-2 px-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>สำนักงานเศรษฐกิจการคลัง (สศค.) กระทรวงการคลัง · กองนโยบายพัฒนาระบบการเงินภาคประชาชน (กพช.)</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <${Icon} name="phone" className="w-3.5 h-3.5" /> โทรสายด่วน 1359 · 0-2169-7127 ถึง 36
            </span>
          </div>
        </div>

        <!-- Navbar -->
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
          <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 cursor-pointer" onClick=${() => onEnterApp("home")}>
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-600 to-brand-500 text-white flex items-center justify-center shadow-sm">
                <${Icon} name="shieldCheck" className="w-6 h-6" />
              </div>
              <div>
                <div className="font-bold text-base text-brand-700 leading-tight">ศูนย์แจ้งการเงินนอกระบบ (1359)</div>
                <div className="text-xs text-slate-500">สำนักงานเศรษฐกิจการคลัง · Pico Connect Demo</div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <a
                href="tel:1359"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-bold shadow-sm transition"
              >
                <${Icon} name="phone" className="w-4 h-4" />
                CALL CENTER 1359
              </a>
              <button
                type="button"
                onClick=${() => onEnterApp("home")}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold shadow-sm transition"
              >
                <${Icon} name="megaphone" className="w-4 h-4" />
                ร้องเรียนสินเชื่อ พิโกไฟแนนซ์
              </button>
            </div>
          </div>
        </header>

        <!-- Hero Section with Nano Banana Graphic -->
        <section className="bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500 text-white pt-10 pb-20 px-4">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-semibold">
                <${Icon} name="sparkles" className="w-3.5 h-3.5 text-amber-300" />
                ระบบต้นแบบรับเรื่องร้องทุกข์และกำกับดูแลสินเชื่อพิโกไฟแนนซ์ (Demo)
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-snug">
                ศูนย์แจ้งการเงินนอกระบบ<br />สำนักงานเศรษฐกิจการคลัง โทรสายด่วน 1359
              </h1>
              <p className="text-sm sm:text-base text-blue-100 max-w-2xl leading-relaxed">
                ตรวจสอบทะเบียนผู้ประกอบธุรกิจสินเชื่อพิโกไฟแนนซ์ที่ได้รับอนุญาตทั่วประเทศ 77 จังหวัด แจ้งเรื่องร้องเรียนพร้อมแนบหลักฐานออนไลน์ และติดตามความคืบหน้าได้ในที่เดียว
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  onClick=${() => onEnterApp("complaint")}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow-md transition"
                >
                  <${Icon} name="megaphone" className="w-4 h-4" />
                  แจ้งเรื่องร้องเรียนพิโกไฟแนนซ์
                </button>
                <button
                  onClick=${() => onEnterApp("home")}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-brand-700 hover:bg-blue-50 font-bold text-sm shadow-md transition"
                >
                  <${Icon} name="map" className="w-4 h-4" />
                  ตรวจสอบรายชื่อผู้ได้รับอนุญาต (77 จังหวัด)
                </button>
                <button
                  onClick=${() => onEnterApp("officer")}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/30 text-white font-semibold text-sm transition"
                >
                  <${Icon} name="shield" className="w-4 h-4" />
                  สำหรับเจ้าหน้าที่ สศค.
                </button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-white/20 shadow-2xl bg-white/10 backdrop-blur-xs">
                <img src="/hero-fpo.jpg" alt="Pico Connect Financial Protection" className="w-full h-auto object-cover" />
              </div>
            </div>
          </div>
        </section>

        <!-- 4 Overlapping White Service Cards -->
        <section className="max-w-7xl mx-auto px-4 -mt-12 w-full">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            ${serviceCards.map(c => html`
              <button
                key=${c.title}
                type="button"
                onClick=${c.action}
                className="bg-white rounded-2xl border border-slate-200 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition p-5 text-left flex flex-col justify-between"
              >
                <div>
                  <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-3.5 border border-brand-100">
                    <${Icon} name=${c.icon} className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm leading-snug">${c.title}</h3>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">${c.desc}</p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-600">
                  เข้าใช้งาน <${Icon} name="arrowRight" className="w-3.5 h-3.5" />
                </div>
              </button>
            `)}
          </div>
        </section>

        <!-- Statistics & Feature Showcase -->
        <section className="max-w-7xl mx-auto px-4 py-12 w-full space-y-8">
          <div className="grid md:grid-cols-3 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500">ข้อมูลสถิติผู้ประกอบการพิโกไฟแนนซ์</span>
                <${Icon} name="barChart" className="w-4 h-4 text-brand-600" />
              </div>
              <div className="text-3xl font-bold text-brand-700">1,200+</div>
              <p className="text-xs text-slate-500 mt-1">ผู้ได้รับอนุญาตประกอบธุรกิจสินเชื่อพิโกไฟแนนซ์ครอบคลุม 77 จังหวัดทั่วประเทศ</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500">เพดานอัตราดอกเบี้ยและค่าธรรมเนียมรวม</span>
                <${Icon} name="shieldCheck" className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-3xl font-bold text-emerald-700">ไม่เกิน 36% / ปี</div>
              <p className="text-xs text-slate-500 mt-1">ลดต้นลดดอก (Effective Rate) รวมค่าปรับ ค่าบริการ และค่าธรรมเนียมทุกประเภท</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500">จังหวัดนำร่องโครงการ</span>
                <${Icon} name="mapPin" className="w-4 h-4 text-red-600" />
              </div>
              <div className="text-3xl font-bold text-slate-900">นครศรีธรรมราช</div>
              <p className="text-xs text-slate-500 mt-1">นำร่องระบบรับเรื่องร้องทุกข์และเชื่อมโยงข้อมูลกำกับดูแลส่วนภูมิภาค</p>
            </div>
          </div>

          <!-- Related Laws -->
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <${Icon} name="bookOpen" className="w-5 h-5 text-brand-600" />
              กฎหมายและประกาศที่เกี่ยวข้อง
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-brand-700 mb-1">ประกาศกระทรวงการคลัง</div>
                <div className="text-slate-600">เรื่อง กิจการที่ต้องขออนุญาตตามข้อ 5 แห่งประกาศของคณะปฏิวัติ ฉบับที่ 58 (พิโกไฟแนนซ์)</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-brand-700 mb-1">พ.ร.บ. การทวงถามหนี้ พ.ศ. 2558</div>
                <div className="text-slate-600">คุ้มครองลูกหนี้จากการข่มขู่ ประจาน หรือทวงถามหนี้ที่ไม่เป็นธรรม</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-brand-700 mb-1">พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA)</div>
                <div className="text-slate-600">ป้องกันการเข้าถึงหรือเปิดเผยข้อมูลส่วนบุคคลและรายชื่อผู้ติดต่อโดยมิชอบ</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-brand-700 mb-1">พ.ร.บ. ห้ามเรียกดอกเบี้ยเกินอัตรา</div>
                <div className="text-slate-600">กำหนดโทษทางอาญาสำหรับการเรียกดอกเบี้ยเกินกว่าอัตราที่กฎหมายกำหนด</div>
              </div>
            </div>
          </div>
        </section>

        <footer className="mt-auto bg-brand-900 text-blue-200 text-xs py-6 px-4">
          <div className="max-w-7xl mx-auto flex flex-wrap justify-between gap-4">
            <div>
              <b className="text-white">ศูนย์แจ้งการเงินนอกระบบ (1359) · Pico Connect Demo</b><br />
              สำนักงานเศรษฐกิจการคลัง (สศค.) กระทรวงการคลัง · ถนนพระรามที่ 6 แขวงพญาไท เขตพญาไท กรุงเทพฯ 10400
            </div>
            <div className="sm:text-right">
              สายด่วน <b className="text-white">1359</b> · โทร 0-2169-7127 ถึง 36<br />
              ข้อมูลผู้ประกอบการในระบบต้นแบบเป็นข้อมูลตัวอย่างเพื่อการสาธิต
            </div>
          </div>
        </footer>
      </div>
    `;
  }

  // ==================== CITIZEN PORTAL (77-PROVINCE MAP, PILOT = นครศรีธรรมราช) ====================
  function CitizenPortal({ provinces, lastUpdated, onOpenComplaint, onOpenTracking }) {
    const [selectedProvinceId, setSelectedProvinceId] = useState("nakhon-si-thammarat");
    const [statusFilter, setStatusFilter] = useState("active");
    const [searchQ, setSearchQ] = useState("");
    const [operators, setOperators] = useState([]);
    const [loading, setLoading] = useState(false);

    const svgRef = useRef(null);
    const tipRef = useRef(null);

    const selectedProvObj = provinces.find(p => p.id === selectedProvinceId);
    const headingTitle = selectedProvinceId === "all"
      ? "ผู้ประกอบการที่ได้รับอนุญาต · ทุกจังหวัดทั่วประเทศ"
      : `ผู้ประกอบการที่ได้รับอนุญาต · จังหวัด${selectedProvObj ? selectedProvObj.name : "นครศรีธรรมราช"}`;

    useEffect(() => {
      if (svgRef.current && provinces.length && typeof window.renderRealisticThailandMap === "function") {
        window.renderRealisticThailandMap(svgRef.current, tipRef.current, provinces, selectedProvinceId, (pid) => setSelectedProvinceId(pid));
      }
    }, [provinces, selectedProvinceId]);

    useEffect(() => {
      let active = true;
      async function load() {
        setLoading(true);
        try {
          const params = new URLSearchParams({ province_id: selectedProvinceId, status: statusFilter, q: searchQ.trim() });
          const res = await fetch(`/api/public/operators?${params.toString()}`);
          const data = await res.json();
          if (active) setOperators(data.operators || []);
        } finally {
          if (active) setLoading(false);
        }
      }
      load();
      return () => { active = false; };
    }, [selectedProvinceId, statusFilter, searchQ]);

    const quickChips = [
      { id: "nakhon-si-thammarat", label: "นครศรีธรรมราช (นำร่อง)", pilot: true },
      { id: "nakhon-ratchasima", label: "นครราชสีมา" },
      { id: "bangkok", label: "กรุงเทพมหานคร" },
      { id: "chiang-mai", label: "เชียงใหม่" },
      { id: "sisaket", label: "ศรีสะเกษ" },
      { id: "all", label: "ทุกจังหวัดทั่วประเทศ" },
    ];

    const statusTabs = [
      { id: "active", label: "เปิดดำเนินการ" },
      { id: "suspended", label: "ถูกสั่งพัก/ระงับ" },
      { id: "revoked", label: "ถูกเพิกถอน" },
      { id: "closed", label: "เลิกกิจการแล้ว" },
      { id: "all", label: "ทั้งหมด" },
    ];

    return html`
      <div className="grid lg:grid-cols-12 gap-5">
        <!-- Left: 77-Province Thailand Map -->
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-1.5">
            <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <${Icon} name="mapPin" className="w-4 h-4 text-brand-600" />
              เลือกจังหวัดของคุณ
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-xs font-semibold">77 จังหวัด</span>
          </div>
          <p className="text-xs text-slate-500 mb-3">
            พิโกไฟแนนซ์เป็นสินเชื่อระดับจังหวัด กดจุดจังหวัดบนแผนที่เพื่อตรวจสอบรายชื่อผู้ได้รับอนุญาต
          </p>

          <div className="relative bg-slate-50 rounded-xl border border-slate-200 p-3">
            <div ref=${tipRef} className="map-tooltip"></div>
            <svg ref=${svgRef} id="thailand-dot-map" className="map-svg" viewBox="0 0 320 540" aria-label="แผนที่ประเทศไทย 77 จังหวัด"></svg>
            <div className="flex items-center justify-center gap-4 text-[11px] text-slate-600 mt-2">
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#3256A9]"></span> 77 จังหวัด</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-brand-600 ring-2 ring-amber-400"></span> นำร่อง</span>
              <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-700"></span> เลือกอยู่</span>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-500">จังหวัดที่เลือกอยู่</span>
              <span id="selected-province-pill" className="px-2.5 py-0.5 rounded-full bg-brand-600 text-white font-semibold">
                ${selectedProvinceId === "all" ? "ทุกจังหวัด" : (selectedProvObj ? selectedProvObj.name : "นครศรีธรรมราช")}
              </span>
            </div>
          </div>

          <div className="mt-4">
            <div className="text-xs font-semibold text-slate-600 mb-2">จังหวัดนำร่องและจังหวัดยอดนิยม</div>
            <div className="flex flex-wrap gap-1.5">
              ${quickChips.map(c => html`
                <button
                  key=${c.id}
                  type="button"
                  onClick=${() => setSelectedProvinceId(c.id)}
                  className=${`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${selectedProvinceId === c.id ? "bg-brand-600 text-white border-brand-600 shadow-xs" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`}
                >
                  ${c.label}
                </button>
              `)}
            </div>
          </div>
        </div>

        <!-- Center: Licensed Operators Directory -->
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200">
            <h2 id="dir-heading-title" className="font-bold text-brand-700 text-sm sm:text-base">${headingTitle}</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-xs font-bold shrink-0">${operators.length} ราย</span>
          </div>

          <div className="space-y-3 mb-4">
            <div className="relative">
              <input
                type="text"
                value=${searchQ}
                onInput=${e => setSearchQ(e.target.value)}
                placeholder="ค้นหาชื่อนิติบุคคล, อำเภอ, จังหวัด หรือเลขที่ใบอนุญาต (เช่น พก.80)..."
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <span className="absolute left-3 top-2.5 text-slate-400"><${Icon} name="search" className="w-4 h-4" /></span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              ${statusTabs.map(t => html`
                <button
                  key=${t.id}
                  type="button"
                  onClick=${() => setStatusFilter(t.id)}
                  className=${`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${statusFilter === t.id ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"}`}
                >
                  ${t.label}
                </button>
              `)}
            </div>
          </div>

          <div className="space-y-2.5 flex-1 max-h-[540px] overflow-y-auto pr-1">
            ${loading
              ? html`<div className="text-center py-10 text-sm text-slate-400">กำลังโหลดรายชื่อผู้ประกอบการ...</div>`
              : operators.length === 0
                ? html`<div className="text-center py-10 text-sm text-slate-400">ไม่พบผู้ประกอบการตามเงื่อนไขที่เลือก</div>`
                : operators.map(op => {
                  const st = LICENSE_STATUS[op.license_status] || { text: op.license_status, cls: "bg-slate-100 text-slate-600 border-slate-200" };
                  return html`
                    <div key=${op.id} className="p-3.5 rounded-xl border border-slate-200 hover:border-brand-300 bg-white transition">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-slate-900 text-sm">${op.name}</div>
                          <div className="text-xs text-slate-500 mt-0.5">${op.license_type} · ${op.license_no} · ${op.district} จังหวัด${op.province_name}</div>
                        </div>
                        <span className=${`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${st.cls}`}>${st.text}</span>
                      </div>
                      <div className="text-xs text-slate-600 mt-2">${op.address}</div>
                      <div className="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <span className="text-xs text-slate-500">โทร: ${op.phone || "-"}</span>
                        <button
                          type="button"
                          onClick=${() => onOpenComplaint({ provinceId: op.province_id, operatorId: op.id })}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition"
                        >
                          <${Icon} name="megaphone" className="w-3.5 h-3.5" /> ร้องเรียนรายนี้
                        </button>
                      </div>
                    </div>
                  `;
                })}
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap justify-between gap-2 text-[11px] text-slate-400">
            <span>แสดงเฉพาะสถานะใบอนุญาตทางการตามทะเบียน 1359.go.th</span>
            <span>อัปเดตล่าสุด: ${lastUpdated || "-"}</span>
          </div>
        </div>

        <!-- Right: Prominent Complaint CTA Panel -->
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="rounded-xl overflow-hidden border border-slate-200">
              <img src="/feature-complaint.jpg" alt="Online Complaint Filing" className="w-full h-32 object-cover" />
            </div>

            <button
              type="button"
              onClick=${() => onOpenComplaint({ provinceId: selectedProvinceId })}
              className="w-full py-3.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition"
            >
              <${Icon} name="megaphone" className="w-5 h-5" />
              กดแจ้งเรื่องร้องเรียน
            </button>

            <div>
              <div className="font-bold text-xs text-slate-900 mb-2">ร้องเรียนได้เรื่องอะไรบ้าง</div>
              <div className="grid grid-cols-2 gap-1.5">
                ${[
                  ["out_of_area", "นอกเขตจังหวัด"],
                  ["over_limit", "เกินวงเงิน"],
                  ["hidden_fee", "ค่าธรรมเนียมแฝง"],
                  ["over_interest", "ดอกเบี้ยเกิน 36%"],
                  ["illegal_collection", "ทวงหนี้ไม่เหมาะสม"],
                  ["impersonation", "แอบอ้างบริษัท"],
                ].map(([id, lbl]) => html`
                  <button
                    key=${id}
                    type="button"
                    onClick=${() => onOpenComplaint({ issue: id, provinceId: selectedProvinceId })}
                    className="px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-brand-50 hover:border-brand-300 text-xs font-medium text-slate-700 transition text-center"
                  >
                    ${lbl}
                  </button>
                `)}
              </div>
            </div>

            <button
              type="button"
              onClick=${onOpenTracking}
              className="w-full py-2.5 px-3 rounded-xl border border-brand-600 text-brand-700 hover:bg-brand-50 font-semibold text-xs flex items-center justify-center gap-2 transition"
            >
              <${Icon} name="search" className="w-4 h-4" />
              ติดตามสถานะคำร้องเดิม
            </button>

            <div className="p-3.5 rounded-xl bg-brand-50 border border-brand-100 text-xs text-brand-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <${Icon} name="shieldCheck" className="w-4 h-4 text-brand-600" />
                สิทธิผู้กู้พิโกไฟแนนซ์ (1359)
              </div>
              <div>• ดอกเบี้ย+ค่าธรรมเนียม+ค่าปรับรวมไม่เกิน <b>36% ต่อปี</b></div>
              <div>• พิโกไฟแนนซ์ไม่เกิน 50,000 บาท / พิโกพลัสไม่เกิน 100,000 บาท</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== GUIDED COMPLAINT VIEW (MULTI-SELECT, PRIOR AGENCIES, 3-ICON KYC, STT, DOC SIGN-OFF) ====================
  function ComplaintView({ provinces, issues, initialOpts, showToast, onBack, onSubmitted }) {
    const [selectedIssues, setSelectedIssues] = useState(() => initialOpts?.issue ? [initialOpts.issue] : ["over_interest"]);
    const [issueDropdownOpen, setIssueDropdownOpen] = useState(false);
    const [issueCustom, setIssueCustom] = useState("");
    const [provinceId, setProvinceId] = useState(() => (initialOpts?.provinceId && initialOpts.provinceId !== "all") ? initialOpts.provinceId : "nakhon-si-thammarat");
    const [operators, setOperators] = useState([]);
    const [operatorVal, setOperatorVal] = useState(() => initialOpts?.operatorId ? String(initialOpts.operatorId) : "");
    const [customOpName, setCustomOpName] = useState("");
    const [circumstance, setCircumstance] = useState("");
    const [description, setDescription] = useState("");

    // Prior agency reports (NEW requirement)
    const [priorAgencies, setPriorAgencies] = useState([]);
    const [priorStage, setPriorStage] = useState("");
    const [priorStageNote, setPriorStageNote] = useState("");

    // Evidence uploads
    const [checklistTarget, setChecklistTarget] = useState("");
    const [uploadedFiles, setUploadedFiles] = useState([]);
    const fileInputRef = useRef(null);

    // Identity & 3-Icon e-KYC
    const [kyc, setKyc] = useState({ verified: false, provider: "manual", provider_label: "", ref: "", full_name: "", national_id: "" });
    const [kycModalOpen, setKycModalOpen] = useState(false);
    const [kycStepProvider, setKycStepProvider] = useState(null);
    const [kycNidInput, setKycNidInput] = useState("");
    const [kycNameInput, setKycNameInput] = useState("");

    const [nameVal, setNameVal] = useState("");
    const [nidVal, setNidVal] = useState("");
    const [phoneVal, setPhoneVal] = useState("");
    const [addrVal, setAddrVal] = useState("");
    const [workAddrVal, setWorkAddrVal] = useState("");

    // Speech-to-Text
    const [sttListening, setSttListening] = useState(false);
    const [sttStatus, setSttStatus] = useState("รองรับการพิมพ์ด้วยเสียงภาษาไทย (Speech-to-Text) และสามารถพิมพ์แก้ไขคำที่แปลงจากเสียงได้ทันทีหากจับเสียงคลาดเคลื่อน");
    const sttRef = useRef(null);

    // Document Summary + Sign-Off + PDPA Modal
    const [summaryPayload, setSummaryPayload] = useState(null);
    const [pdpaConsent, setPdpaConsent] = useState(false);
    const [truthChecked, setTruthChecked] = useState(false);
    const [signoffName, setSignoffName] = useState("");
    const [liveTs, setLiveTs] = useState(getThaiNowTimestamp());
    const [submitting, setSubmitting] = useState(false);

    const dropdownRef = useRef(null);
    useEffect(() => {
      function onDocClick(e) {
        if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
          setIssueDropdownOpen(false);
        }
      }
      document.addEventListener("mousedown", onDocClick);
      return () => document.removeEventListener("mousedown", onDocClick);
    }, []);

    useEffect(() => {
      if (!summaryPayload) return;
      const timer = setInterval(() => setLiveTs(getThaiNowTimestamp()), 1000);
      return () => clearInterval(timer);
    }, [summaryPayload]);

    useEffect(() => {
      let active = true;
      async function loadOps() {
        const res = await fetch(`/api/public/operators?province_id=${encodeURIComponent(provinceId)}&status=all`);
        const data = await res.json();
        if (!active) return;
        const list = data.operators || [];
        setOperators(list);
        if (initialOpts?.operatorId && list.some(o => String(o.id) === String(initialOpts.operatorId))) {
          setOperatorVal(String(initialOpts.operatorId));
        } else if (list.length > 0) {
          setOperatorVal(String(list[0].id));
        } else {
          setOperatorVal("custom");
        }
      }
      loadOps();
      return () => { active = false; };
    }, [provinceId]);

    const sortedProvs = useMemo(() => [...provinces].sort((a, b) => a.name.localeCompare(b.name, "th")), [provinces]);

    const selectedIssueObjs = useMemo(() => {
      return selectedIssues.map(id => issues.find(i => i.id === id)).filter(Boolean);
    }, [selectedIssues, issues]);

    const mergedGuidelines = useMemo(() => {
      const set = new Set();
      selectedIssueObjs.forEach(i => (i.guidelines || []).forEach(g => set.add(g)));
      // Ensure police report & supporting evidence are always available
      set.add("ใบแจ้งความ / บันทึกประจำวัน");
      set.add("หลักฐานประกอบการแจ้งความ");
      set.add("บทสนทนาในไลน์ (LINE Chat)");
      return Array.from(set);
    }, [selectedIssueObjs]);

    useEffect(() => {
      if (mergedGuidelines.length && !mergedGuidelines.includes(checklistTarget)) {
        setChecklistTarget(mergedGuidelines[0]);
      }
    }, [mergedGuidelines]);

    function toggleIssue(id) {
      setSelectedIssues(prev => {
        if (prev.includes(id)) {
          if (prev.length === 1) {
            showToast("ต้องเลือกประเด็นร้องเรียนอย่างน้อย 1 ประเด็น");
            return prev;
          }
          return prev.filter(x => x !== id);
        }
        return [...prev, id];
      });
    }

    function togglePriorAgency(label) {
      setPriorAgencies(prev => {
        if (label === "ยังไม่เคยร้องเรียนหน่วยงานอื่น") {
          return prev.includes(label) ? [] : [label];
        }
        const cleaned = prev.filter(x => x !== "ยังไม่เคยร้องเรียนหน่วยงานอื่น");
        return cleaned.includes(label) ? cleaned.filter(x => x !== label) : [...cleaned, label];
      });
    }

    function insertNumberedTemplate() {
      const lines = selectedIssueObjs.map((iss, idx) => {
        const lbl = iss.id === "other" && issueCustom ? `อื่นๆ (${issueCustom})` : iss.label;
        return `${idx + 1}. ประเด็น${lbl}: `;
      });
      setDescription(prev => (prev.trim() ? prev.trim() + "\n" + lines.join("\n") : lines.join("\n")));
    }

    function handleFiles(fileList) {
      const target = checklistTarget || mergedGuidelines[0] || "หลักฐานประกอบ";
      Array.from(fileList).forEach(file => {
        if (file.size > 8 * 1024 * 1024) {
          showToast(`ไฟล์ ${file.name} มีขนาดเกิน 8 MB`);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          setUploadedFiles(prev => [...prev, {
            checklist_item: target,
            name: file.name,
            type: file.type || "application/octet-stream",
            size: file.size,
            data_base64: reader.result,
          }]);
          showToast(`แนบไฟล์ "${file.name}" เรียบร้อย`);
        };
        reader.readAsDataURL(file);
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
    }

    function toggleSpeechToText() {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRec) {
        setSttStatus("เบราว์เซอร์นี้ไม่รองรับ Web Speech API (แนะนำ Chrome / Edge / Safari) — ท่านสามารถพิมพ์รายละเอียดในช่องด้านบนได้ตามปกติ");
        showToast("เบราว์เซอร์นี้ไม่รองรับการแปลงเสียงเป็นข้อความ");
        return;
      }
      if (sttListening && sttRef.current) {
        sttRef.current.stop();
        return;
      }
      const rec = new SpeechRec();
      rec.lang = "th-TH";
      rec.continuous = true;
      rec.interimResults = true;
      sttRef.current = rec;
      const baseText = description ? (description.endsWith(" ") || description.endsWith("\n") ? description : description + " ") : "";

      rec.onstart = () => {
        setSttListening(true);
        setSttStatus("กำลังบันทึกเสียงและแปลงเป็นข้อความภาษาไทย... เมื่อพูดเสร็จสามารถพิมพ์แก้ไขคำที่แปลผิดได้ทันที");
      };
      rec.onresult = (event) => {
        let finalT = "";
        let interimT = "";
        for (let i = 0; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalT += piece;
          else interimT += piece;
        }
        setDescription(baseText + finalT + interimT);
      };
      rec.onerror = (e) => {
        setSttStatus(`ไม่สามารถรับเสียงได้ (${e.error}) — ท่านสามารถพิมพ์แก้ไขรายละเอียดได้ตามปกติ`);
      };
      rec.onend = () => {
        setSttListening(false);
        setSttStatus("หยุดรับเสียงแล้ว — ท่านสามารถพิมพ์ตรวจสอบและแก้ไขคำในช่องรายละเอียดด้านบนได้ทันที");
      };
      try { rec.start(); } catch { showToast("ไม่สามารถเปิดไมโครโฟนได้"); }
    }

    function openKycStep(providerId) {
      const ch = KYC_CHANNELS[providerId];
      setKycStepProvider(providerId);
      setKycNidInput(ch.sampleNid);
      setKycNameInput(ch.sampleName);
    }

    async function confirmKyc() {
      const ch = KYC_CHANNELS[kycStepProvider];
      const res = await fetch("/api/thaid/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ national_id: kycNidInput.trim(), full_name: kycNameInput.trim(), provider: ch.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "ยืนยันตัวตนไม่สำเร็จ");
        return;
      }
      setKyc({
        verified: true,
        provider: data.provider || ch.id,
        provider_label: data.provider_label || ch.name,
        ref: data.thaid_ref,
        full_name: data.full_name,
        national_id: data.national_id || kycNidInput,
      });
      setNameVal(data.full_name);
      setNidVal(data.national_id || kycNidInput);
      setKycModalOpen(false);
      setKycStepProvider(null);
      showToast(`ยืนยันตัวตนผ่าน ${data.provider_label || ch.name} สำเร็จ`);
    }

    function handlePreviewSubmit(e) {
      e.preventDefault();
      if (!selectedIssues.length) {
        showToast("กรุณาเลือกประเด็นที่ร้องเรียนอย่างน้อย 1 ประเด็น");
        return;
      }
      if (selectedIssues.includes("other") && !issueCustom.trim()) {
        showToast("กรุณาระบุหัวข้อเรื่องร้องเรียนเพิ่มเติม");
        return;
      }
      if (uploadedFiles.length < 1) {
        showToast("กรุณาแนบหลักฐานประกอบอย่างน้อย 1 ไฟล์ (ข้อ 2)");
        return;
      }
      if (!kyc.verified) {
        const digits = nidVal.replace(/\D/g, "");
        if (!nameVal.trim() || digits.length !== 13 || !phoneVal.trim() || !addrVal.trim()) {
          showToast("กรุณากรอก ชื่อ-นามสกุล เลขบัตรประชาชน 13 หลัก เบอร์โทร และที่อยู่ตามทะเบียนบ้านให้ครบถ้วน");
          return;
        }
      }

      const prov = provinces.find(p => p.id === provinceId);
      const isCustomOp = operatorVal === "custom" || !operatorVal;
      const opObj = !isCustomOp ? operators.find(o => String(o.id) === String(operatorVal)) : null;
      const stageSummary = [priorStage, priorStageNote.trim()].filter(Boolean).join(" — ");
      const issueDisplayList = selectedIssueObjs.map(i => (i.id === "other" && issueCustom ? `อื่นๆ: ${issueCustom}` : i.label));

      const payload = {
        issue_types: selectedIssues,
        issue_type: selectedIssues[0],
        issue_custom: issueCustom.trim(),
        issue_display: issueDisplayList.join(", "),
        circumstance,
        prior_agencies: priorAgencies,
        prior_stage: stageSummary,
        operator_id: opObj ? opObj.id : null,
        operator_name: opObj ? "" : (customOpName.trim() || "ผู้ประกอบการไม่ระบุชื่อ / แอบอ้าง"),
        operator_display: opObj ? `${opObj.name} (${opObj.license_no})` : (customOpName.trim() || "ผู้ประกอบการไม่ระบุชื่อ / แอบอ้าง"),
        province_name: prov ? prov.name : "นครศรีธรรมราช",
        description: description.trim(),
        complainant_name: nameVal.trim() || kyc.full_name,
        complainant_national_id: nidVal.trim() || kyc.national_id || "",
        complainant_phone: phoneVal.trim(),
        complainant_address: addrVal.trim(),
        complainant_work_address: workAddrVal.trim(),
        kyc_provider: kyc.verified ? kyc.provider : "manual",
        kyc_label: kyc.verified ? kyc.provider_label : "กรอกข้อมูลด้วยตนเอง",
        thaid_verified: kyc.verified,
        thaid_ref: kyc.ref || "",
        files: uploadedFiles,
      };

      setPdpaConsent(false);
      setTruthChecked(false);
      setSignoffName(payload.complainant_name || "");
      setLiveTs(getThaiNowTimestamp());
      setSummaryPayload(payload);
    }

    function printSummaryDoc() {
      const el = document.getElementById("printable-complaint-doc");
      if (!el) return;
      const w = window.open("", "_blank", "width=820,height=740");
      if (!w) { showToast("กรุณาอนุญาต Pop-up เพื่อพิมพ์เอกสาร PDF"); return; }
      w.document.write(`<!doctype html><html lang="th"><head><meta charset="utf-8"/><title>สรุปบันทึกคำร้องเรียน สศค. 1359</title>
        <style>body{font-family:'Sarabun',sans-serif;padding:32px;color:#0f172a;line-height:1.7;} .sig{margin-top:24px;border-top:1px solid #cbd5e1;padding-top:14px;}</style>
        </head><body>${el.innerHTML}<div class="sig"><b>ลงลายมือชื่ออิเล็กทรอนิกส์:</b> ${signoffName || "-"}<br/><b>วันเวลาที่ลงนาม (Timestamp):</b> ${liveTs}<br/><b>ความยินยอม PDPA:</b> ยินยอมตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562</div></body></html>`);
      w.document.close();
      w.focus();
      w.print();
    }

    async function finalizeSubmit() {
      if (!summaryPayload || !pdpaConsent || !truthChecked || signoffName.trim().length < 2) return;
      setSubmitting(true);
      try {
        const res = await fetch("/api/complaints", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...summaryPayload,
            pdpa_consent: true,
            signoff_name: signoffName.trim(),
            signoff_timestamp: getThaiNowTimestamp(),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || "ส่งคำร้องไม่สำเร็จ");
          return;
        }
        setSummaryPayload(null);
        showToast(`ลงนามและส่งเรื่องร้องเรียนสำเร็จ! เลขเคส ${data.case_code}`);
        onSubmitted(data.case_code);
      } finally {
        setSubmitting(false);
      }
    }

    return html`
      <div className="space-y-5">
        <!-- Header Banner with Nano Banana Graphic -->
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img src="/feature-complaint.jpg" alt="Guided Complaint Filing" className="hidden sm:block w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">แจ้งเรื่องร้องเรียนผู้ประกอบการ (Guided Complaint)</h1>
              <p className="text-xs text-slate-500 mt-0.5">
                เลือกประเด็น (เลือกได้หลายข้อ) → ระบุพฤติการณ์และหน่วยงานที่เคยร้อง → แนบหลักฐาน → ยืนยันตัวตน → ลงนามเอกสาร & ยินยอม PDPA
              </p>
            </div>
          </div>
          <button onClick=${onBack} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700">
            <${Icon} name="arrowLeft" className="w-4 h-4" /> กลับหน้าประชาชน
          </button>
        </div>

        <div className="grid lg:grid-cols-12 gap-5 items-start">
          <!-- Left Form (8 cols) -->
          <form id="complaint-form" onSubmit=${handlePreviewSubmit} className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">

            <!-- 1. Multi-Select Dropdown for Issues -->
            <div ref=${dropdownRef} className="relative">
              <label className="block text-sm font-bold text-slate-900 mb-1.5">
                1. ประเด็นที่ร้องเรียน (เลือกได้มากกว่า 1 ประเด็น) <span className="text-red-600">*</span>
              </label>

              <button
                type="button"
                id="cmp-issue-multiselect-trigger"
                onClick=${() => setIssueDropdownOpen(v => !v)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-left flex items-center justify-between gap-2 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <div className="flex flex-wrap gap-1.5">
                  ${selectedIssueObjs.length === 0
                    ? html`<span className="text-sm text-slate-400">คลิกเพื่อเลือกประเด็นที่ร้องเรียน...</span>`
                    : selectedIssueObjs.map(iss => html`
                      <span key=${iss.id} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 border border-brand-200 text-xs font-semibold">
                        ${iss.label}
                        <span
                          role="button"
                          onClick=${e => { e.stopPropagation(); toggleIssue(iss.id); }}
                          className="hover:text-red-600 cursor-pointer ml-0.5"
                          title="นำออก"
                        >
                          <${Icon} name="x" className="w-3 h-3" />
                        </span>
                      </span>
                    `)}
                </div>
                <${Icon} name="chevronDown" className=${`w-4 h-4 text-slate-500 shrink-0 transition ${issueDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              ${issueDropdownOpen ? html`
                <div id="cmp-issue-multiselect-menu" className="absolute z-30 mt-1.5 w-full rounded-xl border border-slate-200 bg-white shadow-xl p-2 max-h-72 overflow-y-auto">
                  <div className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-400 border-b border-slate-100 mb-1">
                    เลือกได้หลายรายการ (${selectedIssues.length} รายการที่เลือก)
                  </div>
                  ${issues.map(iss => {
                    const checked = selectedIssues.includes(iss.id);
                    return html`
                      <label key=${iss.id} className=${`flex items-center gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer text-sm transition ${checked ? "bg-brand-50 text-brand-800 font-semibold" : "hover:bg-slate-50 text-slate-700"}`}>
                        <input
                          type="checkbox"
                          checked=${checked}
                          onChange=${() => toggleIssue(iss.id)}
                          className="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                        />
                        <span>${iss.label}</span>
                      </label>
                    `;
                  })}
                </div>
              ` : null}

              ${selectedIssues.includes("other") ? html`
                <input
                  id="cmp-issue-custom"
                  type="text"
                  value=${issueCustom}
                  onInput=${e => setIssueCustom(e.target.value)}
                  placeholder="กรุณาระบุหัวข้อเรื่องร้องเรียนเพิ่มเติม..."
                  className="mt-2.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              ` : null}

              ${selectedIssueObjs.length > 0 ? html`
                <div className="mt-2.5 p-3 rounded-xl bg-brand-50/70 border border-brand-100 text-xs text-brand-900 space-y-1">
                  ${selectedIssueObjs.map(i => html`
                    <div key=${i.id}><span className="font-bold">ข้อกฎหมาย (${i.short_label}):</span> ${i.legal_note}</div>
                  `)}
                </div>
              ` : null}
            </div>

            <!-- Province & Operator -->
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-1.5">จังหวัดที่เกิดเหตุ <span className="text-red-600">*</span></label>
                <select id="cmp-province" value=${provinceId} onChange=${e => setProvinceId(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white">
                  ${sortedProvs.map(p => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-1.5">ผู้ประกอบการที่ถูกร้องเรียน</label>
                <select id="cmp-operator" value=${operatorVal} onChange=${e => setOperatorVal(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white">
                  ${operators.map(o => html`<option key=${o.id} value=${o.id}>${o.name} (${o.license_no})</option>`)}
                  <option value="custom">ไม่พบในรายชื่อ / แอบอ้างไม่มีใบอนุญาต</option>
                </select>
              </div>
            </div>

            ${operatorVal === "custom" ? html`
              <div>
                <label className="block text-sm font-bold text-slate-900 mb-1.5">ระบุชื่อบริษัท / เพจ / แอป ที่แอบอ้างหรือไม่มีในรายชื่อ</label>
                <input
                  type="text"
                  value=${customOpName}
                  onInput=${e => setCustomOpName(e.target.value)}
                  placeholder="เช่น เพจเงินด่วนแอบอ้างชื่อบริษัท..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            ` : null}

            <!-- Notable Circumstance Dropdown -->
            <div>
              <label className="block text-sm font-bold text-slate-900 mb-1.5">พฤติการณ์ที่ควรทราบ (เพื่อเป็นประโยชน์ต่อสำนวนและการดำเนินการ)</label>
              <select id="cmp-circumstance" value=${circumstance} onChange=${e => setCircumstance(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white">
                <option value="">-- เลือกพฤติการณ์ที่ควรทราบ (ถ้ามี) --</option>
                ${CIRCUMSTANCE_OPTIONS.filter(Boolean).map(opt => html`<option key=${opt} value=${opt}>${opt}</option>`)}
              </select>
            </div>

            <!-- Incident Details: Write Numbered by Selected Issues + Speech-to-Text -->
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="text-sm font-bold text-slate-900">
                  รายละเอียดเหตุการณ์ <span className="text-red-600">*</span>
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick=${insertNumberedTemplate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
                  >
                    <${Icon} name="listOrdered" className="w-3.5 h-3.5 text-brand-600" />
                    จัดรูปแบบหัวข้อตามประเด็นที่เลือก
                  </button>
                  <button
                    type="button"
                    id="stt-toggle-btn"
                    onClick=${toggleSpeechToText}
                    className=${`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${sttListening ? "bg-red-600 border-red-600 text-white stt-listening" : "bg-brand-50 border-brand-600 text-brand-700 hover:bg-brand-100"}`}
                  >
                    <${Icon} name=${sttListening ? "square" : "mic"} className="w-3.5 h-3.5" />
                    ${sttListening ? "กำลังฟังเสียงภาษาไทย... (กดเพื่อหยุด)" : "พูดเพื่อพิมพ์ข้อความ (Speech-to-Text)"}
                  </button>
                </div>
              </div>

              <div className="mb-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                <${Icon} name="info" className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span><b>คำแนะนำในการกรอกรายละเอียด:</b> กรุณาเขียนอธิบายรายละเอียด<b>แยกเป็นข้อๆ ตามประเด็นร้องเรียนที่ท่านเลือกด้านบน</b> (เช่น ข้อ 1. ..., ข้อ 2. ...) เพื่อให้เจ้าหน้าที่ตรวจสอบสำนวนได้อย่างรวดเร็วและครบถ้วน</span>
              </div>

              <textarea
                id="cmp-description"
                rows="5"
                required
                value=${description}
                onInput=${e => setDescription(e.target.value)}
                placeholder="เขียนแยกเป็นข้อตามประเด็นที่ร้องเรียน เช่น&#10;1. ประเด็นดอกเบี้ยเกินเพดาน: ระบุวันเวลา ยอดเงินกู้ และยอดที่ถูกหัก/เรียกเก็บ...&#10;2. ประเด็นทวงถามหนี้ไม่เหมาะสม: ระบุวันเวลา ช่องทาง และข้อความที่ถูกข่มขู่..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              ></textarea>
              <div className="text-[11.5px] text-slate-500 mt-1 flex items-center gap-1.5">
                <${Icon} name="mic" className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>${sttStatus}</span>
              </div>
            </div>

            <!-- NEW: Prior Agencies & Stage -->
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div>
                <div className="text-sm font-bold text-slate-900">การร้องเรียนต่อหน่วยงานอื่นก่อนหน้านี้</div>
                <div className="text-xs text-slate-500 mt-0.5">สอบถามเพื่อประกอบการประสานงาน — ท่านได้ร้องเรียนเรื่องนี้ไปยังหน่วยงานใดแล้วบ้าง? (เลือกได้มากกว่า 1 หน่วยงาน)</div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2">
                ${PRIOR_AGENCY_OPTIONS.map(ag => {
                  const checked = priorAgencies.includes(ag);
                  return html`
                    <label key=${ag} className=${`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition ${checked ? "bg-brand-50 border-brand-500 text-brand-800 font-semibold" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}`}>
                      <input type="checkbox" checked=${checked} onChange=${() => togglePriorAgency(ag)} className="w-3.5 h-3.5 rounded text-brand-600" />
                      <span>${ag}</span>
                    </label>
                  `;
                })}
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ดำเนินการถึงขั้นตอนไหนแล้ว</label>
                  <select id="cmp-prior-stage" value=${priorStage} onChange=${e => setPriorStage(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
                    <option value="">-- เลือกขั้นตอนการดำเนินการปัจจุบัน --</option>
                    ${PRIOR_STAGE_OPTIONS.filter(Boolean).map(st => html`<option key=${st} value=${st}>${st}</option>`)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">รายละเอียดเพิ่มเติม / เลขที่ใบแจ้งความ (ถ้ามี)</label>
                  <input
                    id="cmp-prior-stage-note"
                    type="text"
                    value=${priorStageNote}
                    onInput=${e => setPriorStageNote(e.target.value)}
                    placeholder="เช่น ปจว. ข้อ 12 สภ.เมืองนครศรีธรรมราช..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                  />
                </div>
              </div>
            </div>

            <!-- 2. Evidence Upload (Required *) -->
            <div className="space-y-3">
              <label className="block text-sm font-bold text-slate-900">
                2. แนบหลักฐาน (รูปภาพ, PDF, ไฟล์เสียง, ใบแจ้งความ) <span className="text-red-600">*</span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <select value=${checklistTarget} onChange=${e => setChecklistTarget(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white max-w-xs">
                  ${mergedGuidelines.map(g => html`<option key=${g} value=${g}>${g}</option>`)}
                  <option value="หลักฐานเพิ่มเติม">หลักฐานเพิ่มเติมอื่นๆ</option>
                </select>
                <button
                  type="button"
                  onClick=${() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                >
                  <${Icon} name="paperclip" className="w-3.5 h-3.5" /> เลือกไฟล์แนบ
                </button>
                <input ref=${fileInputRef} id="cmp-file-input" type="file" accept="image/*,.pdf,audio/*" multiple className="hidden" onChange=${e => handleFiles(e.target.files)} />
              </div>

              <div
                onClick=${() => fileInputRef.current?.click()}
                className="rounded-xl border-2 border-dashed border-slate-300 hover:border-brand-500 bg-slate-50/70 p-5 text-center cursor-pointer transition"
              >
                <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center mx-auto mb-2">
                  <${Icon} name="upload" className="w-5 h-5" />
                </div>
                <div className="text-sm font-semibold text-brand-700">คลิกเพื่ออัปโหลดไฟล์หลักฐาน (รูปภาพ, PDF, ไฟล์เสียง, ใบแจ้งความ) *</div>
                <div className="text-xs text-slate-500 mt-1">จำเป็นต้องแนบอย่างน้อย 1 ไฟล์ (ไม่เกิน 8 MB/ไฟล์) · แนบครบช่วยเพิ่มเกรดหลักฐานเป็นระดับ A</div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                <div className="text-xs font-bold text-slate-800">รายการหลักฐานที่แนะนำสำหรับประเด็นที่เลือก</div>
                <div className="divide-y divide-slate-100">
                  ${mergedGuidelines.map(g => {
                    const attached = uploadedFiles.some(f => f.checklist_item === g);
                    return html`
                      <div key=${g} className="py-1.5 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 text-slate-700">
                          <span className=${`w-2 h-2 rounded-full ${attached ? "bg-emerald-500" : "bg-amber-400"}`}></span>
                          ${g}
                        </span>
                        <span className=${`font-semibold ${attached ? "text-emerald-600" : "text-slate-400"}`}>
                          ${attached ? "แนบแล้ว" : "ยังไม่ได้แนบ"}
                        </span>
                      </div>
                    `;
                  })}
                </div>

                ${uploadedFiles.length > 0 ? html`
                  <div className="pt-2 border-t border-slate-200 space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500">ไฟล์ที่เตรียมอัปโหลด (${uploadedFiles.length} ไฟล์)</div>
                    ${uploadedFiles.map((f, idx) => html`
                      <div key=${`${f.name}-${idx}`} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-brand-50 text-xs">
                        <span className="truncate"><b className="text-brand-700">[${f.checklist_item}]</b> ${f.name}</span>
                        <button type="button" onClick=${() => setUploadedFiles(prev => prev.filter((_, i) => i !== idx))} className="text-red-600 hover:underline font-semibold shrink-0">ลบ</button>
                      </div>
                    `)}
                  </div>
                ` : null}
              </div>
            </div>

            <!-- 3. Identity Verification (Button says ONLY "ยืนยันตัวตนดิจิทัล" -> opens 3-icon pop-up!) -->
            <div className="space-y-4">
              <label className="block text-sm font-bold text-slate-900">
                3. ยืนยันตัวตนผู้ร้องเรียน <span className="text-red-600">*</span>
              </label>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  id="kyc-open-btn"
                  onClick=${() => { setKycStepProvider(null); setKycModalOpen(true); }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-sm transition"
                >
                  <${Icon} name="fingerprint" className="w-4 h-4 text-sky-300" />
                  ยืนยันตัวตนดิจิทัล
                </button>
                <div id="thaid-status-text" className="text-xs text-slate-600">
                  ${kyc.verified
                    ? html`<span className="text-emerald-700 font-bold inline-flex items-center gap-1"><${Icon} name="checkCircle" className="w-4 h-4" /> ยืนยันตัวตนผ่าน ${kyc.provider_label} แล้ว (${kyc.full_name} · Ref: ${kyc.ref})</span>`
                    : "กดเพื่อเลือกยืนยันตัวตนดิจิทัล หรือกรอกข้อมูลด้วยตนเองด้านล่าง"}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ชื่อ-นามสกุล <span className="text-red-600">*</span></label>
                  <input id="cmp-name" type="text" required value=${nameVal} onInput=${e => setNameVal(e.target.value)} placeholder="กรอกชื่อ-นามสกุลผู้ร้องเรียน" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">เลขประจำตัวประชาชน 13 หลัก <span className="text-red-600">*</span></label>
                  <input id="cmp-national-id" type="text" required maxLength="17" value=${nidVal} onInput=${e => setNidVal(e.target.value)} placeholder="เช่น 1-1008-00123-45-6" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">เบอร์โทรศัพท์ติดต่อกลับ <span className="text-red-600">*</span></label>
                <input id="cmp-phone" type="text" required value=${phoneVal} onInput=${e => setPhoneVal(e.target.value)} placeholder="08x-xxx-xxxx" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ที่อยู่ตามทะเบียนบ้าน / บัตรประชาชน <span className="text-red-600">*</span></label>
                <input id="cmp-address" type="text" required value=${addrVal} onInput=${e => setAddrVal(e.target.value)} placeholder="บ้านเลขที่ หมู่ ซอย ถนน ตำบล/แขวง อำเภอ/เขต จังหวัด รหัสไปรษณีย์" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">ที่อยู่ที่ทำงาน (ถ้ามี)</label>
                <input id="cmp-work-address" type="text" value=${workAddrVal} onInput=${e => setWorkAddrVal(e.target.value)} placeholder="ระบุสถานที่ทำงานหรือที่อยู่ติดต่อได้ในเวลาราชการ (ไม่บังคับ)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
            </div>

            <button
              type="submit"
              id="cmp-submit-btn"
              className="w-full py-3.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition"
            >
              <${Icon} name="fileText" className="w-4 h-4" />
              4. ตรวจสอบสรุปคำร้อง (เอกสาร) ลงนาม & ยืนยัน PDPA
            </button>
          </form>

          <!-- Right Guideline Reference Table (4 cols) -->
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <${Icon} name="clipboardList" className="w-4 h-4 text-brand-600" />
              ตัวอย่าง Guideline หลักฐานรายประเด็น
            </h3>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table id="guideline-ref-table" className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-3 w-[40%]">ประเด็น</th>
                    <th className="py-2.5 px-3">หลักฐานที่ขอ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  ${issues.slice(0, 6).map(i => {
                    const active = selectedIssues.includes(i.id);
                    return html`
                      <tr key=${i.id} className=${active ? "bg-brand-50/70" : ""}>
                        <td className="py-2.5 px-3 font-semibold text-slate-800 align-top">${i.label}</td>
                        <td className="py-2.5 px-3 text-slate-600 leading-relaxed">${(i.guidelines || []).join(" · ")}</td>
                      </tr>
                    `;
                  })}
                </tbody>
              </table>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1 leading-relaxed">
              <div className="font-bold">หลักฐานสำคัญเพิ่มเติมที่ควรแนบ</div>
              <div>• <b>ใบแจ้งความ / บันทึกประจำวัน</b> และ <b>หลักฐานประกอบการแจ้งความ</b> (หากเคยแจ้งความต่อตำรวจแล้ว)</div>
              <div>• <b>บทสนทนาในไลน์ (LINE Chat)</b> ที่แสดงเงื่อนไขเงินกู้ ค่าธรรมเนียม หรือการทวงหนี้</div>
            </div>
          </div>
        </div>

        <!-- 3-ICON e-KYC POP-UP MODAL -->
        ${kycModalOpen ? html`
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4" onClick=${() => setKycModalOpen(false)}>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden" onClick=${e => e.stopPropagation()}>
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
                <h3 className="font-bold text-slate-900 flex items-center gap-2 text-base">
                  <${Icon} name="fingerprint" className="w-5 h-5 text-brand-600" />
                  ${kycStepProvider ? `ยืนยันตัวตนผ่าน ${KYC_CHANNELS[kycStepProvider].name}` : "ยืนยันตัวตนดิจิทัล (เลือกแอปพลิเคชัน)"}
                </h3>
                <button onClick=${() => setKycModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500">
                  <${Icon} name="x" className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5">
                ${!kycStepProvider ? html`
                  <div className="grid grid-cols-3 gap-3">
                    ${Object.values(KYC_CHANNELS).map(ch => html`
                      <button
                        key=${ch.id}
                        type="button"
                        onClick=${() => openKycStep(ch.id)}
                        className="group rounded-2xl border border-slate-200 hover:border-brand-500 hover:shadow-md bg-white p-4 text-center transition flex flex-col items-center gap-2.5"
                      >
                        <${KycAppIcon} provider=${ch.id} />
                        <div className="font-bold text-sm text-slate-900 group-hover:text-brand-700">${ch.name}</div>
                        <div className="text-[10.5px] text-slate-500 leading-tight">${ch.subtitle}</div>
                      </button>
                    `)}
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button type="button" onClick=${() => setKycModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700">ยกเลิก</button>
                  </div>
                ` : html`
                  <div className="space-y-4">
                    <div className="text-center">
                      <${KycAppIcon} provider=${kycStepProvider} />
                      <div className="font-bold text-base text-slate-900 mt-2">${KYC_CHANNELS[kycStepProvider].name}</div>
                      <div className="text-xs text-slate-500">${KYC_CHANNELS[kycStepProvider].subtitle}</div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">เลขประจำตัวประชาชน 13 หลัก (จำลอง)</label>
                      <input value=${kycNidInput} onInput=${e => setKycNidInput(e.target.value)} maxLength="13" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">ชื่อ-นามสกุล</label>
                      <input value=${kycNameInput} onInput=${e => setKycNameInput(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    </div>
                    <div className="flex justify-between gap-2 pt-2">
                      <button type="button" onClick=${() => setKycStepProvider(null)} className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700">เปลี่ยนช่องทาง</button>
                      <button type="button" onClick=${confirmKyc} className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold">
                        ยืนยันตัวตนผ่าน ${KYC_CHANNELS[kycStepProvider].name}
                      </button>
                    </div>
                  </div>
                `}
              </div>
            </div>
          </div>
        ` : null}

        <!-- SUMMARY TEXT DOCUMENT + PDPA + ELECTRONIC SIGN-OFF + LIVE TIMESTAMP MODAL -->
        ${summaryPayload ? html`
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4" onClick=${() => setSummaryPayload(null)}>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden max-h-[92vh] flex flex-col" onClick=${e => e.stopPropagation()}>
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 shrink-0">
                <h3 className="font-bold text-slate-900 flex items-center gap-2 text-base">
                  <${Icon} name="fileText" className="w-5 h-5 text-brand-600" />
                  สรุปบันทึกคำร้องเรียน (ตรวจสอบเอกสาร ลงนาม & ยินยอม PDPA)
                </h3>
                <button onClick=${() => setSummaryPayload(null)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500">
                  <${Icon} name="x" className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4">
                <div id="printable-complaint-doc" className="rounded-xl border border-slate-300 bg-slate-50/70 p-5 text-xs text-slate-800 space-y-2 leading-relaxed">
                  <div className="text-center border-b-2 border-brand-600 pb-2.5 mb-2">
                    <div className="font-bold text-sm text-brand-700">บันทึกคำร้องเรียนสินเชื่อรายย่อยระดับจังหวัดภายใต้การกำกับ (พิโกไฟแนนซ์)</div>
                    <div className="text-[11px] text-slate-500">สำนักงานเศรษฐกิจการคลัง (สศค.) กระทรวงการคลัง · ศูนย์แจ้งการเงินนอกระบบ สายด่วน 1359</div>
                  </div>
                  <div><b>วันที่/เวลาจัดทำเอกสาร (Timestamp):</b> <span id="doc-live-timestamp" className="text-brand-700 font-bold">${liveTs}</span></div>
                  <div className="pt-1 border-t border-dashed border-slate-300"><b>1. ข้อมูลผู้ร้องเรียน</b></div>
                  <div className="pl-3">
                    • ชื่อ-นามสกุล: <b>${summaryPayload.complainant_name}</b> · เลขบัตร ปชช.: <b>${summaryPayload.complainant_national_id || "-"}</b><br />
                    • ช่องทางยืนยันตัวตน (KYC): <b>${summaryPayload.kyc_label}</b> ${summaryPayload.thaid_ref ? `(Ref: ${summaryPayload.thaid_ref})` : ""}<br />
                    • เบอร์โทร: <b>${summaryPayload.complainant_phone}</b> · ที่อยู่ตามทะเบียนบ้าน: ${summaryPayload.complainant_address || "-"}
                    ${summaryPayload.complainant_work_address ? html`<br />• ที่อยู่ที่ทำงาน: ${summaryPayload.complainant_work_address}` : null}
                  </div>
                  <div className="pt-1"><b>2. ประเด็นร้องเรียน พฤติการณ์ และการร้องเรียนก่อนหน้า</b></div>
                  <div className="pl-3">
                    • ประเด็นที่ร้องเรียน: <b>${summaryPayload.issue_display}</b><br />
                    • จังหวัดที่เกิดเหตุ: <b>${summaryPayload.province_name}</b> · ผู้ประกอบการ: <b>${summaryPayload.operator_display}</b><br />
                    ${summaryPayload.circumstance ? html`• พฤติการณ์ที่ควรทราบ: <b>${summaryPayload.circumstance}</b><br />` : null}
                    ${summaryPayload.prior_agencies.length ? html`• เคยร้องเรียนต่อหน่วยงาน: <b>${summaryPayload.prior_agencies.join(", ")}</b> ${summaryPayload.prior_stage ? `(ขั้นตอน: ${summaryPayload.prior_stage})` : ""}<br />` : null}
                    • รายละเอียดเหตุการณ์: <span className="whitespace-pre-line">${summaryPayload.description}</span>
                  </div>
                  <div className="pt-1"><b>3. รายการเอกสารหลักฐานประกอบ (${summaryPayload.files.length} ไฟล์)</b></div>
                  <div className="pl-3">
                    ${summaryPayload.files.map((f, i) => html`<div key=${i}>${i + 1}. [${f.checklist_item}] ${f.name}</div>`)}
                  </div>
                </div>

                <!-- PDPA Consent -->
                <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input id="doc-pdpa-consent" type="checkbox" checked=${pdpaConsent} onChange=${e => setPdpaConsent(e.target.checked)} className="mt-0.5 w-4 h-4 rounded text-brand-600" />
                    <span>
                      <b className="text-slate-900">ยินยอมตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA) <span className="text-red-600">*</span></b><br />
                      <span className="text-slate-600">ข้าพเจ้ายินยอมให้สำนักงานเศรษฐกิจการคลัง (สศค.) เก็บรวบรวม ใช้ และเปิดเผยข้อมูลส่วนบุคคลและเอกสารหลักฐานที่แนบไว้ เพื่อประโยชน์ในการตรวจสอบข้อเท็จจริง กำกับดูแลผู้ประกอบธุรกิจ และประสานงานกับหน่วยงานบังคับใช้กฎหมายที่เกี่ยวข้อง</span>
                    </span>
                  </label>
                </div>

                <!-- Electronic Sign-Off + Timestamp -->
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-2.5">
                  <div className="font-bold text-amber-900 flex items-center gap-1.5">
                    <${Icon} name="penTool" className="w-4 h-4" />
                    ลงลายมือชื่ออิเล็กทรอนิกส์รับรองความถูกต้อง (Electronic Sign-Off) <span className="text-red-600">*</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      id="doc-signoff-name"
                      type="text"
                      value=${signoffName}
                      onInput=${e => setSignoffName(e.target.value)}
                      placeholder="พิมพ์ชื่อ-นามสกุลเพื่อลงนามรับรอง"
                      className="flex-1 min-w-[200px] rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
                    />
                    <span className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-white border border-amber-200 text-amber-900 font-bold text-xs">
                      <${Icon} name="clock" className="w-3.5 h-3.5" /> ${liveTs}
                    </span>
                  </div>
                  <label className="flex items-start gap-2 cursor-pointer text-amber-900">
                    <input id="doc-truth-check" type="checkbox" checked=${truthChecked} onChange=${e => setTruthChecked(e.target.checked)} className="mt-0.5 w-4 h-4 rounded" />
                    <span>ข้าพเจ้าขอรับรองว่าข้อความและเอกสารหลักฐานทั้งหมดเป็นความจริงทุกประการ</span>
                  </label>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <button type="button" onClick=${printSummaryDoc} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700">
                  <${Icon} name="printer" className="w-4 h-4" /> พิมพ์ / บันทึกเอกสาร PDF
                </button>
                <div className="flex items-center gap-2">
                  <button type="button" onClick=${() => setSummaryPayload(null)} className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700">กลับไปแก้ไข</button>
                  <button
                    type="button"
                    id="doc-final-submit-btn"
                    disabled=${!(pdpaConsent && truthChecked && signoffName.trim().length >= 2) || submitting}
                    onClick=${finalizeSubmit}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    <${Icon} name="checkCircle" className="w-4 h-4" />
                    ${submitting ? "กำลังส่งคำร้อง..." : "ยืนยันลงนามและส่งเรื่องร้องเรียน"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ` : null}
      </div>
    `;
  }

  // ==================== CASE TRACKING & RELATED AGENCIES (TIMELINE FILE ATTACH + PROSECUTOR EMAIL + SUBJECT HINT) ====================
  function TrackingView({ caseSteps, initialCaseCode, showToast, onOpenComplaint }) {
    const [inputCode, setInputCode] = useState(initialCaseCode || "PC-2569-000123");
    const [caseData, setCaseData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Follow-up comment + file attachment (NEW requirement)
    const [commentText, setCommentText] = useState("");
    const [commentFiles, setCommentFiles] = useState([]);
    const [sendingComment, setSendingComment] = useState(false);
    const commentFileRef = useRef(null);

    // Agency modal
    const [activeAgencyKey, setActiveAgencyKey] = useState(null);

    async function lookup(codeToFetch) {
      const code = (codeToFetch || inputCode || "").trim();
      if (!code) return;
      setInputCode(code);
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`/api/cases/${encodeURIComponent(code)}`);
        const data = await res.json();
        if (!res.ok) {
          setCaseData(null);
          setError(data.error || "ไม่พบเลขเคสในระบบ");
          return;
        }
        setCaseData(data);
      } finally {
        setLoading(false);
      }
    }

    useEffect(() => {
      lookup(initialCaseCode || "PC-2569-000123");
    }, [initialCaseCode]);

    function handleCommentFiles(fileList) {
      Array.from(fileList).forEach(file => {
        if (file.size > 8 * 1024 * 1024) {
          showToast(`ไฟล์ ${file.name} มีขนาดเกิน 8 MB`);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          setCommentFiles(prev => [...prev, {
            checklist_item: "หลักฐานเพิ่มเติมจากหน้าติดตามเคส",
            name: file.name,
            type: file.type || "application/octet-stream",
            size: file.size,
            data_base64: reader.result,
          }]);
        };
        reader.readAsDataURL(file);
      });
      if (commentFileRef.current) commentFileRef.current.value = "";
    }

    async function sendComment() {
      if (!caseData) return;
      if (!commentText.trim() && commentFiles.length === 0) {
        showToast("กรุณาพิมพ์ข้อความหรือแนบไฟล์หลักฐานเพิ่มเติม");
        return;
      }
      setSendingComment(true);
      try {
        const res = await fetch(`/api/cases/${encodeURIComponent(caseData.case_code)}/comment`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: commentText.trim(), files: commentFiles }),
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.error || "ส่งข้อมูลไม่สำเร็จ");
          return;
        }
        setCommentText("");
        setCommentFiles([]);
        showToast(data.files_saved ? `ส่งข้อมูลและแนบไฟล์เพิ่มเติม (${data.files_saved} ไฟล์) เรียบร้อย` : "ส่งข้อมูลเพิ่มเติมเข้าสู่ประวัติการดำเนินงานแล้ว");
        lookup(caseData.case_code);
      } finally {
        setSendingComment(false);
      }
    }

    function copyText(text, label) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast(`คัดลอก${label}เรียบร้อยแล้ว`));
      } else {
        showToast(`คัดลอก${label}แล้ว: ${text}`);
      }
    }

    const activeAgency = activeAgencyKey ? AGENCY_DIRECTORY[activeAgencyKey] : null;
    const caseSummaryText = caseData
      ? `เลขเคส สศค.: ${caseData.case_code} | ผู้ประกอบการ: ${caseData.linked_operator_name || caseData.operator_name_input} | ประเด็น: ${caseData.issue_label} | จังหวัด: ${caseData.province_name}`
      : "";

    return html`
      <div className="space-y-5">
        <!-- Search Header Card with Nano Banana Graphic -->
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-4">
              <img src="/feature-tracking.jpg" alt="Case Tracking" className="hidden sm:block w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0" />
              <div>
                <h1 className="text-xl font-bold text-slate-900">ติดตามสถานะเคสเรื่องร้องเรียน</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  ตรวจสอบความคืบหน้า ส่งหลักฐานเพิ่มเติมในประวัติการดำเนินงาน และดูช่องทางติดต่อหน่วยงานที่เกี่ยวข้อง
                </p>
              </div>
            </div>
            <button onClick=${onOpenComplaint} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-brand-600 text-brand-700 hover:bg-brand-50 text-xs font-bold">
              <${Icon} name="megaphone" className="w-4 h-4" /> แจ้งเรื่องร้องเรียนใหม่
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[240px]">
              <input
                id="track-input"
                type="text"
                value=${inputCode}
                onInput=${e => setInputCode(e.target.value)}
                onKeyDown=${e => { if (e.key === "Enter") lookup(); }}
                placeholder="กรอกเลขเคส เช่น PC-2569-000123"
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <span className="absolute left-3 top-3 text-slate-400"><${Icon} name="search" className="w-4 h-4" /></span>
            </div>
            <button type="button" onClick=${() => lookup()} className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-xs">
              ค้นหาสถานะเคส
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>ตัวอย่างเลขเคส:</span>
            ${["PC-2569-000123", "PC-2569-000141", "PC-2569-000201"].map(code => html`
              <button key=${code} type="button" onClick=${() => lookup(code)} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-brand-50 hover:border-brand-300 text-slate-700 font-semibold">
                ${code}
              </button>
            `)}
          </div>
        </div>

        ${loading ? html`<div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">กำลังค้นหาเลขเคส...</div>` : null}
        ${error ? html`<div className="bg-red-50 rounded-2xl border border-red-200 p-6 text-center text-sm text-red-700 font-semibold">${error}</div>` : null}

        ${caseData && !loading ? html`
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <!-- Case Header Banner -->
            <div className="bg-gradient-to-r from-brand-800 via-brand-600 to-brand-500 p-6 text-white flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-blue-100 font-medium">สถานะเรื่องร้องเรียน สศค. 1359</div>
                <h2 className="text-2xl font-bold mt-0.5">เลขเคส ${caseData.case_code}</h2>
                <div className="text-xs sm:text-sm text-blue-100 mt-1">
                  ประเด็น: <b className="text-white">${caseData.issue_label}</b> · จังหวัด${caseData.province_name} · ผู้ประกอบการ: <b className="text-white">${caseData.linked_operator_name || caseData.operator_name_input}</b>
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className=${`px-3.5 py-1 rounded-full text-xs font-bold ${caseData.step >= 5 ? "bg-emerald-500 text-white" : (caseData.step >= 2 ? "bg-sky-400 text-slate-900" : "bg-amber-300 text-slate-900")}`}>
                  ${caseData.step >= 5 ? "เสร็จสิ้น (ปิดเรื่องแล้ว)" : (caseData.step >= 2 ? "กำลังดำเนินการ" : "รับเรื่องแล้ว / รอตรวจสอบ")}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold">
                  ${caseData.thaid_verified ? `ยืนยันตัวตนดิจิทัล (${caseData.kyc_provider || "e-KYC"})` : "ยืนยันข้อมูลด้วยตนเอง"}
                </span>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <!-- 5-Step Progress Stepper -->
              <div className="grid grid-cols-5 gap-2">
                ${(caseSteps || []).map(s => {
                  const done = s.step < caseData.step;
                  const curr = s.step === caseData.step;
                  return html`
                    <div key=${s.step} className="text-center">
                      <div className=${`w-9 h-9 mx-auto rounded-full flex items-center justify-center text-xs font-bold border-2 transition ${done ? "bg-emerald-600 border-emerald-600 text-white" : (curr ? "bg-brand-600 border-brand-600 text-white ring-4 ring-brand-100" : "bg-white border-slate-300 text-slate-400")}`}>
                        ${done ? html`<${Icon} name="check" className="w-4 h-4" />` : s.step}
                      </div>
                      <div className=${`text-xs font-semibold mt-1.5 ${curr ? "text-brand-700" : (done ? "text-emerald-700" : "text-slate-400")}`}>${s.label}</div>
                    </div>
                  `;
                })}
              </div>

              <!-- 2-Column Activity Timeline + Officer Advice -->
              <div className="grid lg:grid-cols-12 gap-6">
                <!-- Left: Activity Timeline + Comment & FILE ATTACHMENT -->
                <div className="lg:col-span-7 space-y-4">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <${Icon} name="clock" className="w-4 h-4 text-brand-600" />
                    ประวัติการดำเนินงาน (Activity Timeline)
                  </h3>

                  <div className="relative pl-5 border-l-2 border-slate-200 space-y-4">
                    ${(caseData.timeline || []).map(t => html`
                      <div key=${t.id} className="relative bg-slate-50 rounded-xl border border-slate-200 p-3.5">
                        <span className=${`absolute -left-[27px] top-4 w-3 h-3 rounded-full ring-4 ring-white ${t.actor_type === "citizen" ? "bg-emerald-500" : "bg-brand-600"}`}></span>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                          <span className=${`px-2 py-0.5 rounded-md text-[11px] font-bold ${t.actor_type === "citizen" ? "bg-emerald-100 text-emerald-800" : "bg-brand-100 text-brand-800"}`}>${t.status_badge}</span>
                          <span className="text-[11px] text-slate-400">${t.created_at}</span>
                        </div>
                        <div className="text-xs font-bold text-slate-800">${t.actor_name}</div>
                        <div className="text-xs text-slate-600 mt-1 leading-relaxed">${t.message}</div>
                      </div>
                    `)}
                  </div>

                  <!-- Follow-up Comment + File Attachment Box (NEW requirement) -->
                  <div className="p-4 rounded-xl bg-brand-50/60 border border-brand-200 space-y-3">
                    <div className="text-xs font-bold text-brand-800 flex items-center gap-1.5">
                      <${Icon} name="paperclip" className="w-4 h-4" />
                      ส่งข้อมูลหรือแนบไฟล์หลักฐานเพิ่มเติมในประวัติการดำเนินงาน
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <input
                        id="case-comment-input"
                        type="text"
                        value=${commentText}
                        onInput=${e => setCommentText(e.target.value)}
                        placeholder="พิมพ์ข้อความหรือข้อมูลเพิ่มเติมถึงเจ้าหน้าที่ สศค..."
                        className="flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                      <button
                        type="button"
                        onClick=${() => commentFileRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-brand-600 bg-white hover:bg-brand-50 text-brand-700 text-xs font-semibold"
                      >
                        <${Icon} name="paperclip" className="w-3.5 h-3.5" /> แนบไฟล์
                      </button>
                      <input
                        ref=${commentFileRef}
                        id="timeline-file-input"
                        type="file"
                        accept="image/*,.pdf,audio/*"
                        multiple
                        className="hidden"
                        onChange=${e => handleCommentFiles(e.target.files)}
                      />
                      <button
                        type="button"
                        id="case-comment-submit"
                        disabled=${sendingComment}
                        onClick=${sendComment}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold disabled:opacity-60"
                      >
                        <${Icon} name="send" className="w-3.5 h-3.5" />
                        ${sendingComment ? "กำลังส่ง..." : "ส่งข้อมูล"}
                      </button>
                    </div>

                    ${commentFiles.length > 0 ? html`
                      <div className="space-y-1">
                        ${commentFiles.map((f, idx) => html`
                          <div key=${idx} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-brand-200 text-xs">
                            <span className="truncate font-medium text-slate-700">${f.name}</span>
                            <button type="button" onClick=${() => setCommentFiles(prev => prev.filter((_, i) => i !== idx))} className="text-red-600 font-semibold">ลบ</button>
                          </div>
                        `)}
                      </div>
                    ` : null}
                  </div>
                </div>

                <!-- Right: Officer Advice & Evidence Files -->
                <div className="lg:col-span-5 space-y-4">
                  <div className="p-4 rounded-xl bg-brand-50 border border-brand-200">
                    <div className="text-xs font-bold text-brand-800 mb-1.5 flex items-center gap-1.5">
                      <${Icon} name="clipboardList" className="w-4 h-4" />
                      ข้อเสนอแนะล่าสุดจากเจ้าหน้าที่ สศค.
                    </div>
                    <div className="text-xs text-slate-700 leading-relaxed">
                      ${caseData.officer_advice || "อยู่ระหว่างการพิจารณาของเจ้าหน้าที่"}
                    </div>
                  </div>

                  ${caseData.prior_agencies ? html`
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <div className="font-bold text-slate-800">หน่วยงานที่เคยร้องเรียนก่อนหน้า</div>
                      <div className="text-slate-600">${caseData.prior_agencies}</div>
                      ${caseData.prior_stage ? html`<div className="text-slate-500">ขั้นตอน: ${caseData.prior_stage}</div>` : null}
                    </div>
                  ` : null}

                  <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <${Icon} name="paperclip" className="w-4 h-4 text-brand-600" />
                      หลักฐานประกอบคำร้อง (${(caseData.files || []).length} ไฟล์)
                    </div>
                    ${(caseData.files || []).length === 0
                      ? html`<div className="text-xs text-slate-400">ยังไม่มีไฟล์แนบ</div>`
                      : html`
                        <div className="flex flex-wrap gap-2">
                          ${caseData.files.map(f => html`
                            <a key=${f.id} href=${f.url} target="_blank" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-brand-50 border border-slate-200 text-xs font-medium text-brand-700">
                              <${Icon} name="fileText" className="w-3.5 h-3.5" /> ${f.original_name}
                            </a>
                          `)}
                        </div>
                      `}
                  </div>
                </div>
              </div>

              <!-- Related Agencies Contact Directory -->
              <div className="pt-5 border-t border-slate-200 space-y-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">ช่องทางติดต่อหน่วยงานที่เกี่ยวข้อง</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    กดเลือกหน่วยงานเพื่อดูเว็บไซต์ทางการ สายด่วน อีเมลติดต่อ และที่ตั้ง/พิกัด Google Maps (สำหรับนำเลขเคส <b>${caseData.case_code}</b> ไปใช้ติดต่อเพิ่มเติม)
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  ${Object.entries(AGENCY_DIRECTORY).map(([key, ag]) => html`
                    <button
                      key=${key}
                      type="button"
                      id=${`agency-btn-${key}`}
                      onClick=${() => setActiveAgencyKey(key)}
                      className=${`p-3.5 rounded-xl border text-left transition flex items-start gap-2.5 ${ag.accent}`}
                    >
                      <${Icon} name=${ag.icon} className="w-5 h-5 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-xs leading-snug">${ag.name.split(" (")[0]}</div>
                        <div className="text-[11px] opacity-80 mt-0.5">${ag.hotline.split(" ")[0]} ${ag.hotline.split(" ")[1] || ""}</div>
                      </div>
                    </button>
                  `)}
                </div>
                <div className="text-[11.5px] text-slate-400">
                  * แสดงช่องทางติดต่อ ลิงก์เว็บไซต์ อีเมล และพิกัดสถานที่ของหน่วยงานปลายทาง (ยังไม่ได้เชื่อมโยงระบบส่งเคสอัตโนมัติ)
                </div>
              </div>
            </div>
          </div>
        ` : null}

        <!-- Related Agency Contact Modal (with Prosecutor Email + Subject: Pico Finance hint!) -->
        ${activeAgency ? html`
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4" onClick=${() => setActiveAgencyKey(null)}>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden" onClick=${e => e.stopPropagation()}>
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
                <h3 className="font-bold text-slate-900 text-base">ช่องทางติดต่อหน่วยงานที่เกี่ยวข้อง</h3>
                <button onClick=${() => setActiveAgencyKey(null)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500">
                  <${Icon} name="x" className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4 text-sm">
                <div className="p-4 rounded-xl bg-brand-50 border border-brand-100">
                  <div className="font-bold text-brand-800 text-base">${activeAgency.name}</div>
                  <div className="text-xs text-slate-600 mt-1 leading-relaxed">${activeAgency.scope}</div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-start gap-2">
                    <${Icon} name="phone" className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                    <div><b>สายด่วน / โทรศัพท์:</b> <span className="font-bold text-brand-700">${activeAgency.hotline}</span></div>
                  </div>

                  ${activeAgency.email ? html`
                    <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 font-bold text-indigo-900">
                          <${Icon} name="mail" className="w-4 h-4 text-indigo-600" />
                          อีเมลติดต่ออัยการ (สคช.):
                          <a href=${`mailto:${activeAgency.email}?subject=${encodeURIComponent(`Pico Finance - ${caseData ? caseData.case_code : "ขอคำปรึกษา"}`)}`} className="underline text-indigo-700">
                            ${activeAgency.email}
                          </a>
                        </div>
                        <button type="button" onClick=${() => copyText(activeAgency.email, "อีเมลอัยการ")} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-indigo-200 text-[11px] font-semibold text-indigo-700">
                          <${Icon} name="copy" className="w-3 h-3" /> คัดลอกอีเมล
                        </button>
                      </div>
                      <div className="p-2.5 rounded-lg bg-white border border-indigo-100 text-indigo-900 leading-relaxed">
                        <b>คำแนะนำการส่งอีเมล:</b> แนะนำให้ระบุหัวข้ออีเมล (Subject) ว่า <code className="px-1.5 py-0.5 rounded bg-indigo-100 font-bold text-indigo-900">Pico Finance</code> ${caseData ? `(เช่น Pico Finance - ${caseData.case_code})` : ""} เพื่อให้เจ้าหน้าที่อัยการคัดแยกและประสานงานเรื่องสินเชื่อพิโกไฟแนนซ์ได้อย่างรวดเร็ว
                      </div>
                      <div className="flex gap-2">
                        <a
                          href=${`mailto:${activeAgency.email}?subject=${encodeURIComponent(`Pico Finance${caseData ? ` - ${caseData.case_code}` : ""}`)}&body=${encodeURIComponent(caseSummaryText)}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                        >
                          <${Icon} name="mail" className="w-3.5 h-3.5" /> ส่งอีเมลหาอัยการ (ระบุ Subject: Pico Finance)
                        </a>
                      </div>
                    </div>
                  ` : null}

                  <div className="flex items-start gap-2">
                    <${Icon} name="externalLink" className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                    <div>
                      <b>เว็บไซต์ทางการ:</b><br />
                      <a href=${activeAgency.website} target="_blank" rel="noopener" className="text-brand-600 hover:underline font-semibold">${activeAgency.websiteLabel}</a>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <${Icon} name="mapPin" className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                    <div>
                      <b>สถานที่ติดต่อ (Location):</b><br />
                      <span className="text-slate-600">${activeAgency.address}</span>
                    </div>
                  </div>
                </div>

                ${caseSummaryText ? html`
                  <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-xs">
                    <div className="font-bold text-slate-800 mb-1">ข้อมูลอ้างอิงเคสของท่าน</div>
                    <div className="text-slate-600">${caseSummaryText}</div>
                  </div>
                ` : null}

                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  ${caseSummaryText ? html`
                    <button type="button" onClick=${() => copyText(caseSummaryText, "สรุปเคส")} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700">
                      <${Icon} name="copy" className="w-3.5 h-3.5" /> คัดลอกสรุปเคส
                    </button>
                  ` : null}
                  <a
                    href=${`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeAgency.mapQuery + ((activeAgencyKey === "damrong" || activeAgencyKey === "prosecutor") && caseData?.province_name ? ` จังหวัด${caseData.province_name}` : ""))}`}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                  >
                    <${Icon} name="mapPin" className="w-3.5 h-3.5" /> ดูพิกัด Google Maps
                  </a>
                  <a href=${activeAgency.website} target="_blank" rel="noopener" className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">
                    <${Icon} name="externalLink" className="w-3.5 h-3.5" /> ไปยังเว็บไซต์
                  </a>
                </div>
              </div>
            </div>
          </div>
        ` : null}
      </div>
    `;
  }

  // ==================== ROOT APP SHELL ====================
  function App() {
    const [shell, setShell] = useState("landing"); // "landing" | "app"
    const [view, setView] = useState("home");      // "home" | "complaint" | "tracking" | "officer"
    const [provinces, setProvinces] = useState([]);
    const [issues, setIssues] = useState([]);
    const [caseSteps, setCaseSteps] = useState([]);
    const [lastUpdated, setLastUpdated] = useState("-");
    const [complaintOpts, setComplaintOpts] = useState({});
    const [trackingCode, setTrackingCode] = useState("PC-2569-000123");
    const [toastMsg, setToastMsg] = useState("");
    const toastTimer = useRef(null);

    function showToast(msg) {
      setToastMsg(msg);
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToastMsg(""), 3500);
    }

    useEffect(() => {
      async function boot() {
        const res = await fetch("/api/meta");
        const meta = await res.json();
        setProvinces(meta.provinces || []);
        setIssues(meta.issues || []);
        setCaseSteps(meta.case_steps || []);
        setLastUpdated(meta.last_updated || "-");
      }
      boot();

      const p = window.location.pathname;
      if (p === "/officer") { setShell("app"); setView("officer"); }
      else if (p === "/complaint") { setShell("app"); setView("complaint"); }
      else if (p === "/tracking") { setShell("app"); setView("tracking"); }
      else if (p.startsWith("/case/")) {
        const code = decodeURIComponent(p.replace("/case/", ""));
        setTrackingCode(code);
        setShell("app");
        setView("tracking");
      }
    }, []);

    function enterApp(targetView = "home") {
      setShell("app");
      setView(targetView);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function openComplaint(opts = {}) {
      setComplaintOpts(opts);
      setShell("app");
      setView("complaint");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function openTracking(code) {
      if (code) setTrackingCode(code);
      setShell("app");
      setView("tracking");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    const navItems = [
      { id: "landing", label: "หน้าหลัก 1359", icon: "home", action: () => setShell("landing") },
      { id: "home", label: "หน้าประชาชน", icon: "map", action: () => enterApp("home") },
      { id: "complaint", label: "แจ้งเรื่องร้องเรียน", icon: "megaphone", action: () => openComplaint({}) },
      { id: "tracking", label: "ติดตามสถานะเคส", icon: "search", action: () => openTracking() },
      { id: "officer", label: "เจ้าหน้าที่ สศค. (Dashboard)", icon: "shield", action: () => enterApp("officer") },
    ];

    return html`
      <div>
        ${shell === "landing"
          ? html`<${LandingPage} onEnterApp=${enterApp} />`
          : html`
            <div className="min-h-screen flex flex-col bg-slate-50">
              <!-- Top Gov Bar -->
              <div className="bg-brand-800 text-blue-100 text-xs py-1.5 px-4">
                <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
                  <span>สำนักงานเศรษฐกิจการคลัง (สศค.) · ระบบรับเรื่องร้องทุกข์และกำกับดูแลสินเชื่อพิโกไฟแนนซ์</span>
                  <span className="font-semibold text-white">สายด่วน 1359</span>
                </div>
              </div>

              <!-- Shadcn Navigation Header -->
              <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
                <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 cursor-pointer" onClick=${() => setShell("landing")}>
                    <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center">
                      <${Icon} name="shieldCheck" className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-bold text-sm text-brand-700 leading-tight">Pico Connect 1359</div>
                      <div className="text-[11px] text-slate-500">Demo Prototype · React + Tailwind</div>
                    </div>
                  </div>

                  <nav className="flex flex-wrap items-center gap-1.5">
                    ${navItems.map(item => {
                      const active = item.id === view;
                      return html`
                        <button
                          key=${item.id}
                          type="button"
                          onClick=${item.action}
                          className=${`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition ${active ? "bg-brand-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
                        >
                          <${Icon} name=${item.icon} className="w-3.5 h-3.5" />
                          ${item.label}
                        </button>
                      `;
                    })}
                  </nav>
                </div>
              </header>

              <!-- Main Content -->
              <main className="max-w-7xl mx-auto px-4 py-6 w-full flex-1">
                ${view === "home" ? html`
                  <${CitizenPortal}
                    provinces=${provinces}
                    lastUpdated=${lastUpdated}
                    onOpenComplaint=${openComplaint}
                    onOpenTracking=${() => openTracking()}
                  />
                ` : null}

                ${view === "complaint" ? html`
                  <${ComplaintView}
                    provinces=${provinces}
                    issues=${issues}
                    initialOpts=${complaintOpts}
                    showToast=${showToast}
                    onBack=${() => enterApp("home")}
                    onSubmitted=${code => openTracking(code)}
                  />
                ` : null}

                ${view === "tracking" ? html`
                  <${TrackingView}
                    caseSteps=${caseSteps}
                    initialCaseCode=${trackingCode}
                    showToast=${showToast}
                    onOpenComplaint=${() => openComplaint({})}
                  />
                ` : null}

                ${view === "officer" && window.OfficerPortalComponent ? html`
                  <${window.OfficerPortalComponent}
                    provinces=${provinces}
                    issues=${issues}
                    caseSteps=${caseSteps}
                    showToast=${showToast}
                    onOpenCase=${code => openTracking(code)}
                  />
                ` : null}
              </main>

              <footer className="mt-auto bg-brand-900 text-blue-200 text-xs py-5 px-4">
                <div className="max-w-7xl mx-auto flex flex-wrap justify-between gap-4">
                  <div>
                    <b className="text-white">Pico Connect Demo</b> · ระบบรับเรื่องร้องเรียนและสัญญาณเตือนผู้ประกอบการสินเชื่อพิโกไฟแนนซ์<br />
                    สอดคล้องโครงสร้างข้อมูลทะเบียนผู้ประกอบธุรกิจสินเชื่อพิโกไฟแนนซ์ สำนักงานเศรษฐกิจการคลัง (www.1359.go.th)
                  </div>
                  <div className="sm:text-right">
                    ศูนย์รับแจ้งการเงินนอกระบบ สายด่วน <b className="text-white">1359</b> · โทร 0-2169-7127 ถึง 36
                  </div>
                </div>
              </footer>
            </div>
          `}

        <!-- Toast Notification -->
        ${toastMsg ? html`
          <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2 border border-slate-700">
            <${Icon} name="checkCircle" className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>${toastMsg}</span>
          </div>
        ` : null}
      </div>
    `;
  }

  const root = ReactDOM.createRoot(document.getElementById("root"));
  root.render(html`<${App} />`);
})();
