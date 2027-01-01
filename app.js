// Accessible Civic Portal + Split 2-Tone Guided Wizard — Pico Connect (FPO 1359)
(function () {
  const { useState, useEffect, useRef, useMemo } = React;
  const html = htm.bind(React.createElement);

  const POLICY_CREDIT = "ต้นแบบเพื่อการศึกษานโยบายโครงการพัฒนานักบริหารการเปลี่ยนแปลงรุ่นใหม่ รุ่นที่ 18";

  // ==================== CRISP LUCIDE-STYLE SVG ICON LIBRARY (ZERO EMOTICONS) ====================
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
    bookOpen: "M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z",
    info: "M12 12m-10 0a10 10 0 1 0 20 0a10 10 0 1 0 -20 0 M12 16v-4 M12 8h.01",
    penTool: "M12 19l7-7 3 3-7 7-3-3z M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z M2 2l7.586 7.586",
  };

  function Icon({ name, className = "w-5 h-5" }) {
    const d = ICON_PATHS[name] || ICON_PATHS.info;
    return html`
      <svg className=${className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

  // ==================== 3-ICON e-KYC BRAND BADGES ====================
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
    paotang: { id: "paotang", name: "เป๋าตัง", subtitle: "Paotang Digital ID · ธนาคารกรุงไทย", sampleNid: "1809900412581", sampleName: "นายสมศักดิ์ เป๋าตังยืนยัน" },
    thangrat: { id: "thangrat", name: "ทางรัฐ", subtitle: "Thang Rat · สำนักงานพัฒนารัฐบาลดิจิทัล", sampleNid: "1800500821194", sampleName: "นางสาวสุพัตรา ทางรัฐยืนยัน" },
    thaid: { id: "thaid", name: "ThaiD", subtitle: "กรมการปกครอง · กระทรวงมหาดไทย", sampleNid: "1100800123456", sampleName: "นายสมหมาย ยืนยันสิทธิ์" },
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
      accent: "bg-blue-50 border-blue-200 text-blue-900 hover:bg-blue-100",
    },
    prosecutor: {
      name: "สำนักงานคุ้มครองสิทธิและช่วยเหลือทางกฎหมายแก่ประชาชน (สคช.) สำนักงานอัยการสูงสุด",
      scope: "ขอรับคำปรึกษาทางกฎหมาย การไกล่เกลี่ยประนอมข้อพิพาทหนี้สิน และการช่วยเหลือทางอรรถคดีแก่ประชาชน",
      hotline: "สายด่วนอัยการ 1157",
      email: "lawaid@ago.go.th",
      website: "https://www.ago.go.th",
      websiteLabel: "สำนักงานอัยการสูงสุด / สคช. (www.ago.go.th)",
      address: "ศูนย์ราชการเฉลิมพระเกียรติฯ อาคารราชบุรีดิเรกฤทธิ์ (อาคาร A) ถ.แจ้งวัฒนะ เขตหลักสี่ กรุงเทพฯ 10210 และสำนักงานอัยการคุ้มครองสิทธิฯ ประจำทุกจังหวัด",
      mapQuery: "สำนักงานคุ้มครองสิทธิและช่วยเหลือทางกฎหมายแก่ประชาชน สำนักงานอัยการสูงสุด แจ้งวัฒนะ",
      icon: "scale",
      accent: "bg-indigo-50 border-indigo-200 text-indigo-900 hover:bg-indigo-100",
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
      accent: "bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100",
    },
    ocpb: {
      name: "สำนักงานคณะกรรมการคุ้มครองผู้บริโภค (สคบ. / OCPB)",
      scope: "ร้องเรียนด้านสัญญาเงินกู้ที่ไม่เป็นธรรม ค่าธรรมเนียมแฝง การโฆษณาชวนเชื่อเกินจริง หรือการไม่ส่งมอบคู่ฉบับสัญญา/ใบเสร็จรับเงิน",
      hotline: "สายด่วน สคบ. 1166",
      website: "https://complaint.ocpb.go.th",
      websiteLabel: "ระบบรับเรื่องร้องทุกข์ผู้บริโภค สคบ. (complaint.ocpb.go.th)",
      address: "120 หมู่ 3 ชั้น 5 อาคารรัฐประศาสนภักดี (อาคาร B) ศูนย์ราชการเฉลิมพระเกียรติฯ ถ.แจ้งวัฒนะ แขวงทุ่งสองห้อง เขตหลักสี่ กรุงเทพฯ 10210",
      mapQuery: "สำนักงานคณะกรรมการคุ้มครองผู้บริโภค ศูนย์ราชการ แจ้งวัฒนะ อาคาร B",
      icon: "clipboardList",
      accent: "bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100",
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
      accent: "bg-violet-50 border-violet-200 text-violet-900 hover:bg-violet-100",
    },
  };

  function getThaiNowTimestamp() {
    const now = new Date();
    const beYear = now.getFullYear() + 543;
    const pad = n => String(n).padStart(2, "0");
    return `${beYear}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  }

  // ==================== SHARED ACCESSIBLE CIVIC CHROME (BANNER + HEADER + STICKY TABS + FOOTER) ====================
  function CivicChrome({ activeView, onNavigate, children }) {
    const navTabs = [
      { id: "landing", label: "หน้าหลัก 1359", icon: "home" },
      { id: "home", label: "ตรวจสอบผู้ประกอบการ", icon: "map" },
      { id: "complaint", label: "แจ้งเรื่องร้องเรียน", icon: "megaphone" },
      { id: "tracking", label: "ติดตามสถานะเคส", icon: "search" },
      { id: "officer", label: "เจ้าหน้าที่ สศค.", icon: "shield" },
    ];

    return html`
      <div className="min-h-screen flex flex-col bg-white">
        <!-- 1. Top Navy Announcement Bar (Policy Study Credit) -->
        <div className="bg-navy-900 text-blue-100 text-sm py-2.5 px-4 border-b border-white/10">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-white">${POLICY_CREDIT}</span>
            <span className="inline-flex items-center gap-1.5 text-blue-200 text-xs sm:text-sm">
              <${Icon} name="phone" className="w-4 h-4 text-amber-300" />
              สายด่วนศูนย์แจ้งการเงินนอกระบบ <b className="text-white">1359</b>
            </span>
          </div>
        </div>

        <!-- 2. Spacious White Brand Header (80px+, NO "React+Tailwind" text) -->
        <header className="bg-white border-b border-slate-200 px-4 py-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 cursor-pointer" onClick=${() => onNavigate("landing")}>
              <div className="w-13 h-13 w-12 h-12 rounded-full bg-white border border-brand-200 p-1 flex items-center justify-center shadow-xs shrink-0">
                <img src="/mof-seal.svg" alt="ตราสัญลักษณ์กระทรวงการคลัง" className="w-full h-full object-contain" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-extrabold text-xl text-brand-700 leading-tight">ศูนย์แจ้งการเงินนอกระบบ 1359</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-xs font-bold">Pico Connect</span>
                </div>
                <div className="text-sm text-slate-600">สำนักงานเศรษฐกิจการคลัง (สศค.) กระทรวงการคลัง</div>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <a
                href="tel:1359"
                className="inline-flex items-center justify-center gap-2 min-h-[50px] px-5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm sm:text-base font-bold shadow-xs transition"
              >
                <${Icon} name="phone" className="w-4 h-4" />
                CALL CENTER 1359
              </a>
              <button
                type="button"
                onClick=${() => onNavigate("complaint")}
                className="inline-flex items-center justify-center gap-2 min-h-[50px] px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm sm:text-base font-bold shadow-sm transition"
              >
                <${Icon} name="megaphone" className="w-4 h-4" />
                ร้องเรียนสินเชื่อ พิโกไฟแนนซ์
              </button>
            </div>
          </div>
        </header>

        <!-- 3. Sticky Full-Width 5-Tab Navigation Bar (60px, 4px active underline) -->
        <nav className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-xs">
          <div className="max-w-7xl mx-auto px-2 sm:px-4 grid grid-cols-2 sm:grid-cols-5">
            ${navTabs.map(tab => {
              const isActive = activeView === tab.id;
              return html`
                <button
                  key=${tab.id}
                  type="button"
                  onClick=${() => onNavigate(tab.id)}
                  className=${`civic-nav-tab inline-flex items-center justify-center gap-2 px-3 py-2 text-sm sm:text-base ${isActive ? "active" : "text-slate-700 hover:bg-slate-50 font-semibold"}`}
                >
                  <${Icon} name=${tab.icon} className="w-4 h-4 shrink-0" />
                  <span className="truncate">${tab.label}</span>
                </button>
              `;
            })}
          </div>
        </nav>

        <!-- 4. Main Content -->
        <main className="flex-1">${children}</main>

        <!-- 5. Deep Navy 4-Column Civic Footer -->
        <footer className="bg-navy-900 text-blue-100 mt-auto">
          <div className="max-w-7xl mx-auto px-6 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
            <div className="space-y-2">
              <div className="text-white font-bold text-base">ศูนย์แจ้งการเงินนอกระบบ 1359</div>
              <p className="text-blue-200 leading-relaxed">
                ระบบรับเรื่องร้องทุกข์และเฝ้าระวังผู้ประกอบธุรกิจสินเชื่อรายย่อยระดับจังหวัดภายใต้การกำกับ (พิโกไฟแนนซ์)
              </p>
            </div>
            <div className="space-y-2">
              <div className="text-white font-bold text-base">บริการสำหรับประชาชน</div>
              <ul className="space-y-1.5 text-blue-200">
                <li><button onClick=${() => onNavigate("home")} className="hover:text-white hover:underline">ตรวจสอบรายชื่อผู้ได้รับอนุญาต 77 จังหวัด</button></li>
                <li><button onClick=${() => onNavigate("complaint")} className="hover:text-white hover:underline">แจ้งเรื่องร้องเรียนออนไลน์</button></li>
                <li><button onClick=${() => onNavigate("tracking")} className="hover:text-white hover:underline">ติดตามสถานะเคส & ติดต่อหน่วยงาน</button></li>
              </ul>
            </div>
            <div className="space-y-2">
              <div className="text-white font-bold text-base">ช่องทางติดต่อ สศค.</div>
              <div className="text-blue-200 space-y-1">
                <div>สายด่วน: <b className="text-white">1359</b></div>
                <div>โทรศัพท์: 0-2169-7127 ถึง 36</div>
                <div>สำนักงานเศรษฐกิจการคลัง ถ.พระรามที่ 6 พญาไท กทม. 10400</div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-white font-bold text-base">ข้อมูลโครงการต้นแบบ</div>
              <p className="text-amber-200 font-semibold leading-relaxed">
                ${POLICY_CREDIT}
              </p>
              <p className="text-xs text-blue-300">ข้อมูลผู้ประกอบการในระบบเป็นข้อมูลตัวอย่างเพื่อการศึกษาและสาธิต</p>
            </div>
          </div>
          <div className="border-t border-white/15 py-4 px-6 text-center text-xs text-blue-300">
            ${POLICY_CREDIT} · กองนโยบายพัฒนาระบบการเงินภาคประชาชน สำนักงานเศรษฐกิจการคลัง
          </div>
        </footer>
      </div>
    `;
  }

  // ==================== LANDING PAGE (OFFICIAL MOF / FPO + AI SCREENING SEARCH BAR) ====================
  function LandingPage({ onNavigate, onOpenComplaint, showToast }) {
    const [aiQuery, setAiQuery] = useState("");
    const [aiLoading, setAiLoading] = useState(false);
    const [aiNotFoundModal, setAiNotFoundModal] = useState(null);

    async function handleAiScreen(e) {
      if (e) e.preventDefault();
      const q = aiQuery.trim();
      if (!q) {
        if (showToast) showToast("กรุณากรอกชื่อบริษัทหรือชื่อแอปพลิเคชันปล่อยสินเชื่อ");
        return;
      }
      setAiLoading(true);
      try {
        const res = await fetch(`/api/ai-screen?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (!res.ok) {
          if (showToast) showToast(data.error || "ไม่สามารถตรวจสอบรายชื่อได้");
          return;
        }
        if (data.matched && data.top_match) {
          const best = data.top_match;
          if (showToast) {
            showToast(`คัดกรองพบในบัญชีพิโกไฟแนนซ์: ${best.name} (${best.match_score}%) — กำลังนำไปยังหน้าแจ้งเรื่องร้องเรียน`);
          }
          onOpenComplaint({
            provinceId: best.province_id,
            operatorId: best.id,
            aiMatchedName: best.name,
            aiLicenseNo: best.license_no,
            aiMatchScore: best.match_score,
            aiQuery: q,
          });
        } else {
          setAiNotFoundModal(data);
        }
      } finally {
        setAiLoading(false);
      }
    }

    const quickCards = [
      {
        img: "/hero-fpo.jpg",
        title: "ตรวจสอบรายชื่อผู้ได้รับอนุญาต",
        desc: "ค้นหาผู้ประกอบธุรกิจสินเชื่อพิโกไฟแนนซ์และพิโกพลัสที่ได้รับอนุญาตครบ 77 จังหวัด นำร่องจังหวัดนครศรีธรรมราช",
        cta: "เปิดแผนที่ตรวจสอบ",
        action: () => onNavigate("home"),
      },
      {
        img: "/feature-complaint.jpg",
        title: "แจ้งเรื่องร้องเรียนออนไลน์",
        desc: "ยื่นคำร้องแบบทีละขั้นตอน เลือกได้หลายประเด็น พูดเพื่อพิมพ์ข้อความ แนบหลักฐาน/ใบแจ้งความ และยืนยันตัวตนดิจิทัล",
        cta: "เริ่มแจ้งเรื่องร้องเรียน",
        action: () => onNavigate("complaint"),
      },
      {
        img: "/feature-tracking.jpg",
        title: "ติดตามสถานะ & ติดต่อหน่วยงาน",
        desc: "ตรวจสอบความคืบหน้าเคสแบบเรียลไทม์ แนบหลักฐานเพิ่มเติมในประวัติ และเข้าถึงช่องทางตำรวจ อัยการ ศูนย์ดำรงธรรม สคส.",
        cta: "ติดตามสถานะเคส",
        action: () => onNavigate("tracking"),
      },
    ];

    return html`
      <div>
        <!-- TOP BAR: คัดกรองบริษัท / แอปปล่อยสินเชื่อ (ย้ายขึ้นมาบนสุด) -->
        <section className="bg-brand-50 border-b border-brand-200 py-6 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <form id="ai-screen-form" onSubmit=${handleAiScreen} className="rounded-2xl border-2 border-brand-300 bg-white p-4 sm:p-5 shadow-md space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-extrabold text-base sm:text-lg text-navy-900 flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-brand-600 text-white">
                    <${Icon} name="search" className="w-5 h-5" />
                  </span>
                  คัดกรองบริษัท / แอปปล่อยสินเชื่อ
                </div>
                <span className="px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-xs font-bold text-brand-700">
                  ตรวจเทียบทะเบียนพิโกไฟแนนซ์ (สินเชื่อรายย่อยระดับจังหวัดภายใต้การกำกับ)
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  id="ai-screen-input"
                  type="text"
                  value=${aiQuery}
                  onInput=${e => setAiQuery(e.target.value)}
                  placeholder="พิมพ์ชื่อบริษัท หรือชื่อแอปปล่อยเงินกู้ เช่น บจก. นครศรี พิโก ไฟแนนซ์, เงินด่วนไว..."
                  className="flex-1 min-h-[54px] rounded-xl border-2 border-slate-300 bg-white px-4 py-2.5 text-base focus:outline-none focus:border-brand-600"
                />
                <button
                  type="submit"
                  id="ai-screen-btn"
                  disabled=${aiLoading}
                  className="inline-flex items-center justify-center gap-2 min-h-[54px] px-7 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-base shadow-sm disabled:opacity-60 transition shrink-0"
                >
                  <${Icon} name="shieldCheck" className="w-5 h-5" />
                  ${aiLoading ? "กำลังคัดกรอง..." : "ตรวจสอบและคัดกรอง"}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>ลองค้นหาตัวอย่าง:</span>
                <button type="button" onClick=${() => setAiQuery("บจก. นครศรี พิโก ไฟแนนซ์")} className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 hover:border-brand-400 font-semibold text-brand-700">
                  บจก. นครศรี พิโก ไฟแนนซ์ (มีใบอนุญาต)
                </button>
                <button type="button" onClick=${() => setAiQuery("แอปเงินด่วนทันใจ 24 ชม.")} className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 hover:border-red-400 font-semibold text-red-700">
                  แอปเงินด่วนทันใจ 24 ชม. (ไม่มีในทะเบียน)
                </button>
              </div>
            </form>
          </div>
        </section>

        <!-- Official Hero Banner with Ministry of Finance Seal + 3D Protection Visual -->
        <section className="bg-[#EAF2FE] pt-8">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="rounded-t-3xl overflow-hidden shadow-lg border border-b-0 border-brand-200 bg-gradient-to-r from-[#0D1730] via-[#013478] to-[#02449B] grid md:grid-cols-12 items-center">
              <div className="md:col-span-5 p-8 sm:p-10 flex flex-col items-center text-center text-white">
                <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-white p-2.5 shadow-2xl ring-4 ring-amber-300/60 flex items-center justify-center">
                  <img src="/mof-seal.svg" alt="ตราสัญลักษณ์กระทรวงการคลัง" className="w-full h-full object-contain" />
                </div>
                <div className="mt-5 font-extrabold text-lg sm:text-xl tracking-tight text-white">กระทรวงการคลัง</div>
                <div className="text-sm text-blue-100 mt-0.5">สำนักงานเศรษฐกิจการคลัง (สศค.)</div>
                <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 border border-white/25 text-xs font-bold text-amber-200">
                  ศูนย์แจ้งการเงินนอกระบบ · สายด่วน 1359
                </div>
              </div>
              <div className="md:col-span-7 h-full bg-white">
                <img src="/hero-fpo.jpg" alt="ระบบคุ้มครองผู้บริโภคสินเชื่อพิโกไฟแนนซ์ 77 จังหวัด" className="w-full h-full max-h-[380px] object-cover" />
              </div>
            </div>
          </div>

          <div className="bg-white border-y border-slate-200 py-8 px-4 sm:px-6">
            <div className="max-w-6xl mx-auto">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="max-w-3xl">
                  <h1 className="text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight leading-snug">
                    ศูนย์แจ้งการเงินนอกระบบ สำนักงานเศรษฐกิจการคลัง โทรสายด่วน 1359
                  </h1>
                  <p className="text-base sm:text-lg text-slate-600 mt-2">
                    คุ้มครองประชาชนผู้กู้สินเชื่อพิโกไฟแนนซ์ ตรวจสอบใบอนุญาต 77 จังหวัด แจ้งเรื่องร้องเรียนพร้อมหลักฐาน และติดตามผลได้ในที่เดียว
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 shrink-0">
                  <button
                    type="button"
                    onClick=${() => onNavigate("complaint")}
                    className="inline-flex items-center justify-center gap-2 min-h-[54px] px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-base shadow-md transition"
                  >
                    <${Icon} name="megaphone" className="w-5 h-5" />
                    แจ้งเรื่องร้องเรียนทันที
                  </button>
                  <button
                    type="button"
                    onClick=${() => onNavigate("home")}
                    className="inline-flex items-center justify-center gap-2 min-h-[54px] px-6 rounded-xl border-2 border-brand-600 bg-white hover:bg-brand-50 text-brand-700 font-bold text-base transition"
                  >
                    <${Icon} name="map" className="w-5 h-5" />
                    ตรวจชื่อผู้ได้รับอนุญาต
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Not Found -> Call 1359 Pop-up Modal -->
          ${aiNotFoundModal ? html`
            <div id="ai-call-1359-modal" className="fixed inset-0 z-50 bg-navy-900/70 backdrop-blur-xs flex items-center justify-center p-4" onClick=${() => setAiNotFoundModal(null)}>
              <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden" onClick=${e => e.stopPropagation()}>
                <div className="bg-gradient-to-r from-red-700 to-red-600 px-6 py-5 text-white flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
                      <${Icon} name="alertTriangle" className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-lg leading-snug">ไม่พบชื่อบริษัท / แอปในบัญชีพิโกไฟแนนซ์</h3>
                      <div className="text-xs text-red-100 mt-0.5">โปรดติดต่อสายด่วนศูนย์แจ้งการเงินนอกระบบ 1359</div>
                    </div>
                  </div>
                  <button onClick=${() => setAiNotFoundModal(null)} className="p-1.5 rounded-full hover:bg-white/20 text-white">
                    <${Icon} name="x" className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-4">
                  <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-900 leading-relaxed">
                    ระบบคัดกรองไม่พบชื่อ <b>“${aiNotFoundModal.query}”</b> ในบัญชีรายชื่อผู้ประกอบธุรกิจ<b>สินเชื่อพิโกไฟแนนซ์ (สินเชื่อรายย่อยระดับจังหวัดภายใต้การกำกับ)</b> ที่ได้รับอนุญาตจากกระทรวงการคลัง
                  </div>

                  <div className="text-sm text-slate-600 leading-relaxed">
                    ผู้ให้บริการรายนี้อาจเข้าข่าย <b>เงินกู้นอกระบบ แอปเงินกู้เถื่อน หรือแอบอ้างชื่อบริษัท</b> แนะนำให้หยุดโอนเงินหรือให้ข้อมูลส่วนตัว และโทรปรึกษาเจ้าหน้าที่โดยด่วน
                  </div>

                  <a
                    href="tel:1359"
                    id="modal-call-1359-btn"
                    className="w-full min-h-[56px] px-6 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-lg shadow-md flex items-center justify-center gap-2.5 transition"
                  >
                    <${Icon} name="phone" className="w-6 h-6" />
                    โทร Call Center 1359 ทันที
                  </a>

                  <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                    <a
                      href="tel:1441"
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold flex items-center justify-center gap-1.5"
                    >
                      <${Icon} name="shield" className="w-4 h-4 text-brand-600" />
                      สายด่วนตำรวจไซเบอร์ 1441
                    </a>
                    <button
                      type="button"
                      onClick=${() => {
                        const qText = aiNotFoundModal.query;
                        setAiNotFoundModal(null);
                        onOpenComplaint({ issue: "impersonation", aiQuery: qText });
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-red-700 font-bold flex items-center justify-center gap-1.5"
                    >
                      <${Icon} name="megaphone" className="w-4 h-4" />
                      แจ้งเบาะแสแอบอ้าง / นอกระบบ
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ` : null}
        </section>

        <!-- 3-Column Quick Service Cards with Large 180px Circular Mascots (Tinted Band) -->
        <section className="bg-brand-50 py-16 px-4 sm:px-6 border-b border-slate-200">
          <div className="max-w-6xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900">บริการหลักสำหรับประชาชน</h2>
              <p className="text-base text-slate-600 mt-2">ออกแบบให้อ่านง่าย ใช้งานสะดวกในทุกอุปกรณ์ พร้อมผู้ช่วยแนะนำขั้นตอนการแนบหลักฐาน</p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              ${quickCards.map(card => html`
                <div key=${card.title} className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition overflow-hidden flex flex-col">
                  <div className="w-full h-48 overflow-hidden bg-slate-100 border-b border-slate-100">
                    <img src=${card.img} alt=${card.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-6 flex flex-col flex-1 text-left">
                    <h3 className="text-xl font-bold text-navy-900 mb-2">${card.title}</h3>
                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-6">${card.desc}</p>
                    <button
                      type="button"
                      onClick=${card.action}
                      className="mt-auto w-full min-h-[50px] px-5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-base inline-flex items-center justify-center gap-2 transition"
                    >
                      ${card.cta} <${Icon} name="arrowRight" className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              `)}
            </div>
          </div>
        </section>

        <!-- Architectural Stats Band (Clean 1px Dividers) -->
        <section className="bg-white py-16 px-4 sm:px-6 border-b border-slate-200">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 mb-8 text-center">ภาพรวมการกำกับดูแลสินเชื่อพิโกไฟแนนซ์</h2>
            <div className="grid md:grid-cols-3 border-y border-slate-300 divide-y md:divide-y-0 md:divide-x divide-slate-300">
              <div className="py-8 px-6 text-center">
                <div className="text-4xl sm:text-5xl font-extrabold text-brand-700">1,200+</div>
                <div className="text-base font-bold text-slate-800 mt-2">ผู้ประกอบการที่ได้รับอนุญาต</div>
                <div className="text-sm text-slate-500 mt-1">ครอบคลุมทะเบียน 77 จังหวัดทั่วประเทศ</div>
              </div>
              <div className="py-8 px-6 text-center">
                <div className="text-4xl sm:text-5xl font-extrabold text-emerald-700">36% / ปี</div>
                <div className="text-base font-bold text-slate-800 mt-2">เพดานดอกเบี้ยและค่าธรรมเนียมรวม</div>
                <div className="text-sm text-slate-500 mt-1">ลดต้นลดดอก (Effective Rate) ตามประกาศ กค.</div>
              </div>
              <div className="py-8 px-6 text-center">
                <div className="text-4xl sm:text-5xl font-extrabold text-navy-900">นครศรีธรรมราช</div>
                <div className="text-base font-bold text-slate-800 mt-2">จังหวัดนำร่องโครงการ</div>
                <div className="text-sm text-slate-500 mt-1">เชื่อมโยงข้อมูลร้องทุกข์และกำกับดูแลส่วนภูมิภาค</div>
              </div>
            </div>
          </div>
        </section>

        <!-- 4 Core 1359 Service Categories + Related Laws (Tinted Band) -->
        <section className="bg-brand-50 py-14 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-10">
            <div>
              <h2 className="text-2xl font-extrabold text-navy-900 mb-5">หมวดหมู่บริการศูนย์แจ้งการเงินนอกระบบ (1359)</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                ${[
                  ["สินเชื่อรายย่อยระดับจังหวัดภายใต้การกำกับ", "พิโกไฟแนนซ์ และ พิโกพลัส", "building", "home"],
                  ["หนี้นอกระบบ", "ไกล่เกลี่ยและประสานงานหน่วยงาน", "scale", "tracking"],
                  ["การกู้ยืมเงินที่เป็นการฉ้อโกง (แชร์ลูกโซ่)", "แจ้งเบาะแสและหลักฐานออนไลน์", "alertTriangle", "complaint"],
                  ["สถาบันการเงินประชาชน", "ข้อมูลการส่งเสริมและกำกับดูแล", "landmark", "home"],
                ].map(([t, d, ic, target]) => html`
                  <button
                    key=${t}
                    type="button"
                    onClick=${() => onNavigate(target)}
                    className="bg-white rounded-2xl border border-slate-200 p-5 text-left hover:border-brand-500 hover:shadow-md transition"
                  >
                    <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-3">
                      <${Icon} name=${ic} className="w-6 h-6" />
                    </div>
                    <div className="font-bold text-navy-900 text-base leading-snug">${t}</div>
                    <div className="text-sm text-slate-500 mt-1">${d}</div>
                  </button>
                `)}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h3 className="text-xl font-bold text-navy-900 mb-4 flex items-center gap-2">
                <${Icon} name="bookOpen" className="w-5 h-5 text-brand-600" />
                กฎหมายและประกาศกระทรวงการคลังที่เกี่ยวข้อง
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-bold text-brand-700 mb-1">ประกาศกระทรวงการคลัง</div>
                  <div className="text-slate-600">กำหนดหลักเกณฑ์และเพดานดอกเบี้ยธุรกิจสินเชื่อพิโกไฟแนนซ์</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-bold text-brand-700 mb-1">พ.ร.บ. การทวงถามหนี้ พ.ศ. 2558</div>
                  <div className="text-slate-600">ห้ามข่มขู่ ประจาน หรือทวงหนี้กับบุคคลที่ไม่ใช่ลูกหนี้</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-bold text-brand-700 mb-1">พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA)</div>
                  <div className="text-slate-600">คุ้มครองข้อมูลบัตรประชาชนและรายชื่อผู้ติดต่อในมือถือ</div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="font-bold text-brand-700 mb-1">พ.ร.บ. ห้ามเรียกดอกเบี้ยเกินอัตรา</div>
                  <div className="text-slate-600">กำหนดโทษทางอาญาสำหรับการเรียกดอกเบี้ยเกินเพดานกฎหมาย</div>
                </div>
              </div>
            </div>
          </div>
        </section>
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
      { id: "nakhon-si-thammarat", label: "นครศรีธรรมราช (นำร่อง)" },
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
      <div>
        <!-- Civic Tinted Page Header Band -->
        <div className="bg-brand-50 border-b border-slate-200 py-8 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex w-16 h-16 rounded-full bg-white border border-brand-200 p-1.5 shadow-xs items-center justify-center shrink-0">
                <img src="/mof-seal.svg" alt="ตราสัญลักษณ์กระทรวงการคลัง" className="w-full h-full object-contain" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">ตรวจสอบผู้ประกอบการที่ได้รับอนุญาต (77 จังหวัด)</h1>
                <p className="text-base text-slate-600 mt-1">เลือกจังหวัดบนแผนที่ประเทศไทยเพื่อตรวจสถานะใบอนุญาตก่อนกู้เงิน (จังหวัดนำร่อง: นครศรีธรรมราช)</p>
              </div>
            </div>
            <button
              type="button"
              onClick=${() => onOpenComplaint({ provinceId: selectedProvinceId })}
              className="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-base shadow-sm transition"
            >
              <${Icon} name="megaphone" className="w-5 h-5" />
              กดแจ้งเรื่องร้องเรียน
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid lg:grid-cols-12 gap-6">
          <!-- Left: 77-Province Map -->
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-bold text-navy-900 text-lg">เลือกจังหวัดของคุณ</h2>
              <span className="px-3 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-xs font-bold">77 จังหวัด</span>
            </div>

            <div className="relative bg-brand-50/50 rounded-2xl border border-slate-200 p-3">
              <div ref=${tipRef} className="map-tooltip"></div>
              <svg ref=${svgRef} id="thailand-dot-map" className="map-svg" viewBox="0 0 320 540" aria-label="แผนที่ประเทศไทย 77 จังหวัด"></svg>
              <div className="flex items-center justify-center gap-4 text-xs text-slate-600 mt-2">
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#3256A9]"></span> 77 จังหวัด</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-brand-600 ring-2 ring-amber-400"></span> นำร่อง</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-red-700"></span> เลือกอยู่</span>
              </div>
              <div className="mt-2.5 pt-2.5 border-t border-slate-200 flex items-center justify-between text-sm">
                <span className="text-slate-600">กำลังแสดงจังหวัด</span>
                <span id="selected-province-pill" className="px-3 py-0.5 rounded-full bg-brand-600 text-white font-bold">
                  ${selectedProvinceId === "all" ? "ทุกจังหวัด" : (selectedProvObj ? selectedProvObj.name : "นครศรีธรรมราช")}
                </span>
              </div>
            </div>

            <div className="mt-4">
              <div className="text-sm font-bold text-slate-700 mb-2">จังหวัดนำร่องและจังหวัดยอดนิยม</div>
              <div className="flex flex-wrap gap-2">
                ${quickChips.map(c => html`
                  <button
                    key=${c.id}
                    type="button"
                    onClick=${() => setSelectedProvinceId(c.id)}
                    className=${`px-3.5 py-2 rounded-xl text-sm font-bold border transition ${selectedProvinceId === c.id ? "bg-brand-600 text-white border-brand-600" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`}
                  >
                    ${c.label}
                  </button>
                `)}
              </div>
            </div>
          </div>

          <!-- Right: Licensed Operators Directory (8 cols) -->
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-200">
              <h2 id="dir-heading-title" className="font-bold text-brand-700 text-lg sm:text-xl">${headingTitle}</h2>
              <span className="px-3.5 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-sm font-bold">${operators.length} ราย</span>
            </div>

            <div className="space-y-3 mb-5">
              <div className="relative">
                <input
                  type="text"
                  value=${searchQ}
                  onInput=${e => setSearchQ(e.target.value)}
                  placeholder="ค้นหาชื่อนิติบุคคล, อำเภอ, จังหวัด หรือเลขที่ใบอนุญาต (เช่น พก.80)..."
                  className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 pl-11 pr-4 py-2.5 text-base focus:outline-none focus:border-brand-600"
                />
                <span className="absolute left-3.5 top-3.5 text-slate-400"><${Icon} name="search" className="w-5 h-5" /></span>
              </div>
              <div className="flex flex-wrap gap-2">
                ${statusTabs.map(t => html`
                  <button
                    key=${t.id}
                    type="button"
                    onClick=${() => setStatusFilter(t.id)}
                    className=${`px-3.5 py-2 rounded-xl text-sm font-bold border transition ${statusFilter === t.id ? "bg-navy-900 text-white border-navy-900" : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"}`}
                  >
                    ${t.label}
                  </button>
                `)}
              </div>
            </div>

            <div className="space-y-3 flex-1 max-h-[580px] overflow-y-auto pr-1">
              ${loading
                ? html`<div className="text-center py-12 text-base text-slate-400">กำลังโหลดรายชื่อผู้ประกอบการ...</div>`
                : operators.length === 0
                  ? html`<div className="text-center py-12 text-base text-slate-400">ไม่พบผู้ประกอบการตามเงื่อนไขที่เลือก</div>`
                  : operators.map(op => {
                    const st = LICENSE_STATUS[op.license_status] || { text: op.license_status, cls: "bg-slate-100 text-slate-600 border-slate-200" };
                    return html`
                      <div key=${op.id} className="p-4 rounded-2xl border border-slate-200 hover:border-brand-400 bg-white transition">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-navy-900 text-base sm:text-lg">${op.name}</div>
                            <div className="text-sm text-slate-500 mt-0.5">${op.license_type} · ${op.license_no} · ${op.district} จังหวัด${op.province_name}</div>
                          </div>
                          <span className=${`shrink-0 px-3 py-1 rounded-full text-xs font-bold border ${st.cls}`}>${st.text}</span>
                        </div>
                        <div className="text-sm text-slate-600 mt-2">${op.address}</div>
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                          <span className="text-sm text-slate-600">โทรศัพท์: <b>${op.phone || "-"}</b></span>
                          <button
                            type="button"
                            onClick=${() => onOpenComplaint({ provinceId: op.province_id, operatorId: op.id })}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-sm font-bold transition"
                          >
                            <${Icon} name="megaphone" className="w-4 h-4" /> ร้องเรียนรายนี้
                          </button>
                        </div>
                      </div>
                    `;
                  })}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap justify-between gap-2 text-xs text-slate-500">
              <span>แสดงเฉพาะสถานะใบอนุญาตทางการตามทะเบียน 1359.go.th (สีเฝ้าระวังใช้ภายใน สศค. เท่านั้น)</span>
              <span>อัปเดตล่าสุด: ${lastUpdated || "-"}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== SPLIT 2-TONE GUIDED COMPLAINT WIZARD (4 STEPS · 100% FEATURES PRESERVED) ====================
  function ComplaintView({ provinces, issues, initialOpts, showToast, onBack, onSubmitted }) {
    const [wizardStep, setWizardStep] = useState(1); // 1..4
    const [selectedIssues, setSelectedIssues] = useState(() => initialOpts?.issue ? [initialOpts.issue] : ["over_interest"]);
    const [issueDropdownOpen, setIssueDropdownOpen] = useState(false);
    const [issueCustom, setIssueCustom] = useState("");
    const [provinceId, setProvinceId] = useState(() => (initialOpts?.provinceId && initialOpts.provinceId !== "all") ? initialOpts.provinceId : "nakhon-si-thammarat");
    const [operators, setOperators] = useState([]);
    const [operatorVal, setOperatorVal] = useState(() => initialOpts?.operatorId ? String(initialOpts.operatorId) : "");
    const [customOpName, setCustomOpName] = useState("");
    const [circumstance, setCircumstance] = useState("");
    const [description, setDescription] = useState("");

    // Prior agencies & stage
    const [priorAgencies, setPriorAgencies] = useState([]);
    const [priorStage, setPriorStage] = useState("");
    const [priorStageNote, setPriorStageNote] = useState("");

    // Evidence files
    const [checklistTarget, setChecklistTarget] = useState("");
    const [uploadedFiles, setUploadedFiles] = useState([]);
    const fileInputRef = useRef(null);

    // 3-Icon e-KYC & manual identity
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

    // Step 4: Summary Document + PDPA + Sign-off + Live Timestamp
    const [pdpaConsent, setPdpaConsent] = useState(false);
    const [truthChecked, setTruthChecked] = useState(false);
    const [signoffName, setSignoffName] = useState("");
    const [liveTs, setLiveTs] = useState(getThaiNowTimestamp());
    const [submitting, setSubmitting] = useState(false);
    const [showGuidelineModal, setShowGuidelineModal] = useState(false);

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
      if (wizardStep !== 4) return;
      const timer = setInterval(() => setLiveTs(getThaiNowTimestamp()), 1000);
      return () => clearInterval(timer);
    }, [wizardStep]);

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
    const selectedIssueObjs = useMemo(() => selectedIssues.map(id => issues.find(i => i.id === id)).filter(Boolean), [selectedIssues, issues]);

    const mergedGuidelines = useMemo(() => {
      const set = new Set();
      selectedIssueObjs.forEach(i => (i.guidelines || []).forEach(g => set.add(g)));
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
          if (prev.length === 1) { showToast("ต้องเลือกประเด็นร้องเรียนอย่างน้อย 1 ประเด็น"); return prev; }
          return prev.filter(x => x !== id);
        }
        return [...prev, id];
      });
    }

    function togglePriorAgency(label) {
      setPriorAgencies(prev => {
        if (label === "ยังไม่เคยร้องเรียนหน่วยงานอื่น") return prev.includes(label) ? [] : [label];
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
        if (file.size > 8 * 1024 * 1024) { showToast(`ไฟล์ ${file.name} มีขนาดเกิน 8 MB`); return; }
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
      if (sttListening && sttRef.current) { sttRef.current.stop(); return; }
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
      rec.onerror = (e) => setSttStatus(`ไม่สามารถรับเสียงได้ (${e.error}) — ท่านสามารถพิมพ์แก้ไขรายละเอียดได้ตามปกติ`);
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
      if (!res.ok) { showToast(data.error || "ยืนยันตัวตนไม่สำเร็จ"); return; }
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

    function goToStep(next) {
      if (next > 1) {
        if (!selectedIssues.length) { showToast("กรุณาเลือกประเด็นที่ร้องเรียนอย่างน้อย 1 ประเด็น"); return; }
        if (selectedIssues.includes("other") && !issueCustom.trim()) { showToast("กรุณาระบุหัวข้อเรื่องร้องเรียนเพิ่มเติม"); return; }
        if (!description.trim()) { showToast("กรุณากรอกรายละเอียดเหตุการณ์แยกเป็นข้อตามประเด็นที่เลือก"); return; }
      }
      if (next > 2) {
        if (uploadedFiles.length < 1) { showToast("กรุณาแนบหลักฐานประกอบอย่างน้อย 1 ไฟล์ (ขั้นที่ 2)"); return; }
      }
      if (next === 4) {
        if (!kyc.verified) {
          const digits = nidVal.replace(/\D/g, "");
          if (!nameVal.trim() || digits.length !== 13 || !phoneVal.trim() || !addrVal.trim()) {
            showToast("กรุณายืนยันตัวตนดิจิทัล หรือกรอก ชื่อ-นามสกุล เลขบัตรประชาชน 13 หลัก เบอร์โทร และที่อยู่ตามทะเบียนบ้านให้ครบถ้วน");
            return;
          }
        }
        setSignoffName(nameVal.trim() || kyc.full_name || "");
        setLiveTs(getThaiNowTimestamp());
      }
      setWizardStep(next);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    const provObj = provinces.find(p => p.id === provinceId);
    const isCustomOp = operatorVal === "custom" || !operatorVal;
    const opObj = !isCustomOp ? operators.find(o => String(o.id) === String(operatorVal)) : null;
    const opDisplay = opObj ? `${opObj.name} (${opObj.license_no})` : (customOpName.trim() || "ผู้ประกอบการไม่ระบุชื่อ / แอบอ้าง");
    const issueDisplayList = selectedIssueObjs.map(i => (i.id === "other" && issueCustom ? `อื่นๆ: ${issueCustom}` : i.label));
    const stageSummary = [priorStage, priorStageNote.trim()].filter(Boolean).join(" — ");

    function printSummaryDoc() {
      const el = document.getElementById("printable-complaint-doc");
      if (!el) return;
      const w = window.open("", "_blank", "width=820,height=740");
      if (!w) { showToast("กรุณาอนุญาต Pop-up เพื่อพิมพ์เอกสาร PDF"); return; }
      w.document.write(`<!doctype html><html lang="th"><head><meta charset="utf-8"/><title>สรุปบันทึกคำร้องเรียน สศค. 1359</title>
        <style>body{font-family:'Sarabun',sans-serif;padding:32px;color:#0f172a;line-height:1.7;} .sig{margin-top:24px;border-top:1px solid #cbd5e1;padding-top:14px;}</style>
        </head><body>${el.innerHTML}<div class="sig"><b>ลงชื่อผู้ยืนยัน:</b> ${signoffName || "-"}<br/><b>วันเวลาที่บันทึกข้อมูล:</b> ${liveTs}<br/><b>การอนุญาตใช้ข้อมูล:</b> อนุญาตให้เจ้าหน้าที่สำนักงานเศรษฐกิจการคลัง (สศค.) นำข้อมูลไปใช้ช่วยตรวจสอบเรื่องนี้</div></body></html>`);
      w.document.close();
      w.focus();
      w.print();
    }

    async function finalizeSubmit() {
      if (!pdpaConsent || !truthChecked || signoffName.trim().length < 2) return;
      setSubmitting(true);
      try {
        const res = await fetch("/api/complaints", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            issue_types: selectedIssues,
            issue_type: selectedIssues[0],
            issue_custom: issueCustom.trim(),
            circumstance,
            prior_agencies: priorAgencies,
            prior_stage: stageSummary,
            operator_id: opObj ? opObj.id : null,
            operator_name: opObj ? "" : (customOpName.trim() || "ผู้ประกอบการไม่ระบุชื่อ / แอบอ้าง"),
            province_name: provObj ? provObj.name : "นครศรีธรรมราช",
            description: description.trim(),
            complainant_name: nameVal.trim() || kyc.full_name,
            complainant_national_id: nidVal.trim() || kyc.national_id || "",
            complainant_phone: phoneVal.trim(),
            complainant_address: addrVal.trim(),
            complainant_work_address: workAddrVal.trim(),
            kyc_provider: kyc.verified ? kyc.provider : "manual",
            thaid_verified: kyc.verified,
            thaid_ref: kyc.ref || "",
            files: uploadedFiles,
            pdpa_consent: true,
            signoff_name: signoffName.trim(),
            signoff_timestamp: getThaiNowTimestamp(),
          }),
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || "ส่งคำร้องไม่สำเร็จ"); return; }
        showToast(`ลงนามและส่งเรื่องร้องเรียนสำเร็จ! เลขเคส ${data.case_code}`);
        onSubmitted(data.case_code);
      } finally {
        setSubmitting(false);
      }
    }

    const wizardStepsMeta = [
      { num: 1, title: "ประเด็นและรายละเอียดเหตุการณ์", sub: "เลือกได้หลายประเด็น + พูดเพื่อพิมพ์" },
      { num: 2, title: "หน่วยงานที่เคยร้อง & แนบหลักฐาน", sub: "สลิป แชตไลน์ ใบแจ้งความ" },
      { num: 3, title: "ยืนยันตัวตนผู้ร้องเรียน", sub: "ยืนยันตัวตนดิจิทัล หรือกรอกเอง" },
      { num: 4, title: "ตรวจทานและยืนยันส่งเรื่อง", sub: "อ่านทวนข้อมูล อนุญาตใช้ข้อมูล และลงชื่อ" },
    ];

    return html`
      <div className="bg-brand-50 py-8 sm:py-12 px-4 sm:px-6 min-h-[calc(100vh-220px)]">
        <div className="max-w-6xl mx-auto">
          <div className="wizard-card bg-white grid lg:grid-cols-12">
            <!-- LEFT COLUMN: Rich Royal-Blue-to-Navy Guided Sidebar (Silver Entrance Split Card Style) -->
            <div className="lg:col-span-4 wizard-left text-white p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-white p-1.5 shadow-md ring-2 ring-amber-300/70 shrink-0 flex items-center justify-center">
                    <img src="/mof-seal.svg" alt="ตราสัญลักษณ์กระทรวงการคลัง" className="w-full h-full object-contain" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-blue-200">ศูนย์แจ้งการเงินนอกระบบ 1359</div>
                    <h1 className="text-xl font-extrabold leading-snug">แจ้งเรื่องร้องเรียนพิโกไฟแนนซ์</h1>
                  </div>
                </div>

                <!-- 4 Numbered Step Badges -->
                <div className="space-y-3">
                  ${wizardStepsMeta.map(st => {
                    const isCurr = wizardStep === st.num;
                    const isDone = wizardStep > st.num;
                    return html`
                      <button
                        key=${st.num}
                        type="button"
                        onClick=${() => { if (st.num < wizardStep) setWizardStep(st.num); else goToStep(st.num); }}
                        className=${`w-full text-left flex items-start gap-3 p-3 rounded-2xl transition ${isCurr ? "bg-white/18 ring-1 ring-white/40" : "hover:bg-white/10"}`}
                      >
                        <div className=${`w-8 h-8 rounded-full flex items-center justify-center text-sm font-extrabold shrink-0 ${isDone ? "bg-emerald-400 text-navy-900" : (isCurr ? "bg-white text-brand-700" : "bg-white/20 text-white")}`}>
                          ${isDone ? html`<${Icon} name="check" className="w-4 h-4" />` : st.num}
                        </div>
                        <div>
                          <div className="text-sm font-bold text-white leading-snug">${st.title}</div>
                          <div className="text-xs text-blue-200 mt-0.5">${st.sub}</div>
                        </div>
                      </button>
                    `;
                  })}
                </div>
              </div>

              <!-- Translucent Dark Help & Evidence Guideline Box -->
              <div className="rounded-2xl bg-black/25 border border-white/15 p-4 text-xs text-blue-100 space-y-2.5 leading-relaxed">
                <div className="font-bold text-white text-sm flex items-center gap-1.5">
                  <${Icon} name="clipboardList" className="w-4 h-4 text-amber-300" />
                  Guideline หลักฐานที่ควรเตรียม
                </div>
                <div>• สลิปโอนเงิน / สัญญาเงินกู้ / ใบแจ้งยอด</div>
                <div>• <b>บทสนทนาในไลน์ (LINE Chat)</b> หรือไฟล์เสียง</div>
                <div>• <b>ใบแจ้งความ / บันทึกประจำวัน</b> และ <b>หลักฐานประกอบการแจ้งความ</b></div>
                <button
                  type="button"
                  onClick=${() => setShowGuidelineModal(true)}
                  className="mt-1 inline-flex items-center gap-1.5 text-amber-300 hover:underline font-bold"
                >
                  ดูตาราง Guideline หลักฐานครบทุกประเด็น <${Icon} name="arrowRight" className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <!-- RIGHT COLUMN: Spacious Accessible White Form with Progress Bar -->
            <div className="lg:col-span-8 p-6 sm:p-9 flex flex-col justify-between">
              <div className="space-y-6">
                <!-- Top Step Progress Bar -->
                <div>
                  <div className="flex items-center justify-between text-sm font-bold text-slate-600 mb-2">
                    <span>ขั้นตอนที่ ${wizardStep} จาก 4 · <span className="text-brand-700">${wizardStepsMeta[wizardStep - 1].title}</span></span>
                    <span>${Math.round((wizardStep / 4) * 100)}%</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full rounded-full bg-brand-600 transition-all duration-300" style=${{ width: `${(wizardStep / 4) * 100}%` }}></div>
                  </div>
                </div>

                ${initialOpts?.aiMatchedName ? html`
                  <div id="ai-matched-banner" className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-start gap-2.5">
                    <${Icon} name="checkCircle" className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <b>คัดกรองพบในบัญชีพิโกไฟแนนซ์ที่ได้รับอนุญาต:</b> ${initialOpts.aiMatchedName} (${initialOpts.aiLicenseNo}) — เลือกบริษัทและจังหวัดให้ท่านอัตโนมัติแล้ว
                    </div>
                  </div>
                ` : null}

                <!-- ==================== STEP 1: ISSUES, PROVINCE, CIRCUMSTANCE, DETAILS + STT ==================== -->
                ${wizardStep === 1 ? html`
                  <div className="space-y-5">
                    <!-- 1. Multi-Select Dropdown -->
                    <div ref=${dropdownRef} className="relative">
                      <label className="block text-base font-bold text-navy-900 mb-1.5">
                        1. ประเด็นที่ร้องเรียน (เลือกได้หลายรายการ) <span className="text-red-600">*</span>
                      </label>
                      <button
                        type="button"
                        id="cmp-issue-multiselect-trigger"
                        onClick=${() => setIssueDropdownOpen(v => !v)}
                        className="w-full min-h-[52px] rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2.5 text-left flex items-center justify-between gap-2 focus:border-brand-600"
                      >
                        <div className="flex flex-wrap gap-1.5">
                          ${selectedIssueObjs.map(iss => html`
                            <span key=${iss.id} className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-brand-50 text-brand-700 border border-brand-200 text-sm font-bold">
                              ${iss.label}
                              <span role="button" onClick=${e => { e.stopPropagation(); toggleIssue(iss.id); }} className="hover:text-red-600 cursor-pointer ml-0.5">
                                <${Icon} name="x" className="w-3.5 h-3.5" />
                              </span>
                            </span>
                          `)}
                        </div>
                        <${Icon} name="chevronDown" className=${`w-5 h-5 text-slate-500 shrink-0 transition ${issueDropdownOpen ? "rotate-180" : ""}`} />
                      </button>

                      ${issueDropdownOpen ? html`
                        <div id="cmp-issue-multiselect-menu" className="absolute z-30 mt-1.5 w-full rounded-xl border-2 border-slate-200 bg-white shadow-xl p-2 max-h-72 overflow-y-auto">
                          <div className="px-3 py-1.5 text-xs font-bold text-slate-400 border-b border-slate-100 mb-1">
                            เลือกได้หลายรายการ (${selectedIssues.length} รายการที่เลือก)
                          </div>
                          ${issues.map(iss => {
                            const checked = selectedIssues.includes(iss.id);
                            return html`
                              <label key=${iss.id} className=${`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer text-base transition ${checked ? "bg-brand-50 text-brand-800 font-bold" : "hover:bg-slate-50 text-slate-700"}`}>
                                <input type="checkbox" checked=${checked} onChange=${() => toggleIssue(iss.id)} className="w-5 h-5 rounded text-brand-600" />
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
                          className="mt-2.5 w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-3.5 py-2 text-base"
                        />
                      ` : null}
                    </div>

                    <!-- Province & Operator -->
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-base font-bold text-navy-900 mb-1.5">จังหวัดที่เกิดเหตุ <span className="text-red-600">*</span></label>
                        <select id="cmp-province" value=${provinceId} onChange=${e => setProvinceId(e.target.value)} className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 px-3 py-2 text-base bg-white">
                          ${sortedProvs.map(p => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-base font-bold text-navy-900 mb-1.5">ผู้ประกอบการที่ถูกร้องเรียน</label>
                        <select id="cmp-operator" value=${operatorVal} onChange=${e => setOperatorVal(e.target.value)} className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 px-3 py-2 text-base bg-white">
                          ${operators.map(o => html`<option key=${o.id} value=${o.id}>${o.name} (${o.license_no})</option>`)}
                          <option value="custom">ไม่พบในรายชื่อ / แอบอ้างไม่มีใบอนุญาต</option>
                        </select>
                      </div>
                    </div>

                    ${operatorVal === "custom" ? html`
                      <div>
                        <label className="block text-base font-bold text-navy-900 mb-1.5">ระบุชื่อบริษัท / เพจ / แอป ที่แอบอ้างหรือไม่มีในรายชื่อ</label>
                        <input type="text" value=${customOpName} onInput=${e => setCustomOpName(e.target.value)} placeholder="เช่น เพจเงินด่วนแอบอ้างชื่อบริษัท..." className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 px-3.5 py-2 text-base" />
                      </div>
                    ` : null}

                    <!-- Notable Circumstance -->
                    <div>
                      <label className="block text-base font-bold text-navy-900 mb-1.5">พฤติการณ์ที่ควรทราบ (เพื่อเป็นประโยชน์ต่อสำนวนและการดำเนินการ)</label>
                      <select id="cmp-circumstance" value=${circumstance} onChange=${e => setCircumstance(e.target.value)} className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 px-3 py-2 text-base bg-white">
                        <option value="">-- เลือกพฤติการณ์ที่ควรทราบ (ถ้ามี) --</option>
                        ${CIRCUMSTANCE_OPTIONS.filter(Boolean).map(opt => html`<option key=${opt} value=${opt}>${opt}</option>`)}
                      </select>
                    </div>

                    <!-- Incident Details (Numbered by Issue + Speech-to-Text) -->
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <label className="text-base font-bold text-navy-900">รายละเอียดเหตุการณ์ <span className="text-red-600">*</span></label>
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick=${insertNumberedTemplate} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700">
                            <${Icon} name="listOrdered" className="w-4 h-4 text-brand-600" />
                            จัดรูปแบบหัวข้อตามประเด็นที่เลือก
                          </button>
                          <button
                            type="button"
                            id="stt-toggle-btn"
                            onClick=${toggleSpeechToText}
                            className=${`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold border-2 transition ${sttListening ? "bg-red-600 border-red-600 text-white stt-listening" : "bg-brand-50 border-brand-600 text-brand-700 hover:bg-brand-100"}`}
                          >
                            <${Icon} name=${sttListening ? "square" : "mic"} className="w-4 h-4" />
                            ${sttListening ? "กำลังฟังเสียงภาษาไทย... (กดหยุด)" : "พูดเพื่อพิมพ์ข้อความ (Speech-to-Text)"}
                          </button>
                        </div>
                      </div>

                      <div className="mb-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-start gap-2">
                        <${Icon} name="info" className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                        <span><b>คำแนะนำ:</b> กรุณาเขียนอธิบายรายละเอียด<b>แยกเป็นข้อๆ ตามประเด็นร้องเรียนที่ท่านเลือกด้านบน</b> (เช่น ข้อ 1. ..., ข้อ 2. ...) เพื่อให้เจ้าหน้าที่พิจารณาสำนวนได้ครบถ้วน</span>
                      </div>

                      <textarea
                        id="cmp-description"
                        rows="5"
                        value=${description}
                        onInput=${e => setDescription(e.target.value)}
                        placeholder=${"เขียนแยกเป็นข้อตามประเด็นที่ร้องเรียน เช่น\n1. ประเด็นดอกเบี้ยเกินเพดาน: ระบุวันเวลา ยอดเงินกู้ และยอดที่ถูกเรียกเก็บ...\n2. ประเด็นทวงถามหนี้ไม่เหมาะสม: ระบุวันเวลา ช่องทาง และข้อความ..."}
                        className="w-full rounded-xl border-2 border-slate-300 px-4 py-3 text-base focus:outline-none focus:border-brand-600"
                      ></textarea>
                      <div className="text-xs text-slate-500 mt-1.5 flex items-center gap-1.5">
                        <${Icon} name="mic" className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>${sttStatus}</span>
                      </div>
                    </div>
                  </div>
                ` : null}

                <!-- ==================== STEP 2: PRIOR AGENCIES & EVIDENCE UPLOAD ==================== -->
                ${wizardStep === 2 ? html`
                  <div className="space-y-6">
                    <!-- Prior Agencies & Stage -->
                    <div className="p-5 rounded-2xl bg-brand-50/70 border border-brand-200 space-y-4">
                      <div>
                        <div className="text-base font-bold text-navy-900">การร้องเรียนต่อหน่วยงานอื่นก่อนหน้านี้</div>
                        <div className="text-sm text-slate-600 mt-0.5">ท่านได้ร้องเรียนเรื่องนี้ไปยังหน่วยงานใดแล้วบ้าง และดำเนินการถึงขั้นตอนไหนแล้ว?</div>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        ${PRIOR_AGENCY_OPTIONS.map(ag => {
                          const checked = priorAgencies.includes(ag);
                          return html`
                            <label key=${ag} className=${`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border-2 text-sm cursor-pointer transition ${checked ? "bg-white border-brand-600 text-brand-800 font-bold" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}`}>
                              <input type="checkbox" checked=${checked} onChange=${() => togglePriorAgency(ag)} className="w-5 h-5 rounded text-brand-600" />
                              <span>${ag}</span>
                            </label>
                          `;
                        })}
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-1">ดำเนินการถึงขั้นตอนไหนแล้ว</label>
                          <select id="cmp-prior-stage" value=${priorStage} onChange=${e => setPriorStage(e.target.value)} className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-3 py-2 text-sm bg-white">
                            <option value="">-- เลือกขั้นตอนการดำเนินการ --</option>
                            ${PRIOR_STAGE_OPTIONS.filter(Boolean).map(st => html`<option key=${st} value=${st}>${st}</option>`)}
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-1">รายละเอียด / เลขที่ใบแจ้งความ (ถ้ามี)</label>
                          <input id="cmp-prior-stage-note" type="text" value=${priorStageNote} onInput=${e => setPriorStageNote(e.target.value)} placeholder="เช่น ปจว. ข้อ 12 สภ.เมืองนครศรีธรรมราช" className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-3 py-2 text-sm bg-white" />
                        </div>
                      </div>
                    </div>

                    <!-- Evidence Upload (Required *) -->
                    <div className="space-y-3">
                      <label className="block text-base font-bold text-navy-900">
                        2. แนบหลักฐาน (รูปภาพ, PDF, ไฟล์เสียง, ใบแจ้งความ) <span className="text-red-600">*</span>
                      </label>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <select value=${checklistTarget} onChange=${e => setChecklistTarget(e.target.value)} className="min-h-[48px] rounded-xl border-2 border-slate-300 px-3 py-2 text-sm bg-white max-w-xs">
                          ${mergedGuidelines.map(g => html`<option key=${g} value=${g}>${g}</option>`)}
                          <option value="หลักฐานเพิ่มเติม">หลักฐานเพิ่มเติมอื่นๆ</option>
                        </select>
                        <button type="button" onClick=${() => fileInputRef.current?.click()} className="inline-flex items-center gap-2 min-h-[48px] px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold">
                          <${Icon} name="paperclip" className="w-4 h-4" /> เลือกไฟล์แนบ
                        </button>
                        <input ref=${fileInputRef} id="cmp-file-input" type="file" accept="image/*,.pdf,audio/*" multiple className="hidden" onChange=${e => handleFiles(e.target.files)} />
                      </div>

                      <div onClick=${() => fileInputRef.current?.click()} className="rounded-2xl border-2 border-dashed border-brand-300 hover:border-brand-600 bg-brand-50/40 p-6 text-center cursor-pointer transition">
                        <div className="w-12 h-12 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center mx-auto mb-2">
                          <${Icon} name="upload" className="w-6 h-6" />
                        </div>
                        <div className="text-base font-bold text-brand-700">คลิกเพื่ออัปโหลดหลักฐาน (สลิป, แชตไลน์, ใบแจ้งความ, ไฟล์เสียง) *</div>
                        <div className="text-xs text-slate-500 mt-1">จำเป็นต้องแนบอย่างน้อย 1 ไฟล์ (ไม่เกิน 8 MB/ไฟล์)</div>
                      </div>

                      <div className="rounded-2xl border border-slate-200 p-4 space-y-2">
                        <div className="text-sm font-bold text-navy-900">รายการหลักฐานที่แนะนำ (Guideline)</div>
                        <div className="divide-y divide-slate-100">
                          ${mergedGuidelines.map(g => {
                            const attached = uploadedFiles.some(f => f.checklist_item === g);
                            return html`
                              <div key=${g} className="py-2 flex items-center justify-between text-sm">
                                <span className="flex items-center gap-2 text-slate-700">
                                  <span className=${`w-2.5 h-2.5 rounded-full ${attached ? "bg-emerald-500" : "bg-amber-400"}`}></span>
                                  ${g}
                                </span>
                                <span className=${`font-bold text-xs ${attached ? "text-emerald-600" : "text-slate-400"}`}>
                                  ${attached ? "แนบแล้ว" : "ยังไม่ได้แนบ"}
                                </span>
                              </div>
                            `;
                          })}
                        </div>
                        ${uploadedFiles.length > 0 ? html`
                          <div className="pt-2 border-t border-slate-200 space-y-1.5">
                            <div className="text-xs font-bold text-slate-500">ไฟล์ที่เตรียมอัปโหลด (${uploadedFiles.length} ไฟล์)</div>
                            ${uploadedFiles.map((f, idx) => html`
                              <div key=${`${f.name}-${idx}`} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-brand-50 text-sm">
                                <span className="truncate"><b className="text-brand-700">[${f.checklist_item}]</b> ${f.name}</span>
                                <button type="button" onClick=${() => setUploadedFiles(prev => prev.filter((_, i) => i !== idx))} className="text-red-600 font-bold text-xs">ลบ</button>
                              </div>
                            `)}
                          </div>
                        ` : null}
                      </div>
                    </div>
                  </div>
                ` : null}

                <!-- ==================== STEP 3: IDENTITY VERIFICATION (3-ICON POP-UP + MANUAL) ==================== -->
                ${wizardStep === 3 ? html`
                  <div className="space-y-5">
                    <div className="p-5 rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/50 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="text-base font-bold text-navy-900">ยืนยันตัวตนผ่านแอปพลิเคชันภาครัฐ (ดึงข้อมูลอัตโนมัติ)</div>
                        <div id="thaid-status-text" className="text-sm text-slate-600 mt-1">
                          ${kyc.verified
                            ? html`<span className="text-emerald-700 font-bold inline-flex items-center gap-1.5"><${Icon} name="checkCircle" className="w-5 h-5" /> ยืนยันตัวตนผ่าน ${kyc.provider_label} แล้ว (${kyc.full_name} · Ref: ${kyc.ref})</span>`
                            : "กดปุ่มด้านขวาเพื่อเลือกแอปพลิเคชันยืนยันตัวตน หรือกรอกข้อมูลด้วยตนเองด้านล่าง"}
                        </div>
                      </div>
                      <button
                        type="button"
                        id="kyc-open-btn"
                        onClick=${() => { setKycStepProvider(null); setKycModalOpen(true); }}
                        className="inline-flex items-center justify-center gap-2 min-h-[52px] px-6 rounded-xl bg-navy-900 hover:bg-brand-700 text-white text-base font-bold shadow-sm transition"
                      >
                        <${Icon} name="fingerprint" className="w-5 h-5 text-sky-300" />
                        ยืนยันตัวตนดิจิทัล
                      </button>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-navy-900 mb-1">ชื่อ-นามสกุล <span className="text-red-600">*</span></label>
                        <input id="cmp-name" type="text" value=${nameVal} onInput=${e => setNameVal(e.target.value)} placeholder="กรอกชื่อ-นามสกุลผู้ร้องเรียน" className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 px-3.5 py-2 text-base" />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-navy-900 mb-1">เลขประจำตัวประชาชน 13 หลัก <span className="text-red-600">*</span></label>
                        <input id="cmp-national-id" type="text" maxLength="17" value=${nidVal} onInput=${e => setNidVal(e.target.value)} placeholder="เช่น 1-1008-00123-45-6" className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 px-3.5 py-2 text-base" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-navy-900 mb-1">เบอร์โทรศัพท์ติดต่อกลับ <span className="text-red-600">*</span></label>
                      <input id="cmp-phone" type="text" value=${phoneVal} onInput=${e => setPhoneVal(e.target.value)} placeholder="08x-xxx-xxxx" className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 px-3.5 py-2 text-base" />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-navy-900 mb-1">ที่อยู่ตามทะเบียนบ้าน / บัตรประชาชน <span className="text-red-600">*</span></label>
                      <input id="cmp-address" type="text" value=${addrVal} onInput=${e => setAddrVal(e.target.value)} placeholder="บ้านเลขที่ หมู่ ซอย ถนน ตำบล/แขวง อำเภอ/เขต จังหวัด รหัสไปรษณีย์" className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 px-3.5 py-2 text-base" />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-navy-900 mb-1">ที่อยู่ที่ทำงาน (ถ้ามี)</label>
                      <input id="cmp-work-address" type="text" value=${workAddrVal} onInput=${e => setWorkAddrVal(e.target.value)} placeholder="ระบุสถานที่ทำงานหรือที่อยู่ติดต่อได้ในเวลาราชการ (ไม่บังคับ)" className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 px-3.5 py-2 text-base" />
                    </div>
                  </div>
                ` : null}

                <!-- ==================== STEP 4: FRIENDLY GRASSROOTS SUMMARY + CONSENT + SIGN-OFF ==================== -->
                ${wizardStep === 4 ? html`
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-brand-50 border border-brand-200 text-sm text-navy-900 leading-relaxed">
                      <div className="font-extrabold text-base text-brand-700 mb-1">ช่วยตรวจทานข้อมูลอีกครั้งก่อนกดส่งนะครับ</div>
                      <div>อ่านดูข้อมูลที่กรอกไว้ด้านล่างว่าถูกต้องไหม ถ้าต้องแก้ตรงไหนกดปุ่ม <b>“ย้อนกลับ”</b> ได้เลยครับ ถ้าครบถูกต้องแล้ว ให้ติ๊กถูก 2 ช่องด้านล่าง แล้วพิมพ์ชื่อเพื่อยืนยันส่งเรื่องได้เลย</div>
                    </div>

                    <div id="printable-complaint-doc" className="rounded-2xl border-2 border-slate-200 bg-slate-50/70 p-5 text-sm text-slate-800 space-y-2.5 leading-relaxed">
                      <div className="flex flex-col items-center text-center border-b-2 border-brand-600 pb-3 mb-2">
                        <img src="/mof-seal.svg" alt="ตราสัญลักษณ์กระทรวงการคลัง" className="w-12 h-12 object-contain mb-1.5" />
                        <div className="font-extrabold text-base text-brand-700">สรุปเรื่องร้องเรียนของท่าน (สินเชื่อพิโกไฟแนนซ์)</div>
                        <div className="text-xs text-slate-500">สำนักงานเศรษฐกิจการคลัง (สศค.) กระทรวงการคลัง · ศูนย์แจ้งการเงินนอกระบบ สายด่วน 1359</div>
                      </div>
                      <div><b>วันและเวลาที่บันทึกข้อมูล:</b> <span id="doc-live-timestamp" className="text-brand-700 font-bold">${liveTs}</span></div>
                      <div className="pt-1 border-t border-dashed border-slate-300"><b>1. ข้อมูลผู้แจ้งเรื่อง</b></div>
                      <div className="pl-3">
                        • ชื่อ-นามสกุล: <b>${nameVal || kyc.full_name}</b> · เลขบัตรประชาชน: <b>${nidVal || kyc.national_id || "-"}</b><br />
                        • วิธียืนยันตัวตน: <b>${kyc.verified ? kyc.provider_label : "กรอกข้อมูลด้วยตนเอง"}</b> ${kyc.ref ? `(รหัสอ้างอิง: ${kyc.ref})` : ""}<br />
                        • เบอร์โทรติดต่อกลับ: <b>${phoneVal}</b> · ที่อยู่ตามทะเบียนบ้าน: ${addrVal || "-"}
                        ${workAddrVal ? html`<br />• ที่อยู่ที่ทำงาน: ${workAddrVal}` : null}
                      </div>
                      <div className="pt-1"><b>2. เรื่องที่ร้องเรียนและรายละเอียด</b></div>
                      <div className="pl-3">
                        • ประเด็นที่แจ้ง: <b>${issueDisplayList.join(", ")}</b><br />
                        • จังหวัดที่เกิดเหตุ: <b>${provObj ? provObj.name : "นครศรีธรรมราช"}</b> · บริษัท/ผู้ให้กู้: <b>${opDisplay}</b><br />
                        ${circumstance ? html`• พฤติการณ์ที่พบ: <b>${circumstance}</b><br />` : null}
                        ${priorAgencies.length ? html`• หน่วยงานที่เคยไปร้องเรียนแล้ว: <b>${priorAgencies.join(", ")}</b> ${stageSummary ? `(ถึงขั้นตอน: ${stageSummary})` : ""}<br />` : null}
                        • รายละเอียดเหตุการณ์: <span className="whitespace-pre-line">${description}</span>
                      </div>
                      <div className="pt-1"><b>3. หลักฐานที่แนบมาด้วย (${uploadedFiles.length} ไฟล์)</b></div>
                      <div className="pl-3">
                        ${uploadedFiles.map((f, i) => html`<div key=${i}>${i + 1}. [${f.checklist_item}] ${f.name}</div>`)}
                      </div>
                    </div>

                    <!-- Friendly PDPA Consent -->
                    <div className="p-4 rounded-2xl bg-sky-50 border-2 border-sky-200 text-sm">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input id="doc-pdpa-consent" type="checkbox" checked=${pdpaConsent} onChange=${e => setPdpaConsent(e.target.checked)} className="mt-1 w-5 h-5 rounded text-brand-600 shrink-0" />
                        <span>
                          <b className="text-navy-900">อนุญาตให้เจ้าหน้าที่นำข้อมูลไปช่วยตรวจสอบเรื่องนี้ <span className="text-red-600">*</span></b><br />
                          <span className="text-slate-700 text-sm">อนุญาตให้เจ้าหน้าที่สำนักงานเศรษฐกิจการคลัง (สศค.) เก็บและใช้ข้อมูลพร้อมหลักฐานที่แนบไว้ เพื่อไปตรวจสอบบริษัทเงินกู้ และส่งต่อให้ตำรวจ อัยการ หรือหน่วยงานที่เกี่ยวข้องช่วยดูแลท่าน (ข้อมูลของท่านจะถูกเก็บเป็นความลับอย่างปลอดภัยตามกฎหมาย)</span>
                        </span>
                      </label>
                    </div>

                    <!-- Friendly Sign-Off + Timestamp -->
                    <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-200 text-sm space-y-3">
                      <div className="font-bold text-amber-900 flex items-center gap-2">
                        <${Icon} name="penTool" className="w-5 h-5" />
                        ลงชื่อยืนยันก่อนส่งเรื่อง <span className="text-red-600">*</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <input id="doc-signoff-name" type="text" value=${signoffName} onInput=${e => setSignoffName(e.target.value)} placeholder="พิมพ์ชื่อ-นามสกุลของท่านที่นี่" className="flex-1 min-w-[220px] min-h-[48px] rounded-xl border-2 border-amber-300 bg-white px-3.5 py-2 text-base" />
                        <span className="inline-flex items-center gap-1.5 min-h-[48px] px-3.5 rounded-xl bg-white border border-amber-300 text-amber-900 font-bold text-sm">
                          <${Icon} name="clock" className="w-4 h-4" /> เวลาบันทึก: ${liveTs}
                        </span>
                      </div>
                      <label className="flex items-start gap-3 cursor-pointer text-amber-900">
                        <input id="doc-truth-check" type="checkbox" checked=${truthChecked} onChange=${e => setTruthChecked(e.target.checked)} className="mt-1 w-5 h-5 rounded shrink-0" />
                        <span>ยืนยันว่าข้อมูลและหลักฐานที่แจ้งมานี้เป็นเรื่องจริงทั้งหมด</span>
                      </label>
                    </div>
                  </div>
                ` : null}
              </div>

              <!-- Bottom Wizard Navigation Footer -->
              <div className="mt-8 pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                ${wizardStep === 1
                  ? html`<button type="button" onClick=${onBack} className="inline-flex items-center gap-2 min-h-[50px] px-5 rounded-xl border-2 border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50"><${Icon} name="arrowLeft" className="w-4 h-4" /> กลับหน้าตรวจสอบ</button>`
                  : html`<button type="button" onClick=${() => setWizardStep(s => s - 1)} className="inline-flex items-center gap-2 min-h-[50px] px-5 rounded-xl border-2 border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50"><${Icon} name="arrowLeft" className="w-4 h-4" /> ย้อนกลับ</button>`}

                <div className="flex flex-wrap items-center gap-2.5">
                  ${wizardStep === 1 ? html`
                    <button type="button" id="wizard-next-1" onClick=${() => goToStep(2)} className="inline-flex items-center gap-2 min-h-[52px] px-7 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-base shadow-sm">
                      ถัดไป (แนบหลักฐาน) <${Icon} name="arrowRight" className="w-5 h-5" />
                    </button>
                  ` : null}

                  ${wizardStep === 2 ? html`
                    <button type="button" id="wizard-next-2" onClick=${() => goToStep(3)} className="inline-flex items-center gap-2 min-h-[52px] px-7 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-base shadow-sm">
                      ถัดไป (ยืนยันตัวตน) <${Icon} name="arrowRight" className="w-5 h-5" />
                    </button>
                  ` : null}

                  ${wizardStep === 3 ? html`
                    <button type="button" id="cmp-submit-btn" onClick=${() => goToStep(4)} className="inline-flex items-center gap-2 min-h-[52px] px-8 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-base shadow-md">
                      <${Icon} name="fileText" className="w-5 h-5" />
                      ตรวจสอบ
                    </button>
                  ` : null}

                  ${wizardStep === 4 ? html`
                    <button type="button" onClick=${printSummaryDoc} className="inline-flex items-center gap-2 min-h-[50px] px-4 rounded-xl border-2 border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm">
                      <${Icon} name="printer" className="w-4 h-4" /> บันทึก/พิมพ์เก็บไว้เป็นหลักฐาน
                    </button>
                    <button
                      type="button"
                      id="doc-final-submit-btn"
                      disabled=${!(pdpaConsent && truthChecked && signoffName.trim().length >= 2) || submitting}
                      onClick=${finalizeSubmit}
                      className="inline-flex items-center gap-2 min-h-[52px] px-7 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      <${Icon} name="checkCircle" className="w-5 h-5" />
                      ${submitting ? "กำลังส่งเรื่อง..." : "ยืนยันและส่งเรื่องร้องเรียน"}
                    </button>
                  ` : null}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 3-ICON e-KYC POP-UP MODAL -->
        ${kycModalOpen ? html`
          <div className="fixed inset-0 z-50 bg-navy-900/70 backdrop-blur-xs flex items-center justify-center p-4" onClick=${() => setKycModalOpen(false)}>
            <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden" onClick=${e => e.stopPropagation()}>
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                <h3 className="font-bold text-navy-900 flex items-center gap-2 text-lg">
                  <${Icon} name="fingerprint" className="w-5 h-5 text-brand-600" />
                  ${kycStepProvider ? `ยืนยันตัวตนผ่าน ${KYC_CHANNELS[kycStepProvider].name}` : "ยืนยันตัวตนดิจิทัล"}
                </h3>
                <button onClick=${() => setKycModalOpen(false)} className="p-2 rounded-full hover:bg-slate-100 text-slate-500">
                  <${Icon} name="x" className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6">
                ${!kycStepProvider ? html`
                  <div className="grid grid-cols-3 gap-3.5">
                    ${Object.values(KYC_CHANNELS).map(ch => html`
                      <button key=${ch.id} type="button" onClick=${() => openKycStep(ch.id)} className="group rounded-2xl border-2 border-slate-200 hover:border-brand-600 hover:shadow-md bg-white p-4 text-center transition flex flex-col items-center gap-2.5">
                        <${KycAppIcon} provider=${ch.id} />
                        <div className="font-bold text-base text-navy-900 group-hover:text-brand-700">${ch.name}</div>
                        <div className="text-[11px] text-slate-500 leading-tight">${ch.subtitle}</div>
                      </button>
                    `)}
                  </div>
                ` : html`
                  <div className="space-y-4">
                    <div className="text-center">
                      <${KycAppIcon} provider=${kycStepProvider} />
                      <div className="font-bold text-lg text-navy-900 mt-2">${KYC_CHANNELS[kycStepProvider].name}</div>
                      <div className="text-xs text-slate-500">${KYC_CHANNELS[kycStepProvider].subtitle}</div>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">เลขประจำตัวประชาชน 13 หลัก (จำลอง)</label>
                      <input value=${kycNidInput} onInput=${e => setKycNidInput(e.target.value)} maxLength="13" className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-3.5 py-2 text-base" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-1">ชื่อ-นามสกุล</label>
                      <input value=${kycNameInput} onInput=${e => setKycNameInput(e.target.value)} className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-3.5 py-2 text-base" />
                    </div>
                    <div className="flex justify-between gap-2 pt-2">
                      <button type="button" onClick=${() => setKycStepProvider(null)} className="min-h-[46px] px-4 rounded-xl border border-slate-300 text-sm font-bold text-slate-700">เปลี่ยนช่องทาง</button>
                      <button type="button" onClick=${confirmKyc} className="min-h-[46px] px-5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold">ยืนยันตัวตนผ่าน ${KYC_CHANNELS[kycStepProvider].name}</button>
                    </div>
                  </div>
                `}
              </div>
            </div>
          </div>
        ` : null}

        <!-- Full Guideline Reference Modal -->
        ${showGuidelineModal ? html`
          <div className="fixed inset-0 z-50 bg-navy-900/70 backdrop-blur-xs flex items-center justify-center p-4" onClick=${() => setShowGuidelineModal(false)}>
            <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden max-h-[85vh] flex flex-col" onClick=${e => e.stopPropagation()}>
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                <h3 className="font-bold text-navy-900 text-lg">ตัวอย่าง Guideline หลักฐานรายประเด็น</h3>
                <button onClick=${() => setShowGuidelineModal(false)} className="p-2 rounded-full hover:bg-slate-100"><${Icon} name="x" className="w-5 h-5" /></button>
              </div>
              <div className="p-6 overflow-y-auto">
                <table id="guideline-ref-table" className="w-full text-sm text-left border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="py-3 px-3 w-[38%]">ประเด็น</th>
                      <th className="py-3 px-3">หลักฐานที่แนะนำ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    ${issues.slice(0, 6).map(i => html`
                      <tr key=${i.id}>
                        <td className="py-3 px-3 font-bold text-navy-900 align-top">${i.label}</td>
                        <td className="py-3 px-3 text-slate-600">${(i.guidelines || []).join(" · ")}</td>
                      </tr>
                    `)}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ` : null}
      </div>
    `;
  }

  // ==================== CASE TRACKING & RELATED AGENCIES (ACCESSIBLE CIVIC STYLE) ====================
  function TrackingView({ caseSteps, initialCaseCode, showToast, onOpenComplaint }) {
    const [inputCode, setInputCode] = useState(initialCaseCode || "PC-2569-000123");
    const [caseData, setCaseData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [commentText, setCommentText] = useState("");
    const [commentFiles, setCommentFiles] = useState([]);
    const [sendingComment, setSendingComment] = useState(false);
    const commentFileRef = useRef(null);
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
        if (!res.ok) { setCaseData(null); setError(data.error || "ไม่พบเลขเคสในระบบ"); return; }
        setCaseData(data);
      } finally {
        setLoading(false);
      }
    }

    useEffect(() => { lookup(initialCaseCode || "PC-2569-000123"); }, [initialCaseCode]);

    function handleCommentFiles(fileList) {
      Array.from(fileList).forEach(file => {
        if (file.size > 8 * 1024 * 1024) { showToast(`ไฟล์ ${file.name} มีขนาดเกิน 8 MB`); return; }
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
      if (!commentText.trim() && commentFiles.length === 0) { showToast("กรุณาพิมพ์ข้อความหรือแนบไฟล์หลักฐานเพิ่มเติม"); return; }
      setSendingComment(true);
      try {
        const res = await fetch(`/api/cases/${encodeURIComponent(caseData.case_code)}/comment`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: commentText.trim(), files: commentFiles }),
        });
        const data = await res.json();
        if (!res.ok) { showToast(data.error || "ส่งข้อมูลไม่สำเร็จ"); return; }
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
      <div>
        <!-- Civic Tinted Header Band -->
        <div className="bg-brand-50 border-b border-slate-200 py-8 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="hidden sm:flex w-16 h-16 rounded-full bg-white border border-brand-200 p-1.5 shadow-xs items-center justify-center shrink-0">
                  <img src="/mof-seal.svg" alt="ตราสัญลักษณ์กระทรวงการคลัง" className="w-full h-full object-contain" />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900">ติดตามสถานะเคสเรื่องร้องเรียน</h1>
                  <p className="text-base text-slate-600 mt-1">ตรวจสอบความคืบหน้า ส่งหลักฐานเพิ่มเติมในประวัติ และดูช่องทางติดต่อหน่วยงานที่เกี่ยวข้อง</p>
                </div>
              </div>
              <button onClick=${onOpenComplaint} className="inline-flex items-center gap-2 min-h-[50px] px-5 rounded-xl border-2 border-brand-600 bg-white hover:bg-brand-50 text-brand-700 font-bold text-sm">
                <${Icon} name="megaphone" className="w-4 h-4" /> แจ้งเรื่องร้องเรียนใหม่
              </button>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <div className="relative flex-1 min-w-[260px]">
                <input
                  id="track-input"
                  type="text"
                  value=${inputCode}
                  onInput=${e => setInputCode(e.target.value)}
                  onKeyDown=${e => { if (e.key === "Enter") lookup(); }}
                  placeholder="กรอกเลขเคส เช่น PC-2569-000123"
                  className="w-full min-h-[54px] rounded-xl border-2 border-slate-300 bg-white pl-11 pr-4 py-2.5 text-base focus:outline-none focus:border-brand-600"
                />
                <span className="absolute left-3.5 top-4 text-slate-400"><${Icon} name="search" className="w-5 h-5" /></span>
              </div>
              <button type="button" onClick=${() => lookup()} className="min-h-[54px] px-7 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-base font-bold shadow-sm">
                ค้นหาสถานะเคส
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
              <span>ตัวอย่างเลขเคส:</span>
              ${["PC-2569-000123", "PC-2569-000141", "PC-2569-000201"].map(code => html`
                <button key=${code} type="button" onClick=${() => lookup(code)} className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:border-brand-600 text-navy-900 font-bold text-sm">
                  ${code}
                </button>
              `)}
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          ${loading ? html`<div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-base text-slate-500">กำลังค้นหาเลขเคส...</div>` : null}
          ${error ? html`<div className="bg-red-50 rounded-2xl border border-red-200 p-6 text-center text-base text-red-700 font-bold">${error}</div>` : null}

          ${caseData && !loading ? html`
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-r from-navy-900 via-brand-700 to-brand-600 p-6 sm:p-7 text-white flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-sm text-blue-200 font-medium">สถานะเรื่องร้องเรียน สศค. 1359</div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold mt-0.5">เลขเคส ${caseData.case_code}</h2>
                  <div className="text-sm sm:text-base text-blue-100 mt-1.5">
                    ประเด็น: <b className="text-white">${caseData.issue_label}</b> · จังหวัด${caseData.province_name} · ผู้ประกอบการ: <b className="text-white">${caseData.linked_operator_name || caseData.operator_name_input}</b>
                  </div>
                </div>
                <span className=${`px-4 py-1.5 rounded-full text-sm font-bold ${caseData.step >= 5 ? "bg-emerald-500 text-white" : (caseData.step >= 2 ? "bg-sky-400 text-navy-900" : "bg-amber-300 text-navy-900")}`}>
                  ${caseData.step >= 5 ? "เสร็จสิ้น (ปิดเรื่องแล้ว)" : (caseData.step >= 2 ? "กำลังดำเนินการ" : "รับเรื่องแล้ว / รอตรวจสอบ")}
                </span>
              </div>

              <div className="p-6 sm:p-8 space-y-8">
                <!-- 5-Step Progress Stepper -->
                <div className="grid grid-cols-5 gap-2">
                  ${(caseSteps || []).map(s => {
                    const done = s.step < caseData.step;
                    const curr = s.step === caseData.step;
                    return html`
                      <div key=${s.step} className="text-center">
                        <div className=${`w-11 h-11 mx-auto rounded-full flex items-center justify-center text-sm font-extrabold border-2 transition ${done ? "bg-emerald-600 border-emerald-600 text-white" : (curr ? "bg-brand-600 border-brand-600 text-white ring-4 ring-brand-100" : "bg-white border-slate-300 text-slate-400")}`}>
                          ${done ? html`<${Icon} name="check" className="w-5 h-5" />` : s.step}
                        </div>
                        <div className=${`text-xs sm:text-sm font-bold mt-2 ${curr ? "text-brand-700" : (done ? "text-emerald-700" : "text-slate-400")}`}>${s.label}</div>
                      </div>
                    `;
                  })}
                </div>

                <!-- 2-Column Timeline + Advice -->
                <div className="grid lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-4">
                    <h3 className="font-extrabold text-navy-900 text-lg flex items-center gap-2">
                      <${Icon} name="clock" className="w-5 h-5 text-brand-600" />
                      ประวัติการดำเนินงาน (Activity Timeline)
                    </h3>

                    <div className="relative pl-6 border-l-2 border-slate-200 space-y-4">
                      ${(caseData.timeline || []).map(t => html`
                        <div key=${t.id} className="relative bg-slate-50 rounded-2xl border border-slate-200 p-4">
                          <span className=${`absolute -left-[31px] top-5 w-3.5 h-3.5 rounded-full ring-4 ring-white ${t.actor_type === "citizen" ? "bg-emerald-500" : "bg-brand-600"}`}></span>
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                            <span className=${`px-2.5 py-0.5 rounded-md text-xs font-bold ${t.actor_type === "citizen" ? "bg-emerald-100 text-emerald-800" : "bg-brand-100 text-brand-800"}`}>${t.status_badge}</span>
                            <span className="text-xs text-slate-500">${t.created_at}</span>
                          </div>
                          <div className="text-sm font-bold text-navy-900">${t.actor_name}</div>
                          <div className="text-sm text-slate-700 mt-1 leading-relaxed">${t.message}</div>
                        </div>
                      `)}
                    </div>

                    <!-- Follow-up Comment + File Attachment -->
                    <div className="p-5 rounded-2xl bg-brand-50 border border-brand-200 space-y-3">
                      <div className="text-sm font-bold text-brand-800 flex items-center gap-1.5">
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
                          className="flex-1 min-w-[200px] min-h-[48px] rounded-xl border-2 border-slate-300 bg-white px-3.5 py-2 text-sm"
                        />
                        <button type="button" onClick=${() => commentFileRef.current?.click()} className="inline-flex items-center gap-1.5 min-h-[48px] px-4 rounded-xl border-2 border-brand-600 bg-white hover:bg-brand-50 text-brand-700 text-sm font-bold">
                          <${Icon} name="paperclip" className="w-4 h-4" /> แนบไฟล์
                        </button>
                        <input ref=${commentFileRef} id="timeline-file-input" type="file" accept="image/*,.pdf,audio/*" multiple className="hidden" onChange=${e => handleCommentFiles(e.target.files)} />
                        <button type="button" id="case-comment-submit" disabled=${sendingComment} onClick=${sendComment} className="inline-flex items-center gap-1.5 min-h-[48px] px-5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold disabled:opacity-60">
                          <${Icon} name="send" className="w-4 h-4" /> ${sendingComment ? "กำลังส่ง..." : "ส่งข้อมูล"}
                        </button>
                      </div>
                      ${commentFiles.length > 0 ? html`
                        <div className="space-y-1.5">
                          ${commentFiles.map((f, idx) => html`
                            <div key=${idx} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-brand-200 text-sm">
                              <span className="truncate font-semibold text-slate-700">${f.name}</span>
                              <button type="button" onClick=${() => setCommentFiles(prev => prev.filter((_, i) => i !== idx))} className="text-red-600 font-bold text-xs">ลบ</button>
                            </div>
                          `)}
                        </div>
                      ` : null}
                    </div>
                  </div>

                  <div className="lg:col-span-5 space-y-4">
                    <div className="p-5 rounded-2xl bg-brand-50 border border-brand-200">
                      <div className="text-sm font-bold text-brand-800 mb-2 flex items-center gap-1.5">
                        <${Icon} name="clipboardList" className="w-4 h-4" />
                        ข้อเสนอแนะล่าสุดจากเจ้าหน้าที่ สศค.
                      </div>
                      <div className="text-sm text-slate-700 leading-relaxed">${caseData.officer_advice || "อยู่ระหว่างการพิจารณาของเจ้าหน้าที่"}</div>
                    </div>

                    ${caseData.prior_agencies ? html`
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm space-y-1">
                        <div className="font-bold text-navy-900">หน่วยงานที่เคยร้องเรียนก่อนหน้า</div>
                        <div className="text-slate-600">${caseData.prior_agencies}</div>
                        ${caseData.prior_stage ? html`<div className="text-slate-500 text-xs">ขั้นตอน: ${caseData.prior_stage}</div>` : null}
                      </div>
                    ` : null}

                    <div className="p-5 rounded-2xl border border-slate-200 space-y-2.5">
                      <div className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                        <${Icon} name="paperclip" className="w-4 h-4 text-brand-600" />
                        หลักฐานประกอบคำร้อง (${(caseData.files || []).length} ไฟล์)
                      </div>
                      <div className="flex flex-wrap gap-2">
                        ${(caseData.files || []).map(f => html`
                          <a key=${f.id} href=${f.url} target="_blank" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-brand-50 border border-slate-200 text-xs font-bold text-brand-700">
                            <${Icon} name="fileText" className="w-4 h-4" /> ${f.original_name}
                          </a>
                        `)}
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Related Agencies Contact Directory -->
                <div className="pt-6 border-t border-slate-200 space-y-4">
                  <div>
                    <h3 className="font-extrabold text-navy-900 text-lg">ช่องทางติดต่อหน่วยงานที่เกี่ยวข้อง</h3>
                    <p className="text-sm text-slate-600 mt-0.5">กดเลือกหน่วยงานเพื่อดูเว็บไซต์ทางการ สายด่วน อีเมลติดต่อ และพิกัด Google Maps</p>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    ${Object.entries(AGENCY_DIRECTORY).map(([key, ag]) => html`
                      <button
                        key=${key}
                        type="button"
                        id=${`agency-btn-${key}`}
                        onClick=${() => setActiveAgencyKey(key)}
                        className=${`p-4 rounded-2xl border-2 text-left transition flex items-start gap-3 ${ag.accent}`}
                      >
                        <${Icon} name=${ag.icon} className="w-6 h-6 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-bold text-sm leading-snug">${ag.name.split(" (")[0]}</div>
                          <div className="text-xs opacity-80 mt-1">${ag.hotline.split(" ")[0]} ${ag.hotline.split(" ")[1] || ""}</div>
                        </div>
                      </button>
                    `)}
                  </div>
                </div>
              </div>
            </div>
          ` : null}
        </div>

        <!-- Related Agency Modal (with Prosecutor Email + Subject: Pico Finance) -->
        ${activeAgency ? html`
          <div className="fixed inset-0 z-50 bg-navy-900/70 backdrop-blur-xs flex items-center justify-center p-4" onClick=${() => setActiveAgencyKey(null)}>
            <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden" onClick=${e => e.stopPropagation()}>
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                <h3 className="font-bold text-navy-900 text-lg">ช่องทางติดต่อหน่วยงานที่เกี่ยวข้อง</h3>
                <button onClick=${() => setActiveAgencyKey(null)} className="p-2 rounded-full hover:bg-slate-100"><${Icon} name="x" className="w-5 h-5" /></button>
              </div>
              <div className="p-6 space-y-4 text-sm">
                <div className="p-4 rounded-2xl bg-brand-50 border border-brand-100">
                  <div className="font-bold text-brand-800 text-base">${activeAgency.name}</div>
                  <div className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">${activeAgency.scope}</div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-start gap-2">
                    <${Icon} name="phone" className="w-4 h-4 text-brand-600 shrink-0 mt-1" />
                    <div><b>สายด่วน / โทรศัพท์:</b> <span className="font-bold text-brand-700">${activeAgency.hotline}</span></div>
                  </div>

                  ${activeAgency.email ? html`
                    <div className="p-4 rounded-2xl bg-indigo-50 border-2 border-indigo-200 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 font-bold text-indigo-900">
                          <${Icon} name="mail" className="w-4 h-4 text-indigo-600" />
                          อีเมลติดต่ออัยการ (สคช.):
                          <a href=${`mailto:${activeAgency.email}?subject=${encodeURIComponent(`Pico Finance - ${caseData ? caseData.case_code : "ขอคำปรึกษา"}`)}`} className="underline text-indigo-700">${activeAgency.email}</a>
                        </div>
                        <button type="button" onClick=${() => copyText(activeAgency.email, "อีเมลอัยการ")} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-xs font-bold text-indigo-700">
                          <${Icon} name="copy" className="w-3.5 h-3.5" /> คัดลอกอีเมล
                        </button>
                      </div>
                      <div className="p-3 rounded-xl bg-white border border-indigo-100 text-indigo-900 text-xs sm:text-sm leading-relaxed">
                        <b>คำแนะนำการส่งอีเมล:</b> แนะนำให้ระบุหัวข้ออีเมล (Subject) ว่า <code className="px-1.5 py-0.5 rounded bg-indigo-100 font-bold text-indigo-900">Pico Finance</code> ${caseData ? `(เช่น Pico Finance - ${caseData.case_code})` : ""} เพื่อให้เจ้าหน้าที่อัยการคัดแยกและประสานงานเรื่องสินเชื่อพิโกไฟแนนซ์ได้อย่างรวดเร็ว
                      </div>
                      <a href=${`mailto:${activeAgency.email}?subject=${encodeURIComponent(`Pico Finance${caseData ? ` - ${caseData.case_code}` : ""}`)}&body=${encodeURIComponent(caseSummaryText)}`} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">
                        <${Icon} name="mail" className="w-4 h-4" /> ส่งอีเมลหาอัยการ (ระบุ Subject: Pico Finance)
                      </a>
                    </div>
                  ` : null}

                  <div className="flex items-start gap-2">
                    <${Icon} name="externalLink" className="w-4 h-4 text-brand-600 shrink-0 mt-1" />
                    <div><b>เว็บไซต์ทางการ:</b> <a href=${activeAgency.website} target="_blank" rel="noopener" className="text-brand-600 hover:underline font-bold">${activeAgency.websiteLabel}</a></div>
                  </div>
                  <div className="flex items-start gap-2">
                    <${Icon} name="mapPin" className="w-4 h-4 text-brand-600 shrink-0 mt-1" />
                    <div><b>สถานที่ติดต่อ:</b> <span className="text-slate-600">${activeAgency.address}</span></div>
                  </div>
                </div>

                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  <a
                    href=${`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeAgency.mapQuery + ((activeAgencyKey === "damrong" || activeAgencyKey === "prosecutor") && caseData?.province_name ? ` จังหวัด${caseData.province_name}` : ""))}`}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
                  >
                    <${Icon} name="mapPin" className="w-4 h-4" /> ดูพิกัด Google Maps
                  </a>
                  <a href=${activeAgency.website} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold">
                    <${Icon} name="externalLink" className="w-4 h-4" /> ไปยังเว็บไซต์
                  </a>
                </div>
              </div>
            </div>
          </div>
        ` : null}
      </div>
    `;
  }

  // ==================== ROOT APP ====================
  function App() {
    const [view, setView] = useState("landing"); // "landing" | "home" | "complaint" | "tracking" | "officer"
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
      toastTimer.current = setTimeout(() => setToastMsg(""), 3600);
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
      if (p === "/officer") setView("officer");
      else if (p === "/complaint") setView("complaint");
      else if (p === "/tracking") setView("tracking");
      else if (p.startsWith("/case/")) {
        setTrackingCode(decodeURIComponent(p.replace("/case/", "")));
        setView("tracking");
      }
    }, []);

    function navigate(nextView) {
      setView(nextView);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function openComplaint(opts = {}) {
      setComplaintOpts(opts);
      navigate("complaint");
    }

    function openTracking(code) {
      if (code) setTrackingCode(code);
      navigate("tracking");
    }

    return html`
      <div>
        <${CivicChrome} activeView=${view} onNavigate=${navigate}>
          ${view === "landing" ? html`<${LandingPage} onNavigate=${navigate} onOpenComplaint=${openComplaint} showToast=${showToast} />` : null}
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
              onBack=${() => navigate("home")}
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
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
              <${window.OfficerPortalComponent}
                provinces=${provinces}
                issues=${issues}
                caseSteps=${caseSteps}
                showToast=${showToast}
                onOpenCase=${code => openTracking(code)}
              />
            </div>
          ` : null}
        </${CivicChrome}>

        ${toastMsg ? html`
          <div className="fixed bottom-5 right-5 z-50 bg-navy-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl text-sm font-bold flex items-center gap-2.5 border border-white/15">
            <${Icon} name="checkCircle" className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>${toastMsg}</span>
          </div>
        ` : null}
      </div>
    `;
  }

  const root = ReactDOM.createRoot(document.getElementById("root"));
  root.render(html`<${App} />`);
})();
