(() => {
  const { useState, useEffect, useRef, useMemo } = React;
  const html = htm.bind(React.createElement);

  // ==================== SHARED ICONS ====================
  const Icon = ({ name, className = "w-5 h-5" }) => {
    const paths = {
      home: html`<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>`,
      map: html`<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/>`,
      megaphone: html`<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>`,
      search: html`<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>`,
      shield: html`<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>`,
      shieldCheck: html`<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>`,
      alert: html`<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>`,
      check: html`<path d="M20 6 9 17l-5-5"/>`,
      checkCircle: html`<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>`,
      mapPin: html`<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>`,
      file: html`<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>`,
      upload: html`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>`,
      phone: html`<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>`,
      arrowRight: html`<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>`,
      arrowLeft: html`<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>`,
      x: html`<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`,
      trash: html`<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>`,
      clock: html`<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>`,
      mic: html`<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>`,
      externalLink: html`<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/>`,
    };
    return html`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className=${className}>
        ${paths[name] || paths.shield}
      </svg>
    `;
  };

  window.PicoUI = { Icon };

  const LEVEL_STYLE = {
    BLACK: { bg: "bg-slate-900", softBg: "bg-slate-100", border: "border-slate-900", text: "text-slate-900", pill: "bg-slate-900 text-white", label: "⚫ นอกระบบ / พิโกเถื่อน (U01)" },
    RED: { bg: "bg-red-600", softBg: "bg-red-50", border: "border-red-300", text: "text-red-700", pill: "bg-red-600 text-white", label: "🔴 ความเสี่ยงสูง (แดง)" },
    YELLOW: { bg: "bg-amber-500", softBg: "bg-amber-50", border: "border-amber-300", text: "text-amber-800", pill: "bg-amber-500 text-white", label: "🟡 ความเสี่ยงปานกลาง (เหลือง)" },
    GREEN: { bg: "bg-emerald-600", softBg: "bg-emerald-50", border: "border-emerald-300", text: "text-emerald-800", pill: "bg-emerald-600 text-white", label: "🟢 ความเสี่ยงต่ำ (เขียว)" },
  };
  const CAP_LABELS = {
    "15%_CCC": "15% ต่อปี (ตาม ป.พ.พ. / ความเห็นอัยการ L008)",
    "36%_PICO": "36% ต่อปี (พิโกไฟแนนซ์ ไม่เกิน 50,000 บาท)",
    "28%_PICO_PLUS": "28% ต่อปี (พิโกพลัส ส่วนเกิน 50,000–100,000 บาท)",
    "N/A": "ไม่ระบุ",
  };
  const FACTOR_TH = {
    impact: { label: "ผลกระทบต่อประชาชน", map: { LOW: "ต่ำ (LOW)", MODERATE: "ปานกลาง (MODERATE)", HIGH: "สูง (HIGH)" } },
    safety_threat: { label: "ภัยคุกคามความปลอดภัย", map: { NONE: "ไม่พบ (NONE)", HIGH: "สูง (HIGH)" } },
    scope: { label: "ขอบเขตความเสียหาย", map: { INDIVIDUAL: "รายบุคคล (INDIVIDUAL)", MULTIPLE_SYSTEMIC: "หลายราย/เชิงระบบ (MULTIPLE_SYSTEMIC)" } },
    conduct: { label: "ลักษณะพฤติการณ์/เจตนา", map: { SERVICE: "บริการทั่วไป (SERVICE)", PROCEDURAL_ERROR: "บกพร่องด้านขั้นตอน (PROCEDURAL_ERROR)", WILLFUL_FRAUD_OR_UNLICENSED: "จงใจทุจริต/ไม่มีใบอนุญาต (WILLFUL_FRAUD_OR_UNLICENSED)" } },
  };
  window.PicoStyles = { LEVEL_STYLE, CAP_LABELS, FACTOR_TH };

  function getVisitorId() {
    let vid = localStorage.getItem("pico_visitor_id");
    if (!vid) {
      vid = "v_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("pico_visitor_id", vid);
    }
    return vid;
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Contact-only Related Agencies for Citizen Tracking Page (includes สคบ., สคส., อัยการ lawaid@ago.go.th)
  const RELATED_AGENCIES_CITIZEN = [
    {
      id: "police",
      title: "ตำรวจไซเบอร์ / สถานีตำรวจท้องที่",
      short: "แจ้งความคดีอาญา ข่มขู่ แอปเงินกู้เถื่อน หรือฉ้อโกงออนไลน์",
      hotline: "1441",
      channel: "www.thaipoliceonline.go.th",
      url: "https://www.thaipoliceonline.go.th",
      note: "เตรียมสลิปโอนเงิน ภาพแชท และชื่อบัญชีผู้รับโอนเพื่อประกอบการแจ้งความ",
    },
    {
      id: "attorney",
      title: "สำนักงานอัยการสูงสุด (สคช.)",
      short: "ขอรับคำปรึกษากฎหมายและแนวทางแก้ไขหนี้อย่างเป็นธรรม",
      hotline: "1157",
      channel: "อีเมล lawaid@ago.go.th (ระบุหัวข้อ Pico Finance)",
      url: "mailto:lawaid@ago.go.th?subject=Pico%20Finance",
      note: "กรุณาระบุชื่อเรื่องอีเมล (Subject) ว่า Pico Finance เพื่อความรวดเร็วในการคัดแยกเรื่อง",
    },
    {
      id: "damrongdhama",
      title: "ศูนย์ดำรงธรรมจังหวัด",
      short: "ร้องเรียนปัญหาหนี้นอกระบบและการทวงถามหนี้ในระดับพื้นที่",
      hotline: "1567",
      channel: "www.damrongdhama.moi.go.th",
      url: "https://www.damrongdhama.moi.go.th",
      note: "สามารถยื่นเรื่องได้ ณ ศาลากลางจังหวัดทั่วประเทศ หรือโทรสายด่วน 1567 ตลอด 24 ชั่วโมง",
    },
    {
      id: "ocpb",
      title: "สคบ. (สำนักงานคณะกรรมการคุ้มครองผู้บริโภค)",
      short: "ร้องเรียนเรื่องสัญญาเงินกู้ ค่าธรรมเนียมแฝง หรือโฆษณาไม่ชัดเจน",
      hotline: "1166",
      channel: "complaint.ocpb.go.th",
      url: "https://complaint.ocpb.go.th",
      mapUrl: "https://maps.google.com/?q=สำนักงานคณะกรรมการคุ้มครองผู้บริโภค+ศูนย์ราชการแจ้งวัฒนะ",
      note: "ศูนย์ราชการเฉลิมพระเกียรติ 80 พรรษา อาคารรัฐประศาสนภักดี (อาคาร B) แจ้งวัฒนะ กรุงเทพฯ",
    },
    {
      id: "pdpc",
      title: "สคส. (คุ้มครองข้อมูลส่วนบุคคล / PDPC)",
      short: "ร้องเรียนกรณีแอปเข้าถึงข้อมูลมือถือเกินจำเป็นหรือเปิดเผยข้อมูลให้ผู้อื่น",
      hotline: "02-114-8504",
      channel: "www.pdpc.or.th",
      url: "https://www.pdpc.or.th",
      note: "กรณีเจ้าหนี้โทรหาญาติ/เพื่อนร่วมงาน หรือบังคับขอสิทธิ์เข้าถึงสมุดโทรศัพท์และรูปภาพ",
    },
  ];

  // ==================== VISITOR STATS SECTION (Silver Entrance Style) ====================
  function VisitorStatsSection({ stats }) {
    const num = (v) => (stats ? Number(v || 0).toLocaleString("th-TH") : "–");
    return html`
      <section className="bg-white py-12 px-4 sm:px-6 border-t border-slate-100" aria-labelledby="visitor-stats-heading">
        <div className="max-w-6xl mx-auto">
          <h2 id="visitor-stats-heading" className="text-2xl sm:text-3xl font-extrabold text-[#101A33]">
            สถิติจำนวนผู้เข้าชมระบบ
          </h2>
          <p role="status" className="text-sm text-[#333B4D] mt-1 mb-6">
            ${stats ? `ข้อมูล ณ วันที่ ${stats.as_of_th}` : "กำลังโหลดข้อมูลสถิติ..."}
          </p>

          <dl className="civic-stats-grid m-0">
            <div className="civic-stats-item">
              <dt>
                <div className="text-sm font-bold text-[#101A33]">ยอดสะสม</div>
                <div className="text-xs text-[#566074] mt-0.5">
                  ${stats ? `ตั้งแต่ ${stats.first_visit_th}` : "กำลังประมวลผล"}
                </div>
              </dt>
              <dd className="m-0">
                <div id="stat-total-visits" className="civic-stats-num">${num(stats?.total_visits)}</div>
                <div className="text-xs text-[#566074] mt-1">ครั้ง</div>
              </dd>
            </div>

            <div className="civic-stats-item">
              <dt>
                <div className="text-sm font-bold text-[#101A33]">ยอดประจำเดือน</div>
                <div className="text-xs text-[#566074] mt-0.5">
                  ${stats ? stats.month_th : "กำลังประมวลผล"}
                </div>
              </dt>
              <dd className="m-0">
                <div id="stat-monthly-visits" className="civic-stats-num">${num(stats?.monthly_visits)}</div>
                <div className="text-xs text-[#566074] mt-1">ครั้ง</div>
              </dd>
            </div>

            <div className="civic-stats-item">
              <dt>
                <div className="text-sm font-bold text-[#101A33]">ยอดประจำสัปดาห์</div>
                <div className="text-xs text-[#566074] mt-0.5">
                  ${stats ? `ตั้งแต่${stats.week_start_th}` : "กำลังประมวลผล"}
                </div>
              </dt>
              <dd className="m-0">
                <div id="stat-weekly-visits" className="civic-stats-num">${num(stats?.weekly_visits)}</div>
                <div className="text-xs text-[#566074] mt-1">ครั้ง</div>
              </dd>
            </div>
          </dl>
        </div>
      </section>
    `;
  }

  // ==================== 1. LANDING PAGE (หน้าหลัก 1359) ====================
  function LandingPage({ onNavigate, onMatchedCompany, visitStats, showToast }) {
    const [screenQuery, setScreenQuery] = useState("");
    const [screenLoading, setScreenLoading] = useState(false);
    const [notFoundModal, setNotFoundModal] = useState(null);

    const handleScreenSubmit = async (e) => {
      e.preventDefault();
      const q = screenQuery.trim();
      if (!q) {
        showToast("กรุณาพิมพ์ชื่อบริษัทหรือชื่อแอปปล่อยสินเชื่อ", "error");
        return;
      }
      setScreenLoading(true);
      try {
        const res = await fetch(`/api/screen?q=${encodeURIComponent(q)}&visitor_id=${encodeURIComponent(getVisitorId())}`);
        const json = await res.json();
        if (json.matched && json.matches?.length) {
          const best = json.matches[0];
          showToast(`คัดกรองพบในบัญชีพิโกไฟแนนซ์: ${best.name} — กำลังนำไปยังหน้าแจ้งเรื่องร้องเรียน`);
          onMatchedCompany(best);
        } else {
          setNotFoundModal({ query: q, message: json.message });
        }
      } catch (err) {
        showToast("ไม่สามารถตรวจสอบรายชื่อได้ชั่วคราว", "error");
      } finally {
        setScreenLoading(false);
      }
    };

    const services = [
      {
        img: "/feature-complaint.jpg",
        title: "แจ้งเรื่องร้องเรียนสินเชื่อพิโกไฟแนนซ์",
        desc: "กรอกข้อมูลและแนบเอกสารประกอบตามคำแนะนำ (หากยังไม่มีเอกสารครบก็สามารถส่งเรื่องได้ทันที)",
        cta: "เริ่มแจ้งเรื่องร้องเรียน",
        action: () => onNavigate("complaint"),
      },
      {
        img: "/feature-tracking.jpg",
        title: "ติดตามสถานะ & ช่องทางติดต่อหน่วยงาน",
        desc: "ตรวจสอบความคืบหน้าด้วยเลขรับเรื่อง แนบเอกสารเพิ่มเติม และดูช่องทางติดต่อตำรวจ อัยการ ศูนย์ดำรงธรรม สคบ. สคส.",
        cta: "ติดตามสถานะเคส",
        action: () => onNavigate("tracking"),
      },
      {
        img: "/hero-fpo.jpg",
        title: "ศูนย์แจ้งการเงินนอกระบบ",
        desc: "เข้าสู่เว็บไซต์ศูนย์แจ้งการเงินนอกระบบ 1359 เพื่อดูข้อมูลความรู้ กฎเกณฑ์ และช่องทางช่วยเหลือด้านการเงินนอกระบบ",
        cta: "ไปที่เว็บไซต์ www.1359.go.th",
        href: "https://www.1359.go.th",
      },
    ];

    return html`
      <div>
        <!-- TOP BAR: คัดกรองบริษัท / แอปปล่อยสินเชื่อ -->
        <section className="bg-brand-50 border-b border-brand-200 py-6 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <form id="screen-form" onSubmit=${handleScreenSubmit} className="rounded-2xl border-2 border-brand-300 bg-white p-4 sm:p-5 shadow-md space-y-3">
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
                  id="screen-input"
                  type="text"
                  value=${screenQuery}
                  onInput=${e => setScreenQuery(e.target.value)}
                  placeholder="พิมพ์ชื่อบริษัท หรือชื่อแอปปล่อยเงินกู้ เช่น บจก. นครศรี พิโก ไฟแนนซ์, เงินด่วนไว..."
                  className="flex-1 min-h-[52px] rounded-xl border-2 border-slate-300 bg-white px-4 text-base focus:outline-none focus:border-brand-600"
                />
                <button
                  id="screen-btn"
                  type="submit"
                  disabled=${screenLoading}
                  className="inline-flex items-center justify-center gap-2 min-h-[52px] px-7 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-base shadow-sm disabled:opacity-60 transition shrink-0"
                >
                  <${Icon} name="shieldCheck" className="w-5 h-5" />
                  ${screenLoading ? "กำลังคัดกรอง..." : "ตรวจสอบและคัดกรอง"}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>ลองค้นหาตัวอย่าง:</span>
                <button type="button" onClick=${() => setScreenQuery("บจก. นครศรี พิโก ไฟแนนซ์")} className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 hover:border-brand-400 font-semibold text-brand-700">
                  บจก. นครศรี พิโก ไฟแนนซ์ (มีใบอนุญาต)
                </button>
                <button type="button" onClick=${() => setScreenQuery("แอปเงินด่วนทันใจ 24 ชม.")} className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 hover:border-red-400 font-semibold text-red-700">
                  แอปเงินด่วนทันใจ 24 ชม. (ไม่มีในทะเบียน)
                </button>
              </div>
            </form>
          </div>
        </section>

        <!-- HERO BANNER -->
        <section className="bg-[#EAF2FE] pt-8 pb-10 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto">
            <div className="rounded-3xl overflow-hidden shadow-lg border border-brand-200 bg-gradient-to-r from-[#0D1730] via-[#013478] to-[#02449B] grid md:grid-cols-12 items-center">
              <div className="md:col-span-6 p-8 sm:p-10 text-white space-y-4">
                <div className="flex items-center gap-3">
                  <img src="/mof-seal.svg" alt="ตรากระทรวงการคลัง" className="w-16 h-16 bg-white rounded-full p-1 shrink-0" />
                  <div>
                    <div className="text-xs text-blue-200 font-bold">สำนักงานเศรษฐกิจการคลัง (สศค.) กระทรวงการคลัง</div>
                    <div className="text-xl sm:text-2xl font-extrabold leading-tight">ศูนย์แจ้งการเงินนอกระบบ 1359</div>
                  </div>
                </div>
                <p className="text-sm sm:text-base text-blue-100 leading-relaxed">
                  ช่องทางกลางสำหรับประชาชนตรวจสอบผู้ประกอบธุรกิจสินเชื่อพิโกไฟแนนซ์ แจ้งเรื่องร้องเรียน และติดตามความคืบหน้าอย่างโปร่งใส
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button onClick=${() => onNavigate("complaint")} className="min-h-[48px] px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold flex items-center gap-2 shadow-sm">
                    <${Icon} name="megaphone" className="w-5 h-5" />
                    แจ้งเรื่องร้องเรียน
                  </button>
                  <button onClick=${() => onNavigate("directory")} className="min-h-[48px] px-6 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold flex items-center gap-2">
                    <${Icon} name="map" className="w-5 h-5" />
                    ตรวจสอบผู้ประกอบการ
                  </button>
                </div>
              </div>
              <div className="md:col-span-6 h-full min-h-[240px]">
                <img src="/hero-fpo.jpg" alt="ศูนย์แจ้งการเงินนอกระบบ 1359" className="w-full h-full object-cover max-h-[360px]" />
              </div>
            </div>
          </div>
        </section>

        <!-- 3 QUICK SERVICE CARDS -->
        <section className="bg-brand-50/70 py-10 px-4 sm:px-6 border-t border-brand-100">
          <div className="max-w-6xl mx-auto space-y-6">
            <h2 className="text-2xl font-extrabold text-navy-900">บริการสำหรับประชาชน</h2>
            <div className="grid md:grid-cols-3 gap-5">
              ${services.map((s, idx) => html`
                <div key=${idx} className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
                  <img src=${s.img} alt=${s.title} className="w-full h-44 object-cover" />
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-extrabold text-navy-900">${s.title}</h3>
                      <p className="text-sm text-slate-600 mt-1.5">${s.desc}</p>
                    </div>
                    ${s.href ? html`
                      <a href=${s.href} target="_blank" rel="noopener" className="w-full min-h-[46px] rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm transition flex items-center justify-center gap-1.5">
                        <span>${s.cta}</span>
                        <${Icon} name="externalLink" className="w-4 h-4" />
                      </a>
                    ` : html`
                      <button onClick=${s.action} className="w-full min-h-[46px] rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm transition">
                        ${s.cta}
                      </button>
                    `}
                  </div>
                </div>
              `)}
            </div>
          </div>
        </section>

        <!-- VISITOR STATS (Silver Entrance Inspired — Real DB Counter) -->
        <${VisitorStatsSection} stats=${visitStats} />

        <!-- NOT FOUND -> CALL 1359 MODAL -->
        ${notFoundModal && html`
          <div id="call-1359-modal" className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4" onClick=${() => setNotFoundModal(null)}>
            <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-center" onClick=${e => e.stopPropagation()}>
              <div className="w-14 h-14 rounded-full bg-red-100 text-red-600 mx-auto flex items-center justify-center">
                <${Icon} name="phone" className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-extrabold text-navy-900">ไม่พบชื่อในบัญชีผู้ได้รับอนุญาต</h3>
              <p className="text-sm text-slate-600">
                ระบบคัดกรองไม่พบชื่อ <b>“${notFoundModal.query}”</b> ในบัญชีรายชื่อผู้ประกอบธุรกิจสินเชื่อพิโกไฟแนนซ์ที่ได้รับอนุญาตจากกระทรวงการคลัง อาจเข้าข่ายสินเชื่อนอกระบบ
              </p>
              <div className="space-y-2.5 pt-1">
                <a id="modal-call-1359-btn" href="tel:1359" className="w-full min-h-[50px] rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold flex items-center justify-center gap-2">
                  <${Icon} name="phone" className="w-5 h-5" />
                  โทร Call Center 1359 ทันที
                </a>
                <button
                  type="button"
                  onClick=${() => {
                    const q = notFoundModal.query;
                    setNotFoundModal(null);
                    onMatchedCompany({ unlicensed: true, name: q });
                  }}
                  className="w-full min-h-[46px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm"
                >
                  แจ้งเบาะแสเรื่องนี้ผ่านแบบฟอร์มร้องเรียน
                </button>
                <button type="button" onClick=${() => setNotFoundModal(null)} className="text-xs text-slate-500 underline pt-1">ปิดหน้าต่าง</button>
              </div>
            </div>
          </div>
        `}
      </div>
    `;
  }

  // ==================== 2. DIRECTORY PAGE (ตรวจสอบผู้ประกอบการ — NO RISK COLORS) ====================
  function DirectoryPage({ meta, onSelectForComplaint, showToast }) {
    const [selectedProv, setSelectedProv] = useState("ALL");
    const [q, setQ] = useState("");
    const svgRef = useRef(null);
    const tipRef = useRef(null);

    const sortedProvs = useMemo(() => [...(meta.provinces || [])].sort((a, b) => a.name.localeCompare(b.name, "th")), [meta.provinces]);
    const pilotProvs = useMemo(() => (meta.provinces || []).filter(p => p.pilot), [meta.provinces]);

    useEffect(() => {
      if (!svgRef.current || !tipRef.current || typeof window.renderRealisticThailandMap !== "function") return;
      const mapProvs = (meta.provinces || []).map(p => ({
        ...p,
        pilot: Boolean(p.pilot),
        operator_count: (meta.operators || []).filter(o => o.province_id === p.id).length,
      }));
      window.renderRealisticThailandMap(svgRef.current, tipRef.current, mapProvs, selectedProv === "ALL" ? "" : selectedProv, (pid) => {
        setSelectedProv(pid);
        const f = (meta.provinces || []).find(x => x.id === pid);
        if (f) showToast(`เลือกจังหวัด: ${f.name}`);
      });
    }, [selectedProv, meta.provinces, meta.operators]);

    const filteredOps = useMemo(() => {
      const ql = q.trim().toLowerCase();
      return (meta.operators || []).filter(op => {
        const matchProv = !selectedProv || selectedProv === "ALL" || op.province_id === selectedProv;
        const matchQ = !ql || `${op.name} ${op.license_no} ${op.province_name} ${op.district}`.toLowerCase().includes(ql);
        return ql ? matchQ : matchProv;
      });
    }, [meta.operators, selectedProv, q]);

    return html`
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src="/mof-seal.svg" alt="ตรากระทรวงการคลัง" className="w-12 h-12 shrink-0" />
            <div>
              <h1 className="text-2xl font-extrabold text-navy-900">ตรวจสอบผู้ประกอบการพิโกไฟแนนซ์</h1>
              <p className="text-sm text-slate-600">จังหวัดนำร่อง (จุดสีฟ้า 5 แห่ง): <b>นครศรีธรรมราช (หลัก) · พัทลุง · สงขลา · นครราชสีมา · กรุงเทพมหานคร</b></p>
            </div>
          </div>
          <button onClick=${() => setSelectedProv("ALL")} className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold hover:bg-slate-50">
            ดูทั้งหมด (${meta.operators.length} แห่ง)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-slate-600">ทางลัดจังหวัดนำร่อง:</span>
          ${pilotProvs.map(p => html`
            <button
              key=${p.id}
              type="button"
              onClick=${() => setSelectedProv(p.id)}
              className=${`px-3 py-1.5 rounded-full font-bold border transition ${selectedProv === p.id ? "bg-sky-600 text-white border-sky-600" : "bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100"}`}
            >
              ● ${p.name}
            </button>
          `)}
        </div>

        <div className="grid md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs relative">
            <div ref=${tipRef} className="map-tooltip"></div>
            <svg ref=${svgRef} viewBox="0 0 320 540" className="map-svg"></svg>
            <div className="text-xs text-center text-slate-500 mt-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-sky-500 mr-1 align-middle"></span>จังหวัดนำร่อง 5 แห่ง (นครศรีธรรมราช, พัทลุง, สงขลา, นครราชสีมา, กรุงเทพฯ)
            </div>
          </div>

          <div className="md:col-span-7 space-y-4">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <select value=${selectedProv} onChange=${e => setSelectedProv(e.target.value)} className="min-h-[48px] rounded-xl border-2 border-slate-300 bg-white px-3.5 text-sm font-semibold">
                <option value="ALL">ทุกจังหวัด</option>
                ${sortedProvs.map(p => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}
              </select>
              <input type="text" value=${q} onInput=${e => setQ(e.target.value)} placeholder="ค้นหาชื่อบริษัท หรือเลขใบอนุญาต..." className="flex-1 min-h-[48px] rounded-xl border-2 border-slate-300 px-3.5 text-sm" />
            </div>

            <div className="space-y-3">
              ${filteredOps.length === 0 ? html`
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-8 text-center text-sm text-slate-600">
                  ยังไม่พบผู้ประกอบการที่จดทะเบียนในจังหวัดนี้ในฐานข้อมูลจำลอง · ท่านสามารถกด “ดูทั้งหมด” เพื่อตรวจดูรายชื่อที่มีอยู่
                </div>
              ` : filteredOps.map(op => html`
                <div key=${op.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="font-extrabold text-base text-navy-900">${op.name}</div>
                    <div className="text-xs text-slate-600">
                      เลขใบอนุญาต: <b>${op.license_no}</b> · ประเภท: <b>${op.license_type === "pico_plus" ? "พิโกพลัส (วงเงินไม่เกิน 100,000 บาท)" : "พิโกไฟแนนซ์ (วงเงินไม่เกิน 50,000 บาท)"}</b>
                    </div>
                    <div className="text-xs text-brand-700 font-semibold">เขตพื้นที่ให้บริการที่ได้รับอนุญาต: ${op.province_name} (${op.district})</div>
                  </div>
                  <button
                    onClick=${() => onSelectForComplaint(op)}
                    className="min-h-[44px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shrink-0"
                  >
                    แจ้งเรื่องบริษัทนี้
                  </button>
                </div>
              `)}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== 3. CITIZEN COMPLAINT PAGE (แจ้งเรื่องร้องเรียน — ZERO INTERNAL CODES/COLORS/AI!) ====================
  function ComplaintPage({ meta, prefill, onOpenTracking, showToast }) {
    const [step, setStep] = useState(1);

    const [isLicensed, setIsLicensed] = useState(() => (prefill?.unlicensed ? false : true));
    const [selectedOpId, setSelectedOpId] = useState(() => prefill?.id || meta.operators[0]?.id || null);
    const [lenderContact, setLenderContact] = useState(() => (prefill?.unlicensed ? prefill.name || "" : ""));
    const [borrowProvinceId, setBorrowProvinceId] = useState(() => prefill?.province_id || "nakhon-si-thammarat");
    const [loanAmount, setLoanAmount] = useState("20000");

    // Plain Thai citizen issue slugs (ZERO Rxx/Yxx/Gxx/U01!) + "อื่นๆ"
    const [selectedSlugs, setSelectedSlugs] = useState([]);
    const [otherChecked, setOtherChecked] = useState(false);
    const [otherIssueText, setOtherIssueText] = useState("");
    const [openGroups, setOpenGroups] = useState(() => ({
      "ดอกเบี้ย ค่าธรรมเนียม และยอดเงิน": true,
      "การทวงหนี้และพฤติกรรมแอป": true,
      "สัญญา เอกสาร และพื้นที่ให้บริการ": false,
      "การบริการและขอความช่วยเหลือ": false,
    }));
    const [narrative, setNarrative] = useState("");
    const [listening, setListening] = useState(false);

    // Structured fields aligned with real citizen email complaint format (Sections 1–4)
    const [transferDateTime, setTransferDateTime] = useState("");
    const [actualReceived, setActualReceived] = useState("");
    const [receiverBank, setReceiverBank] = useState("");
    const [senderBank, setSenderBank] = useState("");
    const [invoiceRef, setInvoiceRef] = useState("");
    const [billedTotal, setBilledTotal] = useState("");
    const [dueDateText, setDueDateText] = useState("");
    const [hiddenFeeDesc, setHiddenFeeDesc] = useState("");
    const [appName, setAppName] = useState("");
    const [appWebsite, setAppWebsite] = useState("");
    const [appEmail, setAppEmail] = useState("");
    const [appAddress, setAppAddress] = useState("");
    const [requestedActions, setRequestedActions] = useState([
      "ตรวจสอบพฤติกรรมและการปฏิบัติตามกฎหมายของผู้ประกอบการและแอปพลิเคชัน",
      "ประสานงานและชี้แจงแนวทางการชำระคืนเฉพาะเงินต้นที่ได้รับจริงพร้อมดอกเบี้ยตามที่กฎหมายกำหนด โดยไม่คิดค่าบริการแฝง",
    ]);
    const [requestedActionOther, setRequestedActionOther] = useState("");

    // Smart real-time tailored document recommendation (citizen-safe, no Rxx/Yxx/Gxx)
    const [evidenceGuide, setEvidenceGuide] = useState(null);
    const [guideLoading, setGuideLoading] = useState(false);

    // Optional Evidence (NO mandatory * asterisk — Soft Requirement friendly!)
    const [uploadedFiles, setUploadedFiles] = useState([]);

    // Step 3 Contact + Digital KYC Simulation + Step 4 Review Document
    const [kycModalOpen, setKycModalOpen] = useState(false);
    const [kycMethod, setKycMethod] = useState("");
    const [complainantName, setComplainantName] = useState("");
    const [complainantPhone, setComplainantPhone] = useState("");
    const [complainantId, setComplainantId] = useState("");
    const [complainantAddress, setComplainantAddress] = useState("");
    const [complainantWorkAddress, setComplainantWorkAddress] = useState("");
    const [pdpaConsent, setPdpaConsent] = useState(false);
    const [signoffName, setSignoffName] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [receipt, setReceipt] = useState(null);

    const sortedProvs = useMemo(() => [...(meta.provinces || [])].sort((a, b) => a.name.localeCompare(b.name, "th")), [meta.provinces]);
    const selectedOp = useMemo(() => (isLicensed ? (meta.operators || []).find(o => o.id === Number(selectedOpId)) : null), [isLicensed, selectedOpId, meta.operators]);
    const borrowProv = useMemo(() => (meta.provinces || []).find(p => p.id === borrowProvinceId), [meta.provinces, borrowProvinceId]);

    const citizenIssues = meta.citizen_issues || [];

    const groupedIssues = useMemo(() => {
      const order = [
        "ดอกเบี้ย ค่าธรรมเนียม และยอดเงิน",
        "การทวงหนี้และพฤติกรรมแอป",
        "สัญญา เอกสาร และพื้นที่ให้บริการ",
        "การบริการและขอความช่วยเหลือ",
      ];
      return order.map(g => ({
        name: g,
        items: citizenIssues.filter(x => (x.group || "อื่นๆ") === g),
      })).filter(g => g.items.length > 0);
    }, [citizenIssues]);

    const fetchEvidenceGuide = async () => {
      setGuideLoading(true);
      try {
        const res = await fetch("/api/citizen/evidence-guide", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            is_licensed: isLicensed,
            operator_id: isLicensed ? selectedOpId : null,
            borrow_province_id: borrowProvinceId,
            selected_issue_slugs: selectedSlugs,
            other_issue: otherChecked ? otherIssueText.trim() : "",
            narrative: narrative.trim(),
          }),
        });
        if (res.ok) setEvidenceGuide(await res.json());
      } catch (e) { /* fallback handled in UI */ }
      finally { setGuideLoading(false); }
    };

    const goToStep = async (n) => {
      setStep(n);
      if (n === 2) await fetchEvidenceGuide();
    };

    const toggleSlug = (slug) => {
      setSelectedSlugs(prev => prev.includes(slug) ? prev.filter(x => x !== slug) : [...prev, slug]);
    };

    const startSpeechToText = () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        showToast("เบราว์เซอร์นี้ไม่รองรับการพิมพ์ด้วยเสียง กรุณาพิมพ์ข้อความแทนนะครับ", "error");
        return;
      }
      const rec = new SR();
      rec.lang = "th-TH";
      rec.interimResults = false;
      setListening(true);
      rec.onresult = (ev) => {
        const text = ev.results?.[0]?.[0]?.transcript || "";
        if (text) setNarrative(prev => (prev ? prev + " " + text : text));
        setListening(false);
      };
      rec.onerror = () => { setListening(false); showToast("จับเสียงไม่สำเร็จ สามารถพิมพ์แก้ไขได้ตามปกติครับ", "error"); };
      rec.onend = () => setListening(false);
      rec.start();
    };

    const handleFileChange = async (e) => {
      const files = Array.from(e.target.files || []);
      const converted = [];
      for (const f of files.slice(0, 8 - uploadedFiles.length)) {
        if (f.size > 5 * 1024 * 1024) {
          showToast(`ไฟล์ ${f.name} ใหญ่เกิน 5 MB`, "error");
          continue;
        }
        const b64 = await fileToBase64(f);
        converted.push({ name: f.name, type: f.type || "application/octet-stream", size: f.size, data: b64 });
      }
      setUploadedFiles(prev => [...prev, ...converted]);
      e.target.value = "";
    };

    const handleSubmit = async (e) => {
      e.preventDefault();
      if (!complainantName.trim()) {
        showToast("กรุณากรอกชื่อ-นามสกุลผู้ร้องเรียนนะครับ", "error");
        return;
      }
      if (!complainantPhone.trim()) {
        showToast("กรุณากรอกเบอร์โทรศัพท์ติดต่อกลับนะครับ", "error");
        return;
      }
      if (!complainantAddress.trim()) {
        showToast("กรุณากรอกที่อยู่ปัจจุบันนะครับ", "error");
        return;
      }
      if (!pdpaConsent) {
        showToast("กรุณากดติ๊กอนุญาตให้เจ้าหน้าที่นำข้อมูลไปช่วยตรวจสอบเรื่องนี้นะครับ", "error");
        return;
      }
      if (!signoffName.trim()) {
        showToast("กรุณาพิมพ์ชื่อเพื่อยืนยันก่อนส่งเรื่องครับ", "error");
        return;
      }
      setSubmitting(true);
      try {
        const finalRequests = [...requestedActions];
        if (requestedActionOther.trim()) finalRequests.push(requestedActionOther.trim());
        const structured = {
          transfer_datetime: transferDateTime.trim(),
          actual_received: actualReceived.trim(),
          receiver_bank: receiverBank.trim(),
          sender_bank: senderBank.trim(),
          invoice_ref: invoiceRef.trim(),
          billed_total: billedTotal.trim(),
          due_date_text: dueDateText.trim(),
          hidden_fee_desc: hiddenFeeDesc.trim(),
          app_name: appName.trim(),
          app_website: appWebsite.trim(),
          app_email: appEmail.trim(),
          app_address: appAddress.trim(),
          requested_actions: finalRequests,
        };
        const res = await fetch("/api/complaints", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            is_licensed: isLicensed,
            operator_id: isLicensed ? selectedOpId : null,
            borrow_province_id: borrowProvinceId,
            borrow_province_name: borrowProv?.name || "",
            loan_amount: Number(actualReceived || loanAmount || 0),
            lender_contact: appName.trim() || lenderContact,
            selected_issue_slugs: selectedSlugs,
            other_issue: otherChecked ? otherIssueText.trim() : "",
            narrative: [narrative.trim(), hiddenFeeDesc.trim() ? `ค่าบริการแฝง: ${hiddenFeeDesc.trim()}` : ""].filter(Boolean).join(" · "),
            files: uploadedFiles,
            complainant_name: complainantName.trim(),
            complainant_phone: complainantPhone.trim(),
            complainant_id: complainantId.trim(),
            complainant_address: complainantAddress.trim(),
            complainant_work_address: complainantWorkAddress.trim(),
            structured_details: structured,
            pdpa_consent: pdpaConsent,
            signoff_name: signoffName.trim(),
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "ส่งคำร้องไม่สำเร็จ");
        setReceipt(json.receipt);
        showToast(`ส่งเรื่องเรียบร้อยแล้ว เลขรับเรื่อง ${json.tracking_id}`);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        showToast(err.message, "error");
      } finally {
        setSubmitting(false);
      }
    };

    if (receipt) {
      return html`
        <div className="max-w-2xl mx-auto px-4 py-10">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-7 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <${Icon} name="checkCircle" className="w-9 h-9" />
            </div>
            <div>
              <div className="text-sm font-bold text-emerald-700">${receipt.status_th}</div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 mt-1">
                เลขรับเรื่อง: <span id="citizen-receipt-id" className="text-brand-600">${receipt.tracking_id}</span>
              </h2>
              <p className="text-sm text-slate-600 mt-1">กรุณาจดหรือแคปหน้าจอเลขรับเรื่องนี้ไว้ใช้ติดตามความคืบหน้านะครับ</p>
            </div>
            <div className="text-left bg-slate-50 rounded-2xl border border-slate-200 p-4 text-sm space-y-1.5">
              <div><b>บริษัท / ผู้ให้กู้:</b> ${receipt.operator_name}</div>
              <div><b>จังหวัดที่ทำสัญญา:</b> ${receipt.borrow_province_name}</div>
              <div><b>เรื่องที่แจ้ง:</b> ${(receipt.issue_labels || []).join(" · ")}</div>
              <div><b>เอกสารแนบ:</b> ${receipt.evidence_note}</div>
              <div><b>วันที่แจ้งเรื่อง:</b> ${receipt.signoff_timestamp}</div>
              <div><b>กำหนดแจ้งความคืบหน้า:</b> ภายใน ${receipt.facil_15d_due_display} (15 วัน)</div>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <button onClick=${() => onOpenTracking(receipt.tracking_id)} className="min-h-[48px] px-6 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold">
                ติดตามสถานะเคสนี้
              </button>
              <button onClick=${() => { setReceipt(null); setStep(1); setSelectedSlugs([]); setNarrative(""); setUploadedFiles([]); }} className="min-h-[48px] px-6 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold">
                แจ้งเรื่องเพิ่มเติม
              </button>
            </div>
          </div>
        </div>
      `;
    }

    return html`
      <div className="max-w-6xl mx-auto px-3 sm:px-6 py-7">
        <div className="wizard-card bg-white grid lg:grid-cols-12">
          <!-- Left Sidebar -->
          <aside className="lg:col-span-4 wizard-left text-white p-6 space-y-5">
            <div className="flex items-center gap-3">
              <img src="/mof-seal.svg" alt="ตรากระทรวงการคลัง" className="w-12 h-12 bg-white rounded-full p-1 shrink-0" />
              <div>
                <div className="text-xs text-blue-200 font-semibold">สำนักงานเศรษฐกิจการคลัง (สศค.)</div>
                <div className="font-extrabold text-base leading-tight">แจ้งเรื่องร้องเรียนสินเชื่อพิโกไฟแนนซ์</div>
              </div>
            </div>
            <div className="space-y-2.5">
              ${[
                { n: 1, title: "1. ข้อมูลเงินกู้และพฤติการณ์" },
                { n: 2, title: "2. แนบเอกสารประกอบ" },
                { n: 3, title: "3. ข้อมูลผู้ร้องเรียน" },
                { n: 4, title: "4. ตรวจสอบเอกสารคำร้อง" },
              ].map(s => html`
                <button key=${s.n} type="button" onClick=${() => goToStep(s.n)} className=${`w-full text-left px-4 py-3 rounded-xl font-bold text-sm transition ${step === s.n ? "bg-white text-navy-900 shadow-sm" : "bg-white/10 text-blue-100 hover:bg-white/20"}`}>
                  ${s.title}
                </button>
              `)}
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 p-3.5 text-xs text-blue-100 leading-relaxed">
              ข้อมูลของท่านจะถูกส่งให้เจ้าหน้าที่ สศค. ตรวจสอบอย่างเป็นธรรม หากยังไม่มีเอกสารครบก็สามารถกดส่งเรื่องได้ทันทีนะครับ
            </div>
          </aside>

          <!-- Right Form -->
          <div className="lg:col-span-8 p-5 sm:p-8 space-y-6">
            ${prefill?.name && isLicensed && html`
              <div id="matched-banner" className="rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 p-3.5 text-sm">
                <b>คัดกรองพบในบัญชีพิโกไฟแนนซ์ที่ได้รับอนุญาต:</b> ${prefill.name} (${prefill.license_no}) — เลือกบริษัทและจังหวัดให้ท่านอัตโนมัติแล้ว
              </div>
            `}

            ${step === 1 && html`
              <div className="space-y-5">
                <h2 className="text-2xl font-extrabold text-navy-900">ระบุผู้ให้กู้และเรื่องที่ต้องการร้องเรียน</h2>

                <div className="grid sm:grid-cols-2 gap-3">
                  <button type="button" onClick=${() => setIsLicensed(true)} className=${`p-3.5 rounded-xl border-2 text-left font-bold text-sm ${isLicensed ? "border-brand-600 bg-brand-50 text-brand-900" : "border-slate-200 bg-white text-slate-600"}`}>
                    มีชื่อบริษัทในทะเบียน สศค.
                  </button>
                  <button type="button" id="citizen-unlicensed-btn" onClick=${() => setIsLicensed(false)} className=${`p-3.5 rounded-xl border-2 text-left font-bold text-sm ${!isLicensed ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600"}`}>
                    ไม่พบชื่อบริษัท / กู้นอกระบบ / แอปออนไลน์
                  </button>
                </div>

                ${isLicensed ? html`
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-bold text-navy-900 mb-1">ชื่อบริษัทที่กู้เงิน</label>
                      <select value=${selectedOpId || ""} onChange=${e => setSelectedOpId(Number(e.target.value))} className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 bg-white px-3 text-sm font-semibold">
                        ${(meta.operators || []).map(op => html`<option key=${op.id} value=${op.id}>${op.name} (${op.province_name})</option>`)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-navy-900 mb-1">จังหวัดที่ท่านทำสัญญาเงินกู้</label>
                      <select id="citizen-province-select" value=${borrowProvinceId} onChange=${e => setBorrowProvinceId(e.target.value)} className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 bg-white px-3 text-sm font-semibold">
                        ${sortedProvs.map(p => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}
                      </select>
                    </div>
                  </div>
                  ${selectedOp && borrowProv && selectedOp.province_id !== borrowProvinceId && html`
                    <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 text-xs text-amber-950 font-semibold">
                      หมายเหตุ: บริษัทนี้จดทะเบียนอนุญาตในจังหวัด${selectedOp.province_name} แต่ท่านระบุว่าทำสัญญาในจังหวัด${borrowProv.name} — เจ้าหน้าที่จะนำข้อมูลนี้ไปตรวจสอบสิทธิให้ท่านเป็นพิเศษครับ
                    </div>
                  `}
                ` : html`
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-bold text-navy-900 mb-1">ชื่อแอป / เพจ / ผู้ปล่อยกู้ (ถ้าทราบ)</label>
                      <input type="text" value=${lenderContact} onInput=${e => setLenderContact(e.target.value)} placeholder="เช่น แอปเงินด่วนทันใจ / เพจ FB" className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 px-3.5 text-sm" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-navy-900 mb-1">จังหวัดที่เกิดเหตุ</label>
                      <select value=${borrowProvinceId} onChange=${e => setBorrowProvinceId(e.target.value)} className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 bg-white px-3 text-sm font-semibold">
                        ${sortedProvs.map(p => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}
                      </select>
                    </div>
                  </div>
                `}

                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-sm font-bold text-navy-900">เรื่องที่ต้องการแจ้ง (แบ่งตามหมวดหมู่ เลือกได้หลายข้อครับ)</label>
                    ${(selectedSlugs.length > 0 || (otherChecked && otherIssueText.trim())) && html`
                      <span className="text-xs font-bold text-brand-700">เลือกแล้ว ${selectedSlugs.length + (otherChecked && otherIssueText.trim() ? 1 : 0)} หัวข้อ</span>
                    `}
                  </div>

                  <!-- Selected Pills Summary -->
                  ${selectedSlugs.length > 0 && html`
                    <div className="flex flex-wrap gap-1.5">
                      ${selectedSlugs.map(sl => {
                        const obj = citizenIssues.find(x => x.slug === sl);
                        return html`
                          <button key=${sl} type="button" onClick=${() => toggleSlug(sl)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-600 text-white text-xs font-semibold hover:bg-brand-700">
                            <span className="max-w-[230px] truncate">${obj?.label || sl}</span>
                            <span>×</span>
                          </button>
                        `;
                      })}
                    </div>
                  `}

                  <!-- 4 Grouped Accordions (Progressive Disclosure — Friendly on Mobile & Desktop) -->
                  <div className="space-y-2">
                    ${groupedIssues.map(grp => {
                      const isOpen = Boolean(openGroups[grp.name]);
                      const selCount = grp.items.filter(it => selectedSlugs.includes(it.slug)).length;
                      return html`
                        <div key=${grp.name} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                          <button
                            type="button"
                            onClick=${() => setOpenGroups(prev => ({ ...prev, [grp.name]: !prev[grp.name] }))}
                            className="w-full px-3.5 py-3 bg-slate-50 hover:bg-brand-50/60 flex items-center justify-between gap-2 text-left transition"
                          >
                            <span className="font-bold text-sm text-navy-900 flex items-center gap-2">
                              <span>${grp.name}</span>
                              ${selCount > 0 && html`<span className="px-2 py-0.5 rounded-full bg-brand-600 text-white text-[11px] font-bold">เลือก ${selCount}</span>`}
                            </span>
                            <span className="text-xs font-bold text-slate-500">${isOpen ? "ซ่อน ▲" : "เลือกหัวข้อ ▼"}</span>
                          </button>
                          ${isOpen && html`
                            <div className="p-2.5 grid sm:grid-cols-2 gap-2 border-t border-slate-100">
                              ${grp.items.map(item => {
                                const checked = selectedSlugs.includes(item.slug);
                                return html`
                                  <label key=${item.slug} className=${`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer text-xs sm:text-sm transition ${checked ? "border-brand-600 bg-brand-50 font-semibold text-brand-900" : "border-slate-200 bg-white hover:border-brand-300"}`}>
                                    <input type="checkbox" checked=${checked} onChange=${() => toggleSlug(item.slug)} className="mt-1 w-4 h-4 accent-brand-600 shrink-0" />
                                    <span>${item.label}</span>
                                  </label>
                                `;
                              })}
                            </div>
                          `}
                        </div>
                      `;
                    })}

                    <!-- Other (อื่นๆ โปรดระบุ) -->
                    <div className=${`rounded-xl border p-3 transition ${otherChecked ? "border-brand-600 bg-brand-50/50" : "border-slate-200 bg-white"}`}>
                      <label className="flex items-center gap-2.5 cursor-pointer text-sm font-bold text-navy-900">
                        <input id="citizen-other-checkbox" type="checkbox" checked=${otherChecked} onChange=${e => setOtherChecked(e.target.checked)} className="w-4 h-4 accent-brand-600" />
                        <span>อื่นๆ (กรณีมีประเด็นใหม่ที่ไม่มีในรายการข้างต้น — โปรดระบุ)</span>
                      </label>
                      ${otherChecked && html`
                        <input
                          id="citizen-other-issue"
                          type="text"
                          value=${otherIssueText}
                          onInput=${e => setOtherIssueText(e.target.value)}
                          placeholder="พิมพ์ประเด็นที่ต้องการร้องเรียนเพิ่มเติม เช่น ถูกยึดเอกสารสำคัญ, เปลี่ยนเงื่อนไขกะทันหัน..."
                          className="mt-2.5 w-full min-h-[44px] rounded-xl border-2 border-brand-300 bg-white px-3.5 text-sm focus:outline-none focus:border-brand-600"
                        />
                      `}
                    </div>
                  </div>
                </div>

                <!-- Email-Format Section 1: ข้อมูลการรับเงินกู้ -->
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="text-sm font-extrabold text-navy-900">1. ข้อมูลการรับเงินกู้ (ช่วยให้เจ้าหน้าที่ตรวจสอบยอดเงินได้ตรงประเด็น)</div>
                  <div className="grid sm:grid-cols-2 gap-3 text-sm">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">วันที่และเวลาที่ได้รับเงินโอน</label>
                      <input type="text" value=${transferDateTime} onInput=${e => setTransferDateTime(e.target.value)} placeholder="เช่น 23 ธ.ค. 2569 เวลา 17:53 น." className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs sm:text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">จำนวนเงินที่ได้รับจริง (บาท)</label>
                      <input id="citizen-actual-received" type="number" min="0" step="0.01" value=${actualReceived} onInput=${e => setActualReceived(e.target.value)} placeholder="เช่น 2600" className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs sm:text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">บัญชีธนาคารผู้รับโอน (ของผู้กู้)</label>
                      <input type="text" value=${receiverBank} onInput=${e => setReceiverBank(e.target.value)} placeholder="เช่น SCB 171-255562-2 ชื่อบัญชี..." className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs sm:text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">บัญชีต้นทางผู้โอน (ของผู้ให้กู้)</label>
                      <input type="text" value=${senderBank} onInput=${e => setSenderBank(e.target.value)} placeholder="เช่น KBANK x7311 บจก. ..." className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs sm:text-sm" />
                    </div>
                  </div>
                </div>

                <!-- Email-Format Section 2 (Billing Details) -->
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="text-sm font-extrabold text-navy-900">2. รายละเอียดใบแจ้งหนี้และยอดที่ถูกเรียกเก็บ (ถ้ามี)</div>
                  <div className="grid sm:grid-cols-2 gap-3 text-sm">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">หมายเลขอ้างอิงสัญญา / ใบแจ้งหนี้</label>
                      <input type="text" value=${invoiceRef} onInput=${e => setInvoiceRef(e.target.value)} placeholder="เช่น 15852486117..." className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs sm:text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">ยอดเรียกเก็บชำระรวมทั้งสิ้น (บาท)</label>
                      <input type="text" value=${billedTotal} onInput=${e => setBilledTotal(e.target.value)} placeholder="เช่น 4,113.64 บาท" className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs sm:text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">กำหนดวันชำระ / ระยะเวลาชำระ</label>
                      <input type="text" value=${dueDateText} onInput=${e => setDueDateText(e.target.value)} placeholder="เช่น 29 ธ.ค. 2569 (ระยะเวลา 6 วัน)" className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs sm:text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">ค่าบริการแฝง / ขายพ่วง (เช่น E-news, แพ็กเกจ)</label>
                      <input type="text" value=${hiddenFeeDesc} onInput=${e => setHiddenFeeDesc(e.target.value)} placeholder="เช่น ค่าบริการ E-news แพ็กเกจ Smart 1,511 บาท" className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-xs sm:text-sm" />
                    </div>
                  </div>
                </div>

                <!-- Email-Format Section 3: ข้อมูลบริษัทจากหน้าแอปพลิเคชัน (Collapsible) -->
                <details className="rounded-2xl border border-slate-200 bg-white p-4">
                  <summary className="text-sm font-extrabold text-navy-900 cursor-pointer">3. ข้อมูลบริษัทจากหน้าแอปพลิเคชัน (ชื่อแอป, เว็บไซต์, อีเมล, ที่อยู่ — กรอกเพิ่มเติมถ้าทราบ)</summary>
                  <div className="grid sm:grid-cols-2 gap-3 mt-3 text-sm">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">ชื่อแอปพลิเคชัน / ช่องทางที่กู้</label>
                      <input type="text" value=${appName} onInput=${e => setAppName(e.target.value)} placeholder="เช่น แอปอุ่นใจแคช" className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-xs sm:text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">เว็บไซต์ทางการ / ลิงก์เพจ</label>
                      <input type="text" value=${appWebsite} onInput=${e => setAppWebsite(e.target.value)} placeholder="https://..." className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-xs sm:text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">อีเมลติดต่อของบริษัท</label>
                      <input type="text" value=${appEmail} onInput=${e => setAppEmail(e.target.value)} placeholder="เช่น customerservice@..." className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-xs sm:text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">ที่อยู่บริษัท (ตามที่ระบุในแอป)</label>
                      <input type="text" value=${appAddress} onInput=${e => setAppAddress(e.target.value)} placeholder="เลขที่ / อาคาร / ถนน / จังหวัด" className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-xs sm:text-sm" />
                    </div>
                  </div>
                </details>

                <!-- Email-Format Section 4: สิ่งที่ขอให้ สศค. ดำเนินการ -->
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                  <div className="text-sm font-extrabold text-navy-900">4. สิ่งที่ขอให้ สศค. ดำเนินการ</div>
                  <div className="space-y-1.5">
                    ${[
                      "ตรวจสอบพฤติกรรมและการปฏิบัติตามกฎหมายของผู้ประกอบการและแอปพลิเคชัน",
                      "ประสานงานและชี้แจงแนวทางการชำระคืนเฉพาะเงินต้นที่ได้รับจริงพร้อมดอกเบี้ยตามที่กฎหมายกำหนด โดยไม่คิดค่าบริการแฝง",
                      "ให้ผู้ประกอบการหยุดการทวงถามหนี้ที่ไม่เหมาะสมและหยุดติดต่อบุคคลภายนอก",
                    ].map(reqTxt => {
                      const chk = requestedActions.includes(reqTxt);
                      return html`
                        <label key=${reqTxt} className="flex items-start gap-2 text-xs sm:text-sm text-slate-800 cursor-pointer">
                          <input type="checkbox" checked=${chk} onChange=${() => setRequestedActions(prev => chk ? prev.filter(x => x !== reqTxt) : [...prev, reqTxt])} className="mt-1 w-4 h-4 accent-brand-600 shrink-0" />
                          <span>${reqTxt}</span>
                        </label>
                      `;
                    })}
                    <input type="text" value=${requestedActionOther} onInput=${e => setRequestedActionOther(e.target.value)} placeholder="ระบุคำขอเพิ่มเติม (ถ้ามี)..." className="w-full min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 text-xs sm:text-sm mt-1" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-sm font-bold text-navy-900">เล่าเหตุการณ์ที่เกิดขึ้นเพิ่มเติม</label>
                    <button type="button" onClick=${startSpeechToText} className=${`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border ${listening ? "bg-red-600 text-white border-red-600" : "bg-white text-brand-700 border-brand-300 hover:bg-brand-50"}`}>
                      <${Icon} name="mic" className="w-3.5 h-3.5" />
                      ${listening ? "กำลังฟังเสียง..." : "พูดแทนการพิมพ์"}
                    </button>
                  </div>
                  <textarea
                    id="citizen-narrative"
                    rows="4"
                    value=${narrative}
                    onInput=${e => setNarrative(e.target.value)}
                    placeholder="เล่าเหตุการณ์คร่าวๆ เช่น กู้เมื่อไร ยอดเงินเท่าไร โดนเรียกเก็บหรือทวงหนี้อย่างไร (กดพิมพ์ด้วยเสียงแล้วแก้คำได้ครับ)"
                    className="w-full rounded-xl border-2 border-slate-300 p-3.5 text-base focus:outline-none focus:border-brand-600"
                  ></textarea>
                </div>

                <div className="flex justify-end">
                  <button id="citizen-step1-next" type="button" onClick=${() => goToStep(2)} className="min-h-[50px] px-7 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold flex items-center gap-2">
                    ถัดไป: ดูรายการเอกสารที่ควรแนบ
                    <${Icon} name="arrowRight" className="w-4 h-4" />
                  </button>
                </div>
              </div>
            `}

            ${step === 2 && html`
              <div className="space-y-5">
                <div>
                  <h2 className="text-2xl font-extrabold text-navy-900">2. แนบเอกสารหรือหลักฐานประกอบ</h2>
                  <p className="text-sm text-slate-600 mt-1">ระบบได้ประมวลผลรายการเอกสารที่ตรงกับประเด็นที่ท่านแจ้งไว้ด้านล่าง เพื่อให้เจ้าหน้าที่พิจารณาช่วยเหลือได้รวดเร็วและตรงประเด็นยิ่งขึ้น</p>
                </div>

                <!-- Smart Tailored Evidence Checklist (Citizen-Safe, NO Rxx/Yxx/Gxx, NO mandatory *) -->
                <div id="smart-evidence-guide" className="rounded-2xl bg-brand-50 border border-brand-200 p-4 sm:p-5 space-y-3">
                  ${guideLoading ? html`
                    <div className="text-sm text-brand-800 font-bold">กำลังจัดเตรียมรายการเอกสารที่ตรงกับเรื่องของท่าน...</div>
                  ` : html`
                    <div className="space-y-2">
                      <div className="text-sm font-extrabold text-brand-900">เอกสารสำคัญที่แนะนำให้แนบ (ตรงตามประเด็นที่ท่านแจ้ง):</div>
                      <ul className="list-disc pl-5 space-y-1 text-sm text-slate-800 font-medium">
                        ${(evidenceGuide?.primary_docs || ["สลิปโอนเงินเข้า-ออก", "สำเนาสัญญาเงินกู้", "ภาพหน้าจอแชท LINE"]).map((g, i) => html`<li key=${i}>${g}</li>`)}
                      </ul>
                    </div>
                    ${(evidenceGuide?.supporting_docs || []).length > 0 && html`
                      <div className="pt-2 border-t border-brand-200/70 space-y-1">
                        <div className="text-xs font-bold text-slate-700">เอกสารประกอบเพิ่มเติม (ถ้ามี):</div>
                        <ul className="list-disc pl-5 space-y-0.5 text-xs text-slate-600">
                          ${evidenceGuide.supporting_docs.map((g, i) => html`<li key=${i}>${g}</li>`)}
                        </ul>
                      </div>
                    `}
                  `}
                </div>

                <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand-300 bg-slate-50 hover:bg-brand-50 p-7 cursor-pointer text-center transition">
                  <${Icon} name="upload" className="w-8 h-8 text-brand-600 mb-2" />
                  <span className="font-bold text-sm text-brand-800">เลือกไฟล์เอกสาร รูปภาพ สลิป แชท หรือไฟล์เสียง (ส่งเรื่องก่อนแล้วแนบเพิ่มภายหลังได้)</span>
                  <span className="text-xs text-slate-500 mt-1">อัปโหลดได้สูงสุด 8 ไฟล์ (ไม่เกิน 5 MB ต่อไฟล์)</span>
                  <input type="file" multiple accept="image/*,.pdf,.txt,.mp3,.m4a,.wav,.mp4" onChange=${handleFileChange} className="hidden" />
                </label>

                ${uploadedFiles.length > 0 && html`
                  <div className="space-y-2">
                    ${uploadedFiles.map((f, idx) => html`
                      <div key=${idx} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs">
                        <span className="font-semibold truncate">${f.name} (${Math.max(1, Math.round((f.size || 0) / 1024))} KB)</span>
                        <button type="button" onClick=${() => setUploadedFiles(prev => prev.filter((_, i) => i !== idx))} className="text-red-600 p-1"><${Icon} name="trash" className="w-4 h-4" /></button>
                      </div>
                    `)}
                  </div>
                `}

                <!-- Official Legal Notice under พ.ร.บ. การอำนวยความสะดวกฯ (7 วันทำการ) -->
                <div id="evidence-7day-notice" className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 text-xs text-amber-950 leading-relaxed">
                  <b>*หมายเหตุ:</b> ${evidenceGuide?.official_notice || "กรณีเอกสารหลักฐานยังไม่ครบถ้วน ท่านสามารถส่งเรื่องร้องเรียนไว้ก่อนและนำส่งหลักฐานเพิ่มเติมผ่านหน้า “ติดตามสถานะเคส” ได้ภายใน 7 วันทำการ นับแต่วันที่ยื่นเรื่อง (ตามหลักเกณฑ์ พ.ร.บ. การอำนวยความสะดวกฯ) หากพ้นกำหนดเวลาดังกล่าวยังไม่ได้รับเอกสารประกอบการพิจารณา ระบบขอสงวนสิทธิ์ยุติเรื่องชั่วคราว โดยท่านสามารถยื่นเรื่องร้องเรียนเข้ามาใหม่ได้ทุกเมื่อเมื่อเตรียมหลักฐานพร้อมแล้ว"}
                </div>

                <div className="flex justify-between gap-3">
                  <button type="button" onClick=${() => setStep(1)} className="min-h-[50px] px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center gap-2">
                    <${Icon} name="arrowLeft" className="w-4 h-4" />
                    ย้อนกลับ
                  </button>
                  <button id="citizen-step2-next" type="button" onClick=${() => setStep(3)} className="min-h-[50px] px-7 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold flex items-center gap-2">
                    ตรวจสอบ
                    <${Icon} name="arrowRight" className="w-4 h-4" />
                  </button>
                </div>
              </div>
            `}

            ${step === 3 && html`
              <div className="space-y-5">
                <div>
                  <h2 className="text-2xl font-extrabold text-navy-900">3. ข้อมูลผู้ร้องเรียนและยืนยันตัวตน</h2>
                  <p className="text-sm text-slate-600 mt-1">กรอกข้อมูลติดต่อเพื่อให้เจ้าหน้าที่ สศค. ประสานงานและแจ้งความคืบหน้าได้ถูกต้อง</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" id="kyc-open-btn" onClick=${() => setKycModalOpen(true)} className="min-h-[46px] px-5 rounded-xl bg-navy-900 hover:bg-slate-800 text-white font-bold text-sm">
                    ยืนยันตัวตนดิจิทัล
                  </button>
                  ${kycMethod && html`<span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold">ยืนยันตัวตนผ่าน ${kycMethod} แล้ว</span>`}
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-sm font-bold text-navy-900 mb-1">ชื่อ-นามสกุล ผู้ร้องเรียน <span className="text-red-600">*</span></label>
                    <input id="citizen-name" type="text" required value=${complainantName} onInput=${e => { setComplainantName(e.target.value); if (!signoffName) setSignoffName(e.target.value); }} className="w-full min-h-[46px] rounded-xl border-2 border-slate-300 px-3.5 text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-navy-900 mb-1">เบอร์โทรติดต่อกลับ <span className="text-red-600">*</span></label>
                    <input id="citizen-phone" type="tel" required value=${complainantPhone} onInput=${e => setComplainantPhone(e.target.value)} placeholder="08x-xxx-xxxx" className="w-full min-h-[46px] rounded-xl border-2 border-slate-300 px-3.5 text-sm" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-bold text-navy-900 mb-1">เลขบัตรประชาชน 13 หลัก <span className="text-red-600">*</span></label>
                    <input id="citizen-idcard" type="text" required value=${complainantId} onInput=${e => setComplainantId(e.target.value)} placeholder="x-xxxx-xxxxx-xx-x" className="w-full min-h-[46px] rounded-xl border-2 border-slate-300 px-3.5 text-sm" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-bold text-navy-900 mb-1">ที่อยู่ปัจจุบัน <span className="text-red-600">*</span></label>
                    <input id="citizen-current-address" type="text" required value=${complainantAddress} onInput=${e => setComplainantAddress(e.target.value)} placeholder="บ้านเลขที่ หมู่ ถนน ตำบล/แขวง อำเภอ/เขต จังหวัด รหัสไปรษณีย์" className="w-full min-h-[46px] rounded-xl border-2 border-slate-300 px-3.5 text-sm" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-bold text-navy-900 mb-1">ที่อยู่ที่ทำงาน</label>
                    <input id="citizen-work-address" type="text" value=${complainantWorkAddress} onInput=${e => setComplainantWorkAddress(e.target.value)} placeholder="ชื่อสถานที่ทำงาน อำเภอ/เขต จังหวัด (ถ้ามี)" className="w-full min-h-[46px] rounded-xl border-2 border-slate-300 px-3.5 text-sm" />
                  </div>
                </div>

                <div className="flex justify-between gap-3">
                  <button type="button" onClick=${() => setStep(2)} className="min-h-[50px] px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center gap-2">
                    <${Icon} name="arrowLeft" className="w-4 h-4" />
                    ย้อนกลับ
                  </button>
                  <button
                    id="citizen-step3-review-btn"
                    type="button"
                    onClick=${() => {
                      if (!complainantName.trim()) { showToast("กรุณากรอกชื่อ-นามสกุลผู้ร้องเรียนนะครับ", "error"); return; }
                      if (!complainantPhone.trim()) { showToast("กรุณากรอกเบอร์โทรติดต่อกลับนะครับ", "error"); return; }
                      if (!complainantId.trim()) { showToast("กรุณากรอกเลขบัตรประชาชน 13 หลักนะครับ", "error"); return; }
                      if (!complainantAddress.trim()) { showToast("กรุณากรอกที่อยู่ปัจจุบันนะครับ", "error"); return; }
                      if (!signoffName) setSignoffName(complainantName.trim());
                      setStep(4);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="min-h-[50px] px-7 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold flex items-center gap-2"
                  >
                    ตรวจสอบ
                    <${Icon} name="arrowRight" className="w-4 h-4" />
                  </button>
                </div>
              </div>
            `}

            ${step === 4 && html`
              <form onSubmit=${handleSubmit} className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-2xl font-extrabold text-navy-900">4. ตรวจสอบเอกสารคำร้องก่อนลงนามและส่งเรื่อง</h2>
                    <p className="text-sm text-slate-600 mt-1">ช่วยตรวจทานหนังสือคำร้องด้านล่างอีกครั้งก่อนกดส่งนะครับ</p>
                  </div>
                  <button type="button" onClick=${() => window.print()} className="px-4 py-2 rounded-xl border border-brand-300 bg-brand-50 text-brand-800 text-xs font-bold hover:bg-brand-100">
                    พิมพ์ / บันทึกเอกสารคำร้อง (PDF)
                  </button>
                </div>

                <!-- OFFICIAL COMPLAINT REVIEW DOCUMENT (MATCHING REAL EMAIL FORMAT) -->
                <div id="citizen-review-document" className="rounded-2xl border-2 border-slate-300 bg-white p-5 sm:p-7 shadow-xs space-y-4 text-sm leading-relaxed text-slate-800">
                  <div className="flex items-center justify-between gap-3 border-b-2 border-brand-600 pb-3">
                    <div className="flex items-center gap-3">
                      <img src="/mof-seal.svg" alt="ตรากระทรวงการคลัง" className="w-11 h-11" />
                      <div>
                        <div className="font-extrabold text-navy-900">หนังสือร้องเรียนและขอให้ตรวจสอบพฤติกรรมผู้ประกอบธุรกิจสินเชื่อพิโกไฟแนนซ์</div>
                        <div className="text-xs text-slate-500">วันที่ยื่นเรื่อง: ${new Date().toLocaleString("th-TH")}</div>
                      </div>
                    </div>
                  </div>

                  <div><b>เรียน</b> ผู้อำนวยการสำนักงานเศรษฐกิจการคลัง / ศูนย์รับแจ้งการเงินนอกระบบ (1359)</div>

                  <p className="m-0">
                    ข้าพเจ้า <b>${complainantName || "-"}</b> ที่อยู่ปัจจุบัน <b>${complainantAddress || "-"}</b>
                    ${complainantWorkAddress ? ` ที่อยู่ที่ทำงาน ${complainantWorkAddress}` : ""} โทรศัพท์ <b>${complainantPhone || "-"}</b>
                    ขอยื่นเรื่องร้องเรียนและขอให้ทางสำนักงานเศรษฐกิจการคลัง (สศค.) ตรวจสอบพฤติกรรมการให้บริการของ
                    <b>${appName || (isLicensed ? selectedOp?.name : lenderContact) || "ผู้ให้กู้"}</b>
                    ${isLicensed && selectedOp ? ` (ระบุว่าให้บริการโดย ${selectedOp.name} ใบอนุญาต ${selectedOp.license_no})` : ""}
                    โดยมีรายละเอียดดังนี้
                  </p>

                  <div className="space-y-1">
                    <div className="font-extrabold text-navy-900">1. ข้อมูลการรับเงินกู้</div>
                    <ul className="list-disc pl-5 m-0 space-y-0.5 text-xs sm:text-sm">
                      <li>วันที่และเวลาที่ได้รับเงินโอน: <b>${transferDateTime || "ไม่ระบุ"}</b></li>
                      <li>บัญชีธนาคารผู้รับโอน (ผู้กู้): <b>${receiverBank || "ไม่ระบุ"}</b></li>
                      <li>จำนวนเงินที่ได้รับจริง: <b>${actualReceived ? `${Number(actualReceived).toLocaleString("th-TH")} บาท` : "ไม่ระบุ"}</b></li>
                      <li>บัญชีต้นทางผู้โอน (ผู้ให้กู้): <b>${senderBank || "ไม่ระบุ"}</b></li>
                    </ul>
                  </div>

                  <div className="space-y-1">
                    <div className="font-extrabold text-navy-900">2. พฤติกรรมที่เข้าข่ายผิดกฎหมายและเอาเปรียบผู้บริโภค</div>
                    <ul className="list-disc pl-5 m-0 space-y-0.5 text-xs sm:text-sm">
                      ${invoiceRef && html`<li>หมายเลขอ้างอิงสัญญา / ใบแจ้งหนี้: <b>${invoiceRef}</b></li>`}
                      ${billedTotal && html`<li>ยอดเรียกเก็บชำระรวมทั้งสิ้น: <b>${billedTotal}</b> ${dueDateText ? `(กำหนดชำระ: ${dueDateText})` : ""}</li>`}
                      ${hiddenFeeDesc && html`<li>ค่าบริการแฝง / ขายพ่วงที่ถูกเรียกเก็บ: <b>${hiddenFeeDesc}</b></li>`}
                      <li>ประเด็นที่ร้องเรียน: <b>${[
                        ...selectedSlugs.map(sl => citizenIssues.find(x => x.slug === sl)?.label || sl),
                        ...(otherChecked && otherIssueText.trim() ? [`อื่นๆ: ${otherIssueText.trim()}`] : []),
                      ].join(" · ") || "ตามรายละเอียดเหตุการณ์"}</b></li>
                      ${narrative && html`<li>รายละเอียดเพิ่มเติม: ${narrative}</li>`}
                    </ul>
                  </div>

                  <div className="space-y-1">
                    <div className="font-extrabold text-navy-900">3. ข้อมูลบริษัทจากหน้าแอปพลิเคชัน / ช่องทางติดต่อ</div>
                    <ul className="list-disc pl-5 m-0 space-y-0.5 text-xs sm:text-sm">
                      <li>ชื่อบริษัท / ผู้ให้กู้: <b>${isLicensed ? selectedOp?.name : (lenderContact || "ไม่ระบุ")}</b></li>
                      ${appName && html`<li>ชื่อแอปพลิเคชัน: <b>${appName}</b></li>`}
                      ${appWebsite && html`<li>เว็บไซต์ทางการ: <b>${appWebsite}</b></li>`}
                      ${appEmail && html`<li>อีเมลติดต่อ: <b>${appEmail}</b></li>`}
                      <li>ที่อยู่บริษัท / จังหวัดทำสัญญา: <b>${appAddress || (isLicensed ? `จังหวัด${selectedOp?.province_name}` : `จังหวัด${borrowProv?.name}`)}</b></li>
                    </ul>
                  </div>

                  <div className="space-y-1">
                    <div className="font-extrabold text-navy-900">4. สิ่งที่ขอให้ สศค. ดำเนินการ</div>
                    <ul className="list-disc pl-5 m-0 space-y-0.5 text-xs sm:text-sm">
                      ${[...requestedActions, ...(requestedActionOther.trim() ? [requestedActionOther.trim()] : [])].map((r, i) => html`<li key=${i}>${r}</li>`)}
                    </ul>
                  </div>

                  <div className="border-t border-slate-200 pt-2.5 text-xs sm:text-sm">
                    <b>ทั้งนี้ ข้าพเจ้าได้แนบหลักฐานประกอบการพิจารณา:</b> ${uploadedFiles.length > 0 ? uploadedFiles.map(f => f.name).join(", ") : "ยังไม่ได้แนบไฟล์ในขั้นตอนนี้ (สามารถแนบเพิ่มเติมได้ภายใน 7 วันทำการผ่านหน้าติดตามสถานะเคส)"}
                  </div>
                </div>

                <!-- PDPA & Sign-off -->
                <div className="rounded-2xl border border-brand-200 bg-brand-50/40 p-4 space-y-3">
                  <label className="flex items-start gap-2.5 bg-white rounded-xl p-3 border border-brand-200 cursor-pointer">
                    <input id="citizen-pdpa" type="checkbox" checked=${pdpaConsent} onChange=${e => setPdpaConsent(e.target.checked)} className="mt-1 w-4 h-4 accent-brand-600 shrink-0" />
                    <span className="text-xs text-slate-800">อนุญาตให้เจ้าหน้าที่ สศค. นำข้อมูลในคำร้องฉบับนี้ไปตรวจสอบและประสานหน่วยงานที่เกี่ยวข้องเพื่อช่วยเหลือท่านตามกฎหมายคุ้มครองข้อมูลส่วนบุคคล</span>
                  </label>
                  <div>
                    <label className="block text-xs font-bold text-navy-900 mb-1">ลงชื่อผู้ร้องเรียนเพื่อยืนยันความถูกต้องก่อนส่งเรื่อง <span className="text-red-600">*</span></label>
                    <input id="citizen-signoff" type="text" required value=${signoffName} onInput=${e => setSignoffName(e.target.value)} placeholder="พิมพ์ชื่อ-นามสกุลของท่าน" className="w-full min-h-[46px] rounded-xl border-2 border-brand-300 bg-white px-3.5 text-sm font-semibold" />
                  </div>
                </div>

                <div className="flex justify-between gap-3">
                  <button type="button" onClick=${() => setStep(3)} className="min-h-[50px] px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center gap-2">
                    <${Icon} name="arrowLeft" className="w-4 h-4" />
                    แก้ไขข้อมูล
                  </button>
                  <button id="citizen-submit-btn" type="submit" disabled=${submitting} className="min-h-[52px] px-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-md disabled:opacity-60">
                    ${submitting ? "กำลังส่งเรื่อง..." : "ยืนยันส่งเรื่องร้องเรียน"}
                  </button>
                </div>
              </form>
            `}
          </div>
        </div>

        <!-- 3-Channel Digital KYC Pop-up (เป๋าตัง / ทางรัฐ / ThaiD) -->
        ${kycModalOpen && html`
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4" onClick=${() => setKycModalOpen(false)}>
            <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl" onClick=${e => e.stopPropagation()}>
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-extrabold text-navy-900">เลือกช่องทางยืนยันตัวตนดิจิทัล</h3>
                <button onClick=${() => setKycModalOpen(false)} className="p-1 text-slate-500"><${Icon} name="x" className="w-5 h-5" /></button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                ${[
                  { id: "เป๋าตัง", color: "bg-sky-600", short: "เป๋าตัง" },
                  { id: "ทางรัฐ", color: "bg-emerald-600", short: "ทางรัฐ" },
                  { id: "ThaiD", color: "bg-indigo-700", short: "ThaiD" },
                ].map(ch => html`
                  <button key=${ch.id} type="button" onClick=${() => {
                    setKycMethod(ch.id);
                    if (!complainantName) setComplainantName("นางสาวทดสอบ ใจดี");
                    if (!signoffName) setSignoffName("นางสาวทดสอบ ใจดี");
                    if (!complainantId) setComplainantId("1100200334455");
                    setKycModalOpen(false);
                    showToast(`ยืนยันตัวตนผ่าน ${ch.id} สำเร็จ (จำลอง)`);
                  }} className="rounded-2xl border-2 border-slate-200 hover:border-brand-500 p-4 flex flex-col items-center gap-2 transition">
                    <span className=${`w-12 h-12 rounded-2xl ${ch.color} text-white font-extrabold text-xs flex items-center justify-center shadow-sm`}>${ch.short}</span>
                    <span className="text-xs font-bold text-slate-800">${ch.short}</span>
                  </button>
                `)}
              </div>
            </div>
          </div>
        `}
      </div>
    `;
  }

  // ==================== 4. TRACKING PAGE (ติดตามสถานะเคส + 5 ช่องทางติดต่อหน่วยงาน) ====================
  function TrackingPage({ initialId = "", showToast }) {
    const [tid, setTid] = useState(initialId || "TRK-2570-000104");
    const [caseData, setCaseData] = useState(null);
    const [err, setErr] = useState("");
    const [loading, setLoading] = useState(false);
    const [extraFiles, setExtraFiles] = useState([]);
    const [extraNote, setExtraNote] = useState("");
    const [uploading, setUploading] = useState(false);
    const [agencyModal, setAgencyModal] = useState(null);

    const lookup = async (targetId) => {
      const idVal = (targetId !== undefined ? targetId : tid).trim();
      if (!idVal) return;
      setLoading(true);
      setErr("");
      try {
        const res = await fetch(`/api/tracking/${encodeURIComponent(idVal)}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "ไม่พบเลขรับเรื่อง");
        setCaseData(json.case);
      } catch (e) {
        setCaseData(null);
        setErr(e.message);
      } finally {
        setLoading(false);
      }
    };

    useEffect(() => {
      if (initialId) {
        setTid(initialId);
        lookup(initialId);
      }
    }, [initialId]);

    const handleExtraFile = async (e) => {
      const list = Array.from(e.target.files || []);
      const conv = [];
      for (const f of list.slice(0, 5)) {
        const b64 = await fileToBase64(f);
        conv.push({ name: f.name, type: f.type || "application/octet-stream", size: f.size, data: b64 });
      }
      setExtraFiles(prev => [...prev, ...conv]);
      e.target.value = "";
    };

    const submitExtra = async (e) => {
      e.preventDefault();
      if (!caseData || (!extraFiles.length && !extraNote.trim())) return;
      setUploading(true);
      try {
        const res = await fetch(`/api/tracking/${encodeURIComponent(caseData.tracking_id)}/upload`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ files: extraFiles, note: extraNote.trim() }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "แนบไฟล์ไม่สำเร็จ");
        setExtraFiles([]);
        setExtraNote("");
        showToast("แนบหลักฐานเพิ่มเติมเรียบร้อยแล้ว");
        await lookup(caseData.tracking_id);
      } catch (er) {
        showToast(er.message, "error");
      } finally {
        setUploading(false);
      }
    };

    return html`
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div className="flex items-center gap-3">
            <img src="/mof-seal.svg" alt="ตรากระทรวงการคลัง" className="w-12 h-12 shrink-0" />
            <div>
              <h1 className="text-2xl font-extrabold text-navy-900">ติดตามสถานะเรื่องร้องเรียน</h1>
              <p className="text-sm text-slate-600">กรอกเลขรับเรื่อง (Tracking ID) เช่น TRK-2570-000101 หรือ TRK-2570-000104</p>
            </div>
          </div>

          <form onSubmit=${e => { e.preventDefault(); lookup(); }} className="flex flex-col sm:flex-row gap-2.5">
            <input type="text" value=${tid} onInput=${e => setTid(e.target.value)} placeholder="เช่น TRK-2570-000104" className="flex-1 min-h-[50px] rounded-xl border-2 border-slate-300 px-4 text-base" />
            <button type="submit" disabled=${loading} className="min-h-[50px] px-7 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold">
              ${loading ? "กำลังค้นหา..." : "ตรวจสอบสถานะ"}
            </button>
          </form>

          ${err && html`<div className="rounded-xl bg-red-50 border border-red-200 text-red-700 p-3 text-sm font-semibold">${err}</div>`}

          ${caseData && html`
            <div className="space-y-5 border-t border-slate-200 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-500">เลขรับเรื่อง</div>
                  <div className="text-2xl font-extrabold text-brand-700">${caseData.tracking_id}</div>
                </div>
                <span className="px-4 py-1.5 rounded-full bg-brand-50 text-brand-800 border border-brand-200 text-sm font-bold">${caseData.status_label}</span>
              </div>

              <!-- Simple 3-step Citizen Progress Stepper (No Risk Colors/Codes!) -->
              <div className="grid grid-cols-3 gap-2">
                ${[
                  { n: 1, lbl: "รับเรื่องเรียบร้อย" },
                  { n: 2, lbl: "เจ้าหน้าที่กำลังตรวจสอบ" },
                  { n: 3, lbl: "ประสานงานดำเนินการ" },
                ].map(st => html`
                  <div key=${st.n} className=${`rounded-xl p-3 text-center text-xs font-bold border ${caseData.step >= st.n ? "bg-brand-600 text-white border-brand-600" : "bg-slate-50 text-slate-500 border-slate-200"}`}>
                    ${st.n}. ${st.lbl}
                  </div>
                `)}
              </div>

              <div className="grid sm:grid-cols-2 gap-3 text-sm bg-slate-50 rounded-xl p-4 border border-slate-200">
                <div><b>บริษัท / ผู้ให้กู้:</b> ${caseData.operator_name}</div>
                <div><b>จังหวัดที่ทำสัญญา:</b> ${caseData.borrow_province_name}</div>
                <div className="sm:col-span-2"><b>เรื่องที่แจ้ง:</b> ${(caseData.issue_labels || []).join(" · ")}</div>
                <div><b>เอกสารแนบ:</b> ${caseData.evidence_note} (${(caseData.files || []).length} ไฟล์)</div>
                <div><b>กำหนดแจ้งความคืบหน้า:</b> ${caseData.facil_15d_due_display}</div>
              </div>

              <!-- Timeline & Upload Additional Evidence -->
              <div className="grid md:grid-cols-2 gap-5">
                <div className="space-y-2.5">
                  <h3 className="text-sm font-extrabold text-navy-900">ประวัติการดำเนินงาน</h3>
                  ${(caseData.timeline || []).map(t => html`
                    <div key=${t.id} className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1">
                      <div className="flex justify-between gap-2">
                        <span className="font-bold text-brand-700">${t.title}</span>
                        <span className="text-slate-500">${t.created_at}</span>
                      </div>
                      <div className="text-slate-700">${t.message}</div>
                    </div>
                  `)}
                </div>

                <form onSubmit=${submitExtra} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3 h-fit">
                  <h3 className="text-sm font-extrabold text-navy-900">แนบเอกสารหรือแจ้งข้อมูลเพิ่มเติม</h3>
                  <textarea rows="2" value=${extraNote} onInput=${e => setExtraNote(e.target.value)} placeholder="ข้อความเพิ่มเติมถึงเจ้าหน้าที่..." className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs"></textarea>
                  <input type="file" multiple accept="image/*,.pdf,.txt,.mp3,.wav" onChange=${handleExtraFile} className="block w-full text-xs text-slate-600" />
                  ${extraFiles.length > 0 && html`<div className="text-xs text-brand-700 font-semibold">เลือกแล้ว ${extraFiles.length} ไฟล์</div>`}
                  <button type="submit" disabled=${uploading} className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs">
                    ${uploading ? "กำลังบันทึก..." : "ส่งเอกสารเพิ่มเติม"}
                  </button>
                </form>
              </div>
            </div>
          `}
        </div>

        <!-- 5 RELATED AGENCIES (CONTACT ONLY — INCLUDES สคบ., สคส., อัยการ lawaid@ago.go.th) -->
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-extrabold text-navy-900">ช่องทางติดต่อหน่วยงานที่เกี่ยวข้อง</h2>
            <p className="text-sm text-slate-600">กดที่หน่วยงานเพื่อดูเบอร์สายด่วน เว็บไซต์ หรืออีเมลสำหรับติดต่อโดยตรง</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            ${RELATED_AGENCIES_CITIZEN.map(ag => html`
              <button key=${ag.id} type="button" onClick=${() => setAgencyModal(ag)} className="text-left bg-white rounded-2xl border border-slate-200 hover:border-brand-400 p-4 shadow-xs transition space-y-1.5">
                <div className="font-extrabold text-sm text-navy-900">${ag.title}</div>
                <div className="text-xs text-slate-600">${ag.short}</div>
                <div className="text-xs font-bold text-brand-700 pt-1">สายด่วน: ${ag.hotline} · ดูช่องทางติดต่อ →</div>
              </button>
            `)}
          </div>
        </section>

        ${agencyModal && html`
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4" onClick=${() => setAgencyModal(null)}>
            <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl" onClick=${e => e.stopPropagation()}>
              <div className="flex justify-between items-start gap-2">
                <h3 className="text-lg font-extrabold text-navy-900">${agencyModal.title}</h3>
                <button onClick=${() => setAgencyModal(null)} className="p-1 text-slate-500"><${Icon} name="x" className="w-5 h-5" /></button>
              </div>
              <p className="text-sm text-slate-700">${agencyModal.short}</p>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-sm space-y-1.5">
                <div><b>สายด่วน:</b> <a href=${`tel:${agencyModal.hotline.replace(/[^0-9]/g, "")}`} className="text-brand-700 font-bold">${agencyModal.hotline}</a></div>
                <div><b>ช่องทางออนไลน์:</b> ${agencyModal.channel}</div>
                <div className="text-xs text-slate-600 pt-1">${agencyModal.note}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <a href=${agencyModal.url} target="_blank" rel="noopener" className="flex-1 min-h-[44px] rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center justify-center gap-1.5">
                  <${Icon} name="externalLink" className="w-4 h-4" />
                  เปิดช่องทางติดต่อ
                </a>
                ${agencyModal.mapUrl && html`
                  <a href=${agencyModal.mapUrl} target="_blank" rel="noopener" className="min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center">
                    ดูแผนที่
                  </a>
                `}
              </div>
            </div>
          </div>
        `}
      </div>
    `;
  }

  // ==================== MAIN APP SHELL (RESTORED 5-TAB CIVIC PORTAL) ====================
  function App() {
    const pathToTab = (p) => {
      if (p.startsWith("/directory")) return "directory";
      if (p.startsWith("/complaint")) return "complaint";
      if (p.startsWith("/tracking")) return "tracking";
      if (p.startsWith("/officer")) return "officer";
      return "home";
    };

    const [tab, setTab] = useState(() => pathToTab(window.location.pathname));
    const [meta, setMeta] = useState(null);
    const [visitStats, setVisitStats] = useState(null);
    const [prefill, setPrefill] = useState(null);
    const [trackInitId, setTrackInitId] = useState("");
    const [toast, setToast] = useState(null);

    const showToast = (message, type = "ok") => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 4200);
    };

    const loadMeta = async () => {
      const res = await fetch("/api/meta");
      setMeta(await res.json());
    };

    const recordAndLoadVisits = async (pageKey) => {
      try {
        const dev = window.innerWidth < 768 ? "mobile" : "desktop";
        const res = await fetch("/api/visits", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitor_id: getVisitorId(), page: pageKey, device_type: dev, event_type: "visit" }),
        });
        if (res.ok) setVisitStats(await res.json());
      } catch (e) { /* silent */ }
    };

    useEffect(() => {
      loadMeta();
      recordAndLoadVisits(tab);
      const onPop = () => setTab(pathToTab(window.location.pathname));
      window.addEventListener("popstate", onPop);
      return () => window.removeEventListener("popstate", onPop);
    }, []);

    const navigate = (nextTab) => {
      setTab(nextTab);
      const urlMap = { home: "/", directory: "/directory", complaint: "/complaint", tracking: "/tracking", officer: "/officer" };
      window.history.pushState({}, "", urlMap[nextTab] || "/");
      window.scrollTo({ top: 0, behavior: "smooth" });
      recordAndLoadVisits(nextTab);
    };

    const navItems = [
      { id: "home", label: "หน้าหลัก 1359", icon: "home" },
      { id: "directory", label: "ตรวจสอบผู้ประกอบการ", icon: "map" },
      { id: "complaint", label: "แจ้งเรื่องร้องเรียน", icon: "megaphone" },
      { id: "tracking", label: "ติดตามสถานะเคส", icon: "search" },
      { id: "officer", label: "เจ้าหน้าที่ สศค.", icon: "shieldCheck" },
    ];

    return html`
      <div className="min-h-screen flex flex-col bg-white">
        <!-- Top Official Policy Banner -->
        <div className="bg-navy-900 text-white text-xs py-1.5 px-4">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>ต้นแบบเพื่อการศึกษานโยบายโครงการพัฒนานักบริหารการเปลี่ยนแปลงรุ่นใหม่ รุ่นที่ 18</span>
            <span className="text-amber-300 font-bold">สายด่วนศูนย์แจ้งการเงินนอกระบบ 1359</span>
          </div>
        </div>

        <!-- Sticky Header + 5 Navigation Tabs -->
        <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
          <div className="max-w-6xl mx-auto px-3 sm:px-6 flex flex-wrap items-center justify-between gap-3 py-2.5">
            <button onClick=${() => navigate("home")} className="flex items-center gap-3 text-left">
              <img src="/mof-seal.svg" alt="ตรากระทรวงการคลัง" className="w-11 h-11 shrink-0" />
              <div>
                <div className="font-extrabold text-base sm:text-lg text-navy-900 leading-tight flex items-center gap-2">
                  ศูนย์แจ้งการเงินนอกระบบ 1359
                  <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[11px] font-bold border border-brand-200">Pico Connect</span>
                </div>
                <div className="text-xs text-slate-500">สำนักงานเศรษฐกิจการคลัง (สศค.) กระทรวงการคลัง</div>
              </div>
            </button>

            <div className="flex items-center gap-2">
              <a href="tel:1359" className="px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5">
                <${Icon} name="phone" className="w-4 h-4" />
                CALL CENTER 1359
              </a>
              <button onClick=${() => { setPrefill(null); navigate("complaint"); }} className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5">
                <${Icon} name="megaphone" className="w-4 h-4" />
                ร้องเรียนสินเชื่อ พิโกไฟแนนซ์
              </button>
            </div>
          </div>

          <nav className="border-t border-slate-100 bg-white overflow-x-auto">
            <div className="max-w-6xl mx-auto px-2 sm:px-6 flex">
              ${navItems.map(it => html`
                <button
                  key=${it.id}
                  id=${`nav-${it.id}-tab`}
                  onClick=${() => navigate(it.id)}
                  className=${`civic-nav-tab px-3 sm:px-5 text-xs sm:text-sm whitespace-nowrap flex items-center gap-1.5 shrink-0 ${tab === it.id ? "active" : "text-slate-600 hover:bg-slate-50"}`}
                >
                  <${Icon} name=${it.icon} className="w-4 h-4" />
                  ${it.label}
                </button>
              `)}
            </div>
          </nav>
        </header>

        <main className="flex-1">
          ${!meta ? html`
            <div className="p-12 text-center text-slate-500 font-bold">กำลังโหลดข้อมูล...</div>
          ` : tab === "home" ? html`
            <${LandingPage}
              onNavigate=${navigate}
              visitStats=${visitStats}
              showToast=${showToast}
              onMatchedCompany=${(obj) => { setPrefill(obj); navigate("complaint"); }}
            />
          ` : tab === "directory" ? html`
            <${DirectoryPage}
              meta=${meta}
              showToast=${showToast}
              onSelectForComplaint=${(op) => { setPrefill(op); navigate("complaint"); }}
            />
          ` : tab === "complaint" ? html`
            <${ComplaintPage}
              meta=${meta}
              prefill=${prefill}
              showToast=${showToast}
              onOpenTracking=${(id) => { setTrackInitId(id); navigate("tracking"); }}
            />
          ` : tab === "tracking" ? html`
            <${TrackingPage} initialId=${trackInitId} showToast=${showToast} />
          ` : html`
            <${window.OfficerDashboard} meta=${meta} showToast=${showToast} onRefreshMeta=${loadMeta} />
          `}
        </main>

        <!-- SILVER ENTRANCE STYLE 4-COLUMN CIVIC FOOTER -->
        <footer id="civic-directory-footer" className="bg-navy-900 text-slate-300 pt-10 pb-7 px-4 sm:px-6 border-t border-slate-800">
          <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-slate-700/70 text-sm">
            <div className="space-y-2.5">
              <div className="font-extrabold text-white text-base">เมนูหลัก</div>
              <ul className="space-y-1.5 m-0 p-0 list-none text-xs sm:text-sm">
                <li><button onClick=${() => navigate("home")} className="hover:text-white transition">หน้าหลัก 1359</button></li>
                <li><button onClick=${() => navigate("directory")} className="hover:text-white transition">ตรวจสอบผู้ประกอบการ</button></li>
                <li><button onClick=${() => navigate("complaint")} className="hover:text-white transition">แจ้งเรื่องร้องเรียนสินเชื่อพิโกไฟแนนซ์</button></li>
                <li><button onClick=${() => navigate("tracking")} className="hover:text-white transition">ติดตามสถานะเคส</button></li>
                <li><button onClick=${() => navigate("officer")} className="hover:text-white transition">ระบบเจ้าหน้าที่ สศค.</button></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="font-extrabold text-white text-base">ข้อมูลโครงการ</div>
              <ul className="space-y-1.5 m-0 p-0 list-none text-xs sm:text-sm">
                <li><a href="https://www.1359.go.th" target="_blank" rel="noopener" className="hover:text-white transition">ศูนย์แจ้งการเงินนอกระบบ 1359</a></li>
                <li><a href="https://www.1359.go.th/pfi/" target="_blank" rel="noopener" className="hover:text-white transition">ข้อมูลสินเชื่อพิโกไฟแนนซ์ (สศค.)</a></li>
                <li><button onClick=${() => navigate("complaint")} className="hover:text-white transition">แนวทางการเตรียมเอกสารร้องเรียน</button></li>
                <li><a href="https://www.pdpc.or.th" target="_blank" rel="noopener" className="hover:text-white transition">นโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA)</a></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="font-extrabold text-white text-base">หน่วยงานที่เกี่ยวข้อง</div>
              <ul className="space-y-1.5 m-0 p-0 list-none text-xs sm:text-sm">
                <li><a href="https://www.fpo.go.th" target="_blank" rel="noopener" className="hover:text-white transition">สำนักงานเศรษฐกิจการคลัง (สศค.)</a></li>
                <li><a href="https://complaint.ocpb.go.th" target="_blank" rel="noopener" className="hover:text-white transition">สคบ. (สายด่วน 1166)</a></li>
                <li><a href="https://www.pdpc.or.th" target="_blank" rel="noopener" className="hover:text-white transition">สคส. / PDPC</a></li>
                <li><a href="https://www.thaipoliceonline.go.th" target="_blank" rel="noopener" className="hover:text-white transition">ตำรวจไซเบอร์ บช.สอท. (1441)</a></li>
                <li><a href="mailto:lawaid@ago.go.th?subject=Pico%20Finance" className="hover:text-white transition">สำนักงานอัยการสูงสุด (1157)</a></li>
                <li><a href="https://www.damrongdhama.moi.go.th" target="_blank" rel="noopener" className="hover:text-white transition">ศูนย์ดำรงธรรมจังหวัด (1567)</a></li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="font-extrabold text-white text-base">ติดต่อเรา</div>
              <div className="text-xs sm:text-sm space-y-1.5 leading-relaxed">
                <div className="font-semibold text-white">สำนักงานเศรษฐกิจการคลัง (สศค.)</div>
                <div>ถนนพระรามที่ 6 แขวงพญาไท เขตพญาไท กรุงเทพมหานคร 10400</div>
                <div>สายด่วน: <a href="tel:1359" className="text-amber-300 font-bold hover:underline">1359</a></div>
                <div>อีเมลสารบรรณ: <a href="mailto:saraban@fpo.go.th" className="text-blue-300 hover:underline">saraban@fpo.go.th</a></div>
              </div>
            </div>
          </div>

          <div className="max-w-6xl mx-auto pt-5 text-center text-xs text-slate-400 space-y-1">
            <div>© สำนักงานเศรษฐกิจการคลัง (สศค.) กระทรวงการคลัง · ศูนย์แจ้งการเงินนอกระบบ 1359</div>
            <div className="text-slate-300 font-semibold">ต้นแบบเพื่อการศึกษานโยบาย โครงการพัฒนานักบริหารการเปลี่ยนแปลงรุ่นใหม่ รุ่นที่ 18</div>
          </div>
        </footer>

        ${toast && html`
          <div className="fixed bottom-5 right-5 z-50 max-w-sm">
            <div className=${`rounded-xl px-4 py-3 shadow-xl text-sm font-bold flex items-center gap-2 text-white ${toast.type === "error" ? "bg-red-600" : "bg-navy-900"}`}>
              <${Icon} name=${toast.type === "error" ? "alert" : "checkCircle"} className="w-4 h-4 shrink-0" />
              <span>${toast.message}</span>
            </div>
          </div>
        `}
      </div>
    `;
  }

  ReactDOM.createRoot(document.getElementById("root")).render(html`<${App} />`);
})();
