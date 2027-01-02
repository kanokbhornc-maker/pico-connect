(() => {
  const { useState, useEffect, useRef, useMemo } = React;
  const html = htm.bind(React.createElement);

  // ==================== SHARED UI HELPERS ====================
  const Icon = ({ name, className = "w-5 h-5" }) => {
    const paths = {
      search: html`<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>`,
      shield: html`<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>`,
      shieldCheck: html`<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>`,
      alert: html`<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>`,
      check: html`<path d="M20 6 9 17l-5-5"/>`,
      checkCircle: html`<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>`,
      mapPin: html`<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>`,
      file: html`<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>`,
      upload: html`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>`,
      sparkles: html`<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>`,
      phone: html`<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>`,
      arrowRight: html`<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>`,
      arrowLeft: html`<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>`,
      x: html`<path d="M18 6 6 18"/><path d="m6 6 12 12"/>`,
      trash: html`<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>`,
      clock: html`<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>`,
      users: html`<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>`,
      building: html`<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>`,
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

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // ==================== TRACKING LOOKUP MODAL ====================
  function TrackingModal({ initialId = "", onClose }) {
    const [tid, setTid] = useState(initialId);
    const [loading, setLoading] = useState(false);
    const [err, setErr] = useState("");
    const [data, setData] = useState(null);

    const doLookup = async (idOverride) => {
      const target = (idOverride !== undefined ? idOverride : tid).trim();
      if (!target) return;
      setLoading(true);
      setErr("");
      try {
        const res = await fetch(`/api/tracking/${encodeURIComponent(target)}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "ไม่พบเลขรับเรื่อง");
        setData(json.complaint);
      } catch (e) {
        setData(null);
        setErr(e.message);
      } finally {
        setLoading(false);
      }
    };

    useEffect(() => {
      if (initialId) doLookup(initialId);
    }, [initialId]);

    const st = data ? (LEVEL_STYLE[data.final_level] || LEVEL_STYLE.GREEN) : null;

    return html`
      <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4" onClick=${onClose}>
        <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-5 sm:p-6 space-y-4" onClick=${e => e.stopPropagation()}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-xl font-extrabold text-navy-900 flex items-center gap-2">
                <${Icon} name="search" className="w-5 h-5 text-brand-600" />
                ติดตามสถานะเลขรับเรื่อง (Tracking ID)
              </h3>
              <p className="text-sm text-slate-600">ลองตัวอย่าง: TRK-2570-000101, TRK-2570-000102, TRK-2570-000104</p>
            </div>
            <button onClick=${onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500">
              <${Icon} name="x" className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit=${e => { e.preventDefault(); doLookup(); }} className="flex flex-col sm:flex-row gap-2">
            <input
              id="tracking-lookup-input"
              type="text"
              value=${tid}
              onInput=${e => setTid(e.target.value)}
              placeholder="กรอกเลขรับเรื่อง เช่น TRK-2570-000101"
              className="flex-1 min-h-[48px] rounded-xl border-2 border-slate-300 px-4 text-base focus:outline-none focus:border-brand-600"
            />
            <button
              type="submit"
              disabled=${loading}
              className="min-h-[48px] px-6 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold transition disabled:opacity-60"
            >
              ${loading ? "กำลังค้นหา..." : "ตรวจสอบสถานะ"}
            </button>
          </form>

          ${err && html`<div className="rounded-xl bg-red-50 border border-red-200 text-red-700 p-3 text-sm font-semibold">${err}</div>`}

          ${data && html`
            <div className="space-y-4 border-t border-slate-200 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-500">เลขรับเรื่อง</div>
                  <div className="text-xl font-extrabold text-brand-700">${data.tracking_id}</div>
                </div>
                <span className=${`px-3.5 py-1.5 rounded-full text-sm font-extrabold ${st.pill}`}>${st.label}</span>
              </div>

              ${data.escalation_flags && data.escalation_flags.length > 0 && html`
                <div className="rounded-xl bg-red-50 border border-red-300 p-3 text-sm text-red-800 space-y-1">
                  <div className="font-bold">⚠️ เรื่องนี้ได้รับการยกระดับความเร่งด่วนโดยระบบอัตโนมัติ</div>
                  ${data.escalation_flags.map(ef => html`<div key=${ef.rule}>• ${ef.badge}</div>`)}
                </div>
              `}

              <div className="grid sm:grid-cols-2 gap-3 text-sm bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                <div><span className="text-slate-500">บริษัท/ผู้ปล่อยกู้:</span> <b>${data.operator_name}</b></div>
                <div><span className="text-slate-500">จังหวัดที่ทำสัญญา:</span> <b>${data.borrow_province_name}</b> ${data.is_in_province ? "" : "(นอกเขต R01)"}</div>
                <div><span className="text-slate-500">เพดานดอกเบี้ยอ้างอิง:</span> <b>${CAP_LABELS[data.applicable_interest_cap] || data.applicable_interest_cap}</b></div>
                <div><span className="text-slate-500">สถานะหลักฐาน:</span> <b>${data.evidence_tag}</b></div>
                <div><span className="text-slate-500">ครบกำหนด พ.ร.บ.อำนวยฯ 15 วัน:</span> <b>${data.sla?.facil_15d_due_display}</b></div>
                <div><span className="text-slate-500">ลงนามยืนยันเมื่อ:</span> <b>${data.signoff_timestamp}</b></div>
              </div>

              <div>
                <div className="font-bold text-sm text-navy-900 mb-2">ความคืบหน้าและประวัติการดำเนินการ</div>
                <div className="space-y-2">
                  ${(data.audit_logs || []).map(log => html`
                    <div key=${log.id} className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
                      <div className="flex flex-wrap justify-between gap-1">
                        <span className="font-bold text-brand-700">${log.actor_name}</span>
                        <span className="text-xs text-slate-500">${log.created_at}</span>
                      </div>
                      <div className="text-slate-700 mt-1">${log.reason}</div>
                    </div>
                  `)}
                </div>
              </div>
            </div>
          `}
        </div>
      </div>
    `;
  }

  // ==================== CITIZEN PORTAL (4-STEP WIZARD) ====================
  function CitizenPortal({ meta, onOpenTracking, onGoOfficer, showToast }) {
    const [step, setStep] = useState(1);

    // Step 1 state
    const [searchOp, setSearchOp] = useState("");
    const [isLicensed, setIsLicensed] = useState(true);
    const [selectedOpId, setSelectedOpId] = useState(meta.operators[0]?.id || null);
    const [borrowProvinceId, setBorrowProvinceId] = useState("nakhon-si-thammarat");
    const [loanAmount, setLoanAmount] = useState("20000");
    const [lenderContact, setLenderContact] = useState("");
    const [lenderBank, setLenderBank] = useState("");

    // Step 2 state
    const [selectedCodes, setSelectedCodes] = useState([]);
    const [narrative, setNarrative] = useState("");

    // Step 3 state
    const [triageLoading, setTriageLoading] = useState(false);
    const [triageResult, setTriageResult] = useState(null);
    const [acceptAiCodes, setAcceptAiCodes] = useState(true);

    // Step 4 state
    const [uploadedFiles, setUploadedFiles] = useState([]);
    const [complainantName, setComplainantName] = useState("");
    const [complainantPhone, setComplainantPhone] = useState("");
    const [complainantId, setComplainantId] = useState("");
    const [complainantAddress, setComplainantAddress] = useState("");
    const [pdpaConsent, setPdpaConsent] = useState(false);
    const [signoffName, setSignoffName] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [receipt, setReceipt] = useState(null);

    // Thailand Map refs
    const mapSvgRef = useRef(null);
    const mapTooltipRef = useRef(null);

    const sortedProvinces = useMemo(() => {
      return [...(meta.provinces || [])].sort((a, b) => a.name.localeCompare(b.name, "th"));
    }, [meta.provinces]);

    const filteredOps = useMemo(() => {
      const q = searchOp.trim().toLowerCase();
      if (!q) return meta.operators || [];
      return (meta.operators || []).filter(op =>
        `${op.name} ${op.license_no} ${op.province_name} ${op.district}`.toLowerCase().includes(q)
      );
    }, [meta.operators, searchOp]);

    const selectedOp = useMemo(() => {
      if (!isLicensed) return null;
      return (meta.operators || []).find(o => o.id === Number(selectedOpId)) || null;
    }, [meta.operators, selectedOpId, isLicensed]);

    const borrowProv = useMemo(() => {
      return (meta.provinces || []).find(p => p.id === borrowProvinceId) || null;
    }, [meta.provinces, borrowProvinceId]);

    const isInProvince = useMemo(() => {
      if (!isLicensed) return false;
      if (!selectedOp || !borrowProvinceId) return true;
      return selectedOp.province_id === borrowProvinceId;
    }, [isLicensed, selectedOp, borrowProvinceId]);

    const previewInterestCap = useMemo(() => {
      if (!isLicensed || !isInProvince) return "15%_CCC";
      if (selectedOp?.license_type === "pico_plus" && Number(loanAmount || 0) > 50000) return "28%_PICO_PLUS";
      return "36%_PICO";
    }, [isLicensed, isInProvince, selectedOp, loanAmount]);

    // Render accurate Thailand SVG Map whenever province changes on Step 1
    useEffect(() => {
      if (step !== 1 || !mapSvgRef.current || !mapTooltipRef.current || typeof window.renderRealisticThailandMap !== "function") return;
      const mapProvs = (meta.provinces || []).map(p => ({
        ...p,
        pilot: selectedOp && p.id === selectedOp.province_id,
        operator_count: (meta.operators || []).filter(o => o.province_id === p.id).length,
      }));
      window.renderRealisticThailandMap(
        mapSvgRef.current,
        mapTooltipRef.current,
        mapProvs,
        borrowProvinceId,
        (pid) => {
          setBorrowProvinceId(pid);
          const found = (meta.provinces || []).find(x => x.id === pid);
          if (found) showToast(`ปักหมุดจังหวัดที่กู้เงิน: ${found.name}`);
        }
      );
    }, [step, borrowProvinceId, selectedOp, meta.provinces, meta.operators]);

    // Auto-manage U01 / R01 auto-tags in Step 2
    const effectiveUserCodes = useMemo(() => {
      const s = new Set(selectedCodes);
      if (!isLicensed) {
        s.add("U01");
      } else {
        s.delete("U01");
        if (!isInProvince) s.add("R01");
      }
      return Array.from(s);
    }, [selectedCodes, isLicensed, isInProvince]);

    const activeCodesForStep4 = useMemo(() => {
      const s = new Set(effectiveUserCodes);
      if (acceptAiCodes && triageResult?.ai_detected_additional_codes) {
        triageResult.ai_detected_additional_codes.forEach(c => s.add(c));
      }
      if (!isLicensed) s.add("U01");
      if (isLicensed && !isInProvince) s.add("R01");
      return Array.from(s).length ? Array.from(s) : ["G01"];
    }, [effectiveUserCodes, acceptAiCodes, triageResult, isLicensed, isInProvince]);

    const evidenceRule = useMemo(() => {
      if (activeCodesForStep4.includes("U01")) return "SOFT";
      for (const code of activeCodesForStep4) {
        const info = meta.behavior_codes?.[code];
        if (info && info.evidence_rule === "MIN_1_FILE") return "MIN_1_FILE";
      }
      return "SOFT";
    }, [activeCodesForStep4, meta.behavior_codes]);

    const evidenceChecklist = useMemo(() => {
      const seen = new Set();
      const out = [];
      for (const code of activeCodesForStep4) {
        const info = meta.behavior_codes?.[code];
        if (!info) continue;
        for (const item of (info.evidence_checklist || [])) {
          if (!seen.has(item)) {
            seen.add(item);
            out.push({ code, item, rule: info.evidence_rule });
          }
        }
      }
      return out;
    }, [activeCodesForStep4, meta.behavior_codes]);

    const toggleCode = (code) => {
      if (code === "U01" && !isLicensed) return;
      if (code === "R01" && isLicensed && !isInProvince) return;
      setSelectedCodes(prev => prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]);
    };

    const handleMarkUnlicensed = () => {
      setIsLicensed(false);
      setSelectedOpId(null);
      if (!selectedCodes.includes("U01")) setSelectedCodes(["U01"]);
      showToast("เปลี่ยนเข้าเส้นทาง ⚫ U01 (พิโกเถื่อน / ไม่มีใบอนุญาต) เพดานดอกเบี้ย 15%/ปี ตาม ป.พ.พ.");
    };

    const handleSelectLicensedOp = (op) => {
      setIsLicensed(true);
      setSelectedOpId(op.id);
      setSelectedCodes(prev => prev.filter(c => c !== "U01"));
      showToast(`เลือกบริษัท: ${op.name} (ได้รับอนุญาตเฉพาะจังหวัด${op.province_name})`);
    };

    const runTriageAnalysis = async () => {
      setTriageLoading(true);
      try {
        const res = await fetch("/api/triage/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            is_licensed: isLicensed,
            is_in_province: isInProvince,
            license_type: selectedOp?.license_type || "pico",
            loan_amount: Number(loanAmount || 0),
            user_selected_codes: effectiveUserCodes,
            narrative,
            has_evidence: uploadedFiles.length > 0,
          }),
        });
        const json = await res.json();
        setTriageResult(json);
      } catch (e) {
        showToast("ไม่สามารถเรียก AI Safety Net ได้: " + e.message, "error");
      } finally {
        setTriageLoading(false);
      }
    };

    const goToStep = async (targetStep) => {
      if (targetStep === 2) {
        if (isLicensed && !selectedOp) {
          showToast("กรุณาเลือกชื่อบริษัทในทะเบียน หรือกดปุ่ม “ไม่พบชื่อบริษัท / กู้นอกระบบ”", "error");
          return;
        }
        if (!borrowProvinceId) {
          showToast("กรุณาปักหมุดหรือเลือกจังหวัดที่ท่านทำสัญญาเงินกู้", "error");
          return;
        }
      }
      if (targetStep === 3) {
        if (effectiveUserCodes.length === 0 && !narrative.trim()) {
          showToast("กรุณาติ๊กเลือกพฤติการณ์อย่างน้อย 1 ข้อ หรือเล่าเหตุการณ์เพิ่มเติม", "error");
          return;
        }
        setStep(3);
        await runTriageAnalysis();
        return;
      }
      if (targetStep === 4 && !triageResult) {
        await runTriageAnalysis();
      }
      setStep(targetStep);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const applyPreset = (preset) => {
      if (preset === "threat_g01") {
        setIsLicensed(true);
        setSelectedOpId(meta.operators[0]?.id);
        setBorrowProvinceId(meta.operators[0]?.province_id || "nakhon-si-thammarat");
        setSelectedCodes(["G01"]);
        setNarrative("พนักงานตอบแชทช้าและพูดจาไม่ดี แต่เมื่อวานโทรไปข่มขู่ประจานญาติและเพื่อนร่วมงานที่ออฟฟิศกว่า 50 สาย");
        showToast("ใส่ตัวอย่าง: ติ๊ก G01 แต่เล่าเหตุการณ์ข่มขู่ประจานญาติแล้ว");
      } else if (preset === "hidden_50_y01") {
        setIsLicensed(true);
        setSelectedOpId(meta.operators[2]?.id || meta.operators[0]?.id);
        setBorrowProvinceId(meta.operators[2]?.province_id || "bangkok");
        setSelectedCodes(["Y01"]);
        setNarrative("บริษัทยังไม่ส่งมอบคู่ฉบับสัญญา และจงใจปกปิดสัญญาเพื่อโกงดอกเบี้ย คิดดอก 50% หักล่วงหน้าโอนเงินมาไม่ครบ");
        showToast("ใส่ตัวอย่าง: ติ๊ก Y01 แต่เล่าเหตุการณ์หักดอก 50% ล่วงหน้าแล้ว");
      } else if (preset === "unlicensed_u01") {
        setIsLicensed(false);
        setSelectedOpId(null);
        setLenderContact("แอปเงินด่วนทันใจ 24 ชม. (โฆษณาบน TikTok)");
        setLenderBank("ธ.กสิกรไทย xxx-x-98765-x");
        setSelectedCodes(["U01"]);
        setNarrative("กู้ผ่านแอปเถื่อนออนไลน์ ไม่มีใบอนุญาต โทรข่มขู่และจะประจานญาติหากไม่จ่ายเงินคืนวันนี้");
        showToast("ใส่ตัวอย่าง: พิโกเถื่อนแอปออนไลน์ (U01 — Soft Requirement)");
      } else if (preset === "esc01_y01") {
        setIsLicensed(true);
        setSelectedOpId(meta.operators[0]?.id);
        setBorrowProvinceId(meta.operators[0]?.province_id || "nakhon-si-thammarat");
        setSelectedCodes(["Y01"]);
        setNarrative("ทำสัญญากู้เงินที่สาขานครศรีธรรมราชแล้ว แต่บริษัทยังไม่ส่งมอบคู่ฉบับสัญญาให้ลูกหนี้เลย");
        showToast("ใส่ตัวอย่าง Y01 ของ บจก. นครศรี พิโก (ส่งครบเป็นรายที่ 3 จะกระตุ้น ESC-01 อัตโนมัติ!)");
      }
    };

    const handleFileSelect = async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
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

    const handleSubmitComplaint = async (e) => {
      e.preventDefault();
      if (evidenceRule === "MIN_1_FILE" && uploadedFiles.length === 0) {
        showToast("กรุณาแนบหลักฐานอย่างน้อย 1 ไฟล์ตามเกณฑ์ Minimum 1 File", "error");
        return;
      }
      if (!complainantName.trim()) {
        showToast("กรุณาระบุชื่อ-นามสกุลผู้ร้องเรียน", "error");
        return;
      }
      if (!pdpaConsent) {
        showToast("กรุณากดติ๊กยินยอมเงื่อนไข PDPA ก่อนส่งคำร้อง", "error");
        return;
      }
      if (!signoffName.trim()) {
        showToast("กรุณาลงชื่อยืนยันสำนวนคำร้อง (Sign-off)", "error");
        return;
      }

      setSubmitting(true);
      try {
        const res = await fetch("/api/complaints", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            is_licensed: isLicensed,
            operator_id: isLicensed ? selectedOpId : null,
            borrow_province_id: borrowProvinceId,
            borrow_province_name: borrowProv?.name || "",
            loan_amount: Number(loanAmount || 0),
            lender_contact: lenderContact,
            lender_bank_account: lenderBank,
            user_selected_codes: effectiveUserCodes,
            accept_ai_codes: acceptAiCodes,
            narrative,
            files: uploadedFiles,
            complainant_name: complainantName.trim(),
            complainant_phone: complainantPhone.trim(),
            complainant_id: complainantId.trim(),
            complainant_address: complainantAddress.trim(),
            pdpa_consent: pdpaConsent,
            signoff_name: signoffName.trim(),
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "ไม่สามารถส่งคำร้องได้");
        setReceipt(json);
        showToast(`ยื่นคำร้องสำเร็จ! เลขรับเรื่อง ${json.tracking_id}`);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } catch (err) {
        showToast(err.message, "error");
      } finally {
        setSubmitting(false);
      }
    };

    const resetWizard = () => {
      setReceipt(null);
      setStep(1);
      setSelectedCodes([]);
      setNarrative("");
      setTriageResult(null);
      setUploadedFiles([]);
      setComplainantName("");
      setComplainantPhone("");
      setComplainantId("");
      setComplainantAddress("");
      setPdpaConsent(false);
      setSignoffName("");
    };

    // Group codes cleanly for Step 2
    const redCodes = Object.values(meta.behavior_codes || {}).filter(c => c.level === "RED");
    const yellowCodes = Object.values(meta.behavior_codes || {}).filter(c => c.level === "YELLOW" && c.citizen_visible);
    const greenCodes = Object.values(meta.behavior_codes || {}).filter(c => c.level === "GREEN");

    const stepItems = [
      { n: 1, title: "ตรวจสอบบริษัท & แผนที่", desc: "ทะเบียน สศค. / นอกเขต R01 / U01" },
      { n: 2, title: "ระบุพฤติการณ์", desc: "ติ๊กเลือก R/Y/G + เล่าเหตุการณ์" },
      { n: 3, title: "AI Safety Net", desc: "ตรวจทาน 5 ปัจจัย & ยกระดับสี" },
      { n: 4, title: "หลักฐาน & ลงนาม", desc: "อัปโหลด + PDPA + Sign-off" },
    ];

    // ==================== RECEIPT SCREEN ====================
    if (receipt) {
      const c = receipt.complaint;
      const st = LEVEL_STYLE[c.final_level] || LEVEL_STYLE.GREEN;
      return html`
        <div className="max-w-3xl mx-auto px-4 py-8">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-6 sm:p-8 space-y-5 text-center">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
              <${Icon} name="checkCircle" className="w-9 h-9" />
            </div>
            <div>
              <div className="text-sm font-bold text-emerald-700">บันทึกสำนวนคำร้องเข้าระบบสำเร็จ</div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 mt-1">เลขรับเรื่อง: <span id="receipt-tracking-id" className="text-brand-600">${receipt.tracking_id}</span></h2>
              <p className="text-slate-600 text-sm mt-1">ลงนามยืนยันโดย ${c.signoff_name} เมื่อ ${c.signoff_timestamp}</p>
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              <span className=${`px-4 py-1.5 rounded-full text-sm font-extrabold ${st.pill}`}>${st.label}</span>
              <span className="px-4 py-1.5 rounded-full text-sm font-bold bg-brand-50 text-brand-700 border border-brand-200">
                เพดานดอกเบี้ย: ${CAP_LABELS[c.applicable_interest_cap] || c.applicable_interest_cap}
              </span>
              <span className="px-4 py-1.5 rounded-full text-sm font-bold bg-slate-100 text-slate-700 border border-slate-300">
                หลักฐาน: ${c.evidence_tag}
              </span>
            </div>

            ${receipt.triggered_escalations && receipt.triggered_escalations.length > 0 && html`
              <div className="text-left rounded-2xl bg-red-50 border-2 border-red-300 p-4 space-y-1.5">
                <div className="font-extrabold text-red-800 flex items-center gap-2">
                  <${Icon} name="alert" className="w-5 h-5" />
                  ระบบ Auto-Escalation ชั้นที่ 2 ทำงานอัตโนมัติ!
                </div>
                ${receipt.triggered_escalations.map(esc => html`
                  <div key=${esc.rule} className="text-sm text-red-700">
                    • <b>${esc.rule}:</b> ${esc.badge} — ${esc.reason}
                  </div>
                `)}
              </div>
            `}

            <div className="text-left bg-slate-50 rounded-2xl border border-slate-200 p-4 text-sm space-y-1.5">
              <div><b>บริษัท / ผู้ปล่อยกู้:</b> ${c.operator_name} (${c.license_no})</div>
              <div><b>รหัสที่ดำเนินการ:</b> ${(c.active_codes || []).join(", ")}</div>
              <div><b>หน่วยงานปลายทางที่ระบบแนะนำ:</b> ${(c.recommended_agencies || []).join(", ")}</div>
              <div><b>กำหนดครบ พ.ร.บ.อำนวยฯ 15 วัน:</b> ${c.sla?.facil_15d_due_display}</div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button onClick=${() => onOpenTracking(receipt.tracking_id)} className="min-h-[48px] px-5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold flex items-center gap-2">
                <${Icon} name="search" className="w-4 h-4" />
                ติดตามสถานะเคสนี้
              </button>
              <button onClick=${onGoOfficer} className="min-h-[48px] px-5 rounded-xl bg-navy-900 hover:bg-slate-800 text-white font-bold flex items-center gap-2">
                <${Icon} name="shield" className="w-4 h-4" />
                เปิดดูในหน้าเจ้าหน้าที่ สศค.
              </button>
              <button onClick=${resetWizard} className="min-h-[48px] px-5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold">
                ยื่นเรื่องร้องเรียนใหม่
              </button>
            </div>
          </div>
        </div>
      `;
    }

    // ==================== 4-STEP SPLIT WIZARD ====================
    return html`
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-7">
        <div className="wizard-card bg-white grid lg:grid-cols-12">
          <!-- LEFT RAIL -->
          <aside className="lg:col-span-4 xl:col-span-3 wizard-left text-white p-5 sm:p-6 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <img src="/mof-seal.svg" alt="ตรากระทรวงการคลัง" className="w-12 h-12 bg-white rounded-full p-1 shrink-0" />
                <div>
                  <div className="text-xs text-blue-200 font-semibold">สำนักงานเศรษฐกิจการคลัง (สศค.)</div>
                  <div className="font-extrabold text-base leading-tight">ระบบรับเรื่องร้องเรียนพิโกไฟแนนซ์</div>
                </div>
              </div>

              <div className="space-y-2">
                ${stepItems.map(it => {
                  const active = step === it.n;
                  const done = step > it.n;
                  return html`
                    <button
                      key=${it.n}
                      type="button"
                      onClick=${() => (it.n <= step ? setStep(it.n) : goToStep(it.n))}
                      className=${`w-full text-left flex items-center gap-3 p-3 rounded-xl transition ${active ? "bg-white text-navy-900 shadow-md" : done ? "bg-white/15 text-white hover:bg-white/20" : "text-blue-100/80 hover:bg-white/10"}`}
                    >
                      <span className=${`w-8 h-8 rounded-full flex items-center justify-center text-sm font-extrabold shrink-0 ${active ? "bg-brand-600 text-white" : done ? "bg-emerald-400 text-navy-900" : "bg-white/20 text-white"}`}>
                        ${done ? html`<${Icon} name="check" className="w-4 h-4" />` : it.n}
                      </span>
                      <div className="min-w-0">
                        <div className="font-bold text-sm truncate">${it.title}</div>
                        <div className=${`text-xs truncate ${active ? "text-slate-600" : "text-blue-200"}`}>${it.desc}</div>
                      </div>
                    </button>
                  `;
                })}
              </div>

              <!-- Live Triage Summary Pill in Sidebar -->
              <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5 text-xs space-y-2">
                <div className="font-bold text-blue-100">สรุปเบื้องต้น (อัปเดตอัตโนมัติ)</div>
                <div className="flex justify-between gap-2">
                  <span className="text-blue-200">สถานะใบอนุญาต:</span>
                  <span className="font-bold">${isLicensed ? "อยู่ในทะเบียน สศค." : "⚫ U01 นอกระบบ"}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-blue-200">เพดานดอกเบี้ย:</span>
                  <span className="font-bold text-amber-300">${previewInterestCap === "15%_CCC" ? "15%/ปี (ป.พ.พ.)" : previewInterestCap === "28%_PICO_PLUS" ? "28%/ปี (พิโกพลัส)" : "36%/ปี (พิโก)"}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-blue-200">รหัสที่เลือก:</span>
                  <span className="font-bold">${effectiveUserCodes.length ? effectiveUserCodes.join(", ") : "-"}</span>
                </div>
              </div>
            </div>

            <div className="text-xs text-blue-200/90 border-t border-white/15 pt-3 flex items-center gap-2">
              <${Icon} name="phone" className="w-4 h-4 shrink-0" />
              <span>เหตุฉุกเฉิน/ข่มขู่ โทรสายด่วน <b>1359</b> หรือ <b>1441</b></span>
            </div>
          </aside>

          <!-- RIGHT CONTENT -->
          <div className="lg:col-span-8 xl:col-span-9 p-5 sm:p-8 space-y-6">
            <!-- ==================== STEP 1 ==================== -->
            ${step === 1 && html`
              <div className="space-y-5">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-bold border border-brand-200">ขั้นตอนที่ 1 / 4 · License & Map Pinning</span>
                  <h2 className="text-2xl font-extrabold text-navy-900 mt-2">ค้นหาชื่อบริษัทพิโกไฟแนนซ์ & ปักหมุดจังหวัดที่กู้</h2>
                  <p className="text-slate-600 text-sm">ระบบจะตรวจสอบทะเบียน สศค. และเช็กว่าบริษัทปล่อยกู้ข้ามเขตจังหวัดที่ได้รับอนุญาตหรือไม่</p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <input
                      id="step1-op-search"
                      type="text"
                      value=${searchOp}
                      onInput=${e => setSearchOp(e.target.value)}
                      placeholder="ค้นหาชื่อบริษัท เช่น นครศรี, โคราช, กรุงเทพ, เชียงใหม่, สงขลา..."
                      className="w-full min-h-[50px] rounded-xl border-2 border-slate-300 pl-4 pr-10 text-base focus:outline-none focus:border-brand-600"
                    />
                  </div>
                  <button
                    id="btn-unlicensed-u01"
                    type="button"
                    onClick=${handleMarkUnlicensed}
                    className=${`min-h-[50px] px-5 rounded-xl font-bold text-sm border-2 flex items-center justify-center gap-2 transition shrink-0 ${!isLicensed ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-900 border-slate-900 hover:bg-slate-900 hover:text-white"}`}
                  >
                    <${Icon} name="alert" className="w-4 h-4" />
                    ไม่พบชื่อบริษัท / กู้นอกระบบ (U01)
                  </button>
                </div>

                ${!isLicensed ? html`
                  <div id="u01-alert-banner" className="rounded-2xl bg-slate-900 text-white p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-amber-300">เส้นทางพิเศษแยกทันที · Black Route</div>
                        <h3 className="text-lg font-extrabold">⚫ รหัส U01: พิโกเถื่อน / ไม่มีใบอนุญาตในทะเบียน สศค.</h3>
                        <p className="text-sm text-slate-300 mt-1">เพดานดอกเบี้ยอ้างอิงปรับเป็น <b>15%/ปี ตาม ป.พ.พ.</b> และเตรียมส่งต่อ ตำรวจ/บช.สอท., ก.ดีอี, ศูนย์ดำรงธรรม (ส่งได้ทันทีแม้หลักฐานไม่ครบ — Soft Requirement)</p>
                      </div>
                      <button type="button" onClick=${() => { setIsLicensed(true); setSelectedOpId(meta.operators[0]?.id); setSelectedCodes(prev => prev.filter(c => c !== "U01")); }} className="text-xs underline text-blue-300 shrink-0">
                        กลับไปเลือกบริษัทในทะเบียน
                      </button>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-slate-300 mb-1">ชื่อแอป / เพจ / เจ้าหนี้ (ถ้าทราบ)</label>
                        <input id="u01-lender-contact" type="text" value=${lenderContact} onInput=${e => setLenderContact(e.target.value)} placeholder="เช่น แอปเงินด่วนทันใจ / เพจ FB..." className="w-full min-h-[46px] rounded-xl px-3.5 text-slate-900 text-sm" />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-300 mb-1">เลขบัญชีผู้รับโอน / เบอร์ติดต่อ (ถ้ามี)</label>
                        <input type="text" value=${lenderBank} onInput=${e => setLenderBank(e.target.value)} placeholder="เช่น กสิกรไทย xxx-x-xxxxx-x" className="w-full min-h-[46px] rounded-xl px-3.5 text-slate-900 text-sm" />
                      </div>
                    </div>
                  </div>
                ` : html`
                  <div className="space-y-2.5">
                    <div className="text-sm font-bold text-slate-700">เลือกบริษัทพิโกไฟแนนซ์จากทะเบียน สศค. (ข้อมูลจำลอง ${meta.operators.length} แห่ง)</div>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      ${filteredOps.map(op => {
                        const active = Number(selectedOpId) === op.id;
                        return html`
                          <button
                            key=${op.id}
                            type="button"
                            onClick=${() => handleSelectLicensedOp(op)}
                            className=${`text-left p-3.5 rounded-xl border-2 transition ${active ? "border-brand-600 bg-brand-50 shadow-xs" : "border-slate-200 bg-white hover:border-brand-300"}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="font-bold text-navy-900 text-sm">${op.name}</div>
                              <span className=${`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${op.license_type === "pico_plus" ? "bg-indigo-100 text-indigo-800" : "bg-sky-100 text-sky-800"}`}>
                                ${op.license_type === "pico_plus" ? "พิโกพลัส" : "พิโกไฟแนนซ์"}
                              </span>
                            </div>
                            <div className="text-xs text-slate-600 mt-1">
                              ใบอนุญาต: <b>${op.license_no}</b> · เขตจังหวัด: <b className="text-brand-700">${op.province_name}</b>
                            </div>
                          </button>
                        `;
                      })}
                    </div>
                  </div>
                `}

                <!-- Map Pinning + Borrow Province -->
                <div className="grid md:grid-cols-12 gap-5 items-start bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200">
                  <div className="md:col-span-7 space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-navy-900 mb-1.5 flex items-center gap-1.5">
                        <${Icon} name="mapPin" className="w-4 h-4 text-red-600" />
                        จังหวัดที่ท่านอยู่อาศัย / ทำสัญญาเงินกู้ (คลิกแผนที่หรือเลือกจากรายการ)
                      </label>
                      <select
                        id="step1-province-select"
                        value=${borrowProvinceId}
                        onChange=${e => setBorrowProvinceId(e.target.value)}
                        className="w-full min-h-[48px] rounded-xl border-2 border-slate-300 bg-white px-3.5 text-base font-semibold focus:outline-none focus:border-brand-600"
                      >
                        ${sortedProvinces.map(p => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-navy-900 mb-1.5">วงเงินกู้โดยประมาณ (บาท)</label>
                      <input
                        type="number"
                        min="0"
                        step="1000"
                        value=${loanAmount}
                        onInput=${e => setLoanAmount(e.target.value)}
                        className="w-full min-h-[46px] rounded-xl border-2 border-slate-300 bg-white px-3.5 text-base focus:outline-none focus:border-brand-600"
                      />
                    </div>

                    <!-- Territory Verification Alert -->
                    ${isLicensed && selectedOp && (isInProvince ? html`
                      <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-3.5 text-sm text-emerald-900">
                        <div className="font-bold flex items-center gap-1.5">
                          <${Icon} name="checkCircle" className="w-4 h-4 text-emerald-700" />
                          อยู่ในเขตจังหวัดที่ได้รับอนุญาต (${selectedOp.province_name})
                        </div>
                        <div className="text-xs mt-1">เพดานดอกเบี้ยอ้างอิง: <b>${CAP_LABELS[previewInterestCap]}</b></div>
                      </div>
                    ` : html`
                      <div id="r01-out-province-alert" className="rounded-xl bg-red-50 border-2 border-red-400 p-4 text-sm text-red-900 space-y-1">
                        <div className="font-extrabold flex items-center gap-1.5 text-red-700">
                          <${Icon} name="alert" className="w-5 h-5" />
                          แจ้งเตือน R01: ปล่อยกู้นอกเขตจังหวัดที่ได้รับอนุญาต!
                        </div>
                        <div>บริษัทได้รับอนุญาตเฉพาะจังหวัด<b>${selectedOp.province_name}</b> แต่ท่านทำสัญญาในจังหวัด<b>${borrowProv?.name}</b></div>
                        <div className="text-xs font-bold bg-white/80 rounded-lg p-2 border border-red-200 mt-1">
                          ระบบติดแท็ก <b>R01</b> อัตโนมัติ และลดเพดานดอกเบี้ยอ้างอิงกลับเป็น <b>15%/ปี ตาม ป.พ.พ. (ความเห็นอัยการ L008)</b>
                        </div>
                      </div>
                    `)}
                  </div>

                  <div className="md:col-span-5 relative bg-white rounded-xl border border-slate-200 p-2.5">
                    <div ref=${mapTooltipRef} className="map-tooltip"></div>
                    <svg ref=${mapSvgRef} viewBox="0 0 320 540" className="map-svg"></svg>
                    <div className="text-[11px] text-center text-slate-500 mt-1">
                      <span className="inline-block w-2.5 h-2.5 rounded-full bg-sky-500 mr-1 align-middle"></span>เขตใบอนุญาต
                      <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-600 ml-3 mr-1 align-middle"></span>จังหวัดที่กู้
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button id="step1-next-btn" type="button" onClick=${() => goToStep(2)} className="min-h-[50px] px-7 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold flex items-center gap-2 shadow-sm">
                    ถัดไป: เลือกพฤติการณ์
                    <${Icon} name="arrowRight" className="w-5 h-5" />
                  </button>
                </div>
              </div>
            `}

            <!-- ==================== STEP 2 ==================== -->
            ${step === 2 && html`
              <div className="space-y-5">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-bold border border-brand-200">ขั้นตอนที่ 2 / 4 · Behavior Checkboxes + Free Text</span>
                  <h2 className="text-2xl font-extrabold text-navy-900 mt-2">ติ๊กเลือกพฤติการณ์ที่พบ (เลือกได้หลายข้อ)</h2>
                  <p className="text-slate-600 text-sm">แบ่งกลุ่มตามระดับความเสี่ยงตั้งต้น (R01–R10, Y01–Y05, G01–G02) และเล่าเหตุการณ์เพิ่มเติมเพื่อให้ AI Safety Net ช่วยตรวจทาน</p>
                </div>

                <!-- Quick Test Presets -->
                <div className="rounded-xl bg-brand-50 border border-brand-200 p-3 space-y-2">
                  <div className="text-xs font-bold text-brand-800">ปุ่มตัวอย่างทดสอบเร็ว (Demo Presets):</div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick=${() => applyPreset("threat_g01")} className="px-3 py-1.5 rounded-lg bg-white border border-brand-300 text-xs font-bold text-brand-800 hover:bg-brand-100">
                      ติ๊ก G01 + พิมพ์ข่มขู่ประจานญาติ
                    </button>
                    <button type="button" onClick=${() => applyPreset("hidden_50_y01")} className="px-3 py-1.5 rounded-lg bg-white border border-brand-300 text-xs font-bold text-brand-800 hover:bg-brand-100">
                      ติ๊ก Y01 + พิมพ์หักดอก 50% ล่วงหน้า
                    </button>
                    <button type="button" onClick=${() => applyPreset("unlicensed_u01")} className="px-3 py-1.5 rounded-lg bg-white border border-slate-400 text-xs font-bold text-slate-900 hover:bg-slate-100">
                      พิโกเถื่อน U01 (Soft Req)
                    </button>
                    <button type="button" onClick=${() => applyPreset("esc01_y01")} className="px-3 py-1.5 rounded-lg bg-white border border-amber-400 text-xs font-bold text-amber-800 hover:bg-amber-50">
                      Y01 นครศรี (รายที่ 3 → ESC-01!)
                    </button>
                  </div>
                </div>

                ${!isLicensed && html`
                  <div className="rounded-xl bg-slate-900 text-white p-3.5 text-sm flex items-center justify-between gap-2">
                    <div><b>⚫ U01</b> — ปล่อยกู้โดยไม่มีใบอนุญาตพิโกไฟแนนซ์ (ล็อกอัตโนมัติจากขั้นตอนที่ 1)</div>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/20 shrink-0">Soft Requirement</span>
                  </div>
                `}

                <!-- RED Group -->
                <div className="space-y-2">
                  <h3 className="text-sm font-extrabold text-red-700 flex items-center gap-1.5">🔴 เกณฑ์สีแดง — ความเสี่ยงสูง (R01–R10)</h3>
                  <div className="grid sm:grid-cols-2 gap-2">
                    ${redCodes.map(item => {
                      const checked = effectiveUserCodes.includes(item.code);
                      const locked = item.code === "R01" && isLicensed && !isInProvince;
                      return html`
                        <label key=${item.code} className=${`flex items-start gap-2.5 p-3 rounded-xl border-2 cursor-pointer transition ${checked ? "border-red-500 bg-red-50" : "border-slate-200 bg-white hover:border-red-200"}`}>
                          <input type="checkbox" checked=${checked} disabled=${locked} onChange=${() => toggleCode(item.code)} className="mt-1 w-4 h-4 accent-red-600 shrink-0" />
                          <div className="text-xs sm:text-sm min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-extrabold text-red-700">${item.code}</span>
                              ${locked && html`<span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold">ติดอัตโนมัติ</span>`}
                              <span className=${`px-1.5 py-0.5 rounded text-[10px] font-bold ${item.evidence_rule === "SOFT" ? "bg-sky-100 text-sky-800" : "bg-amber-100 text-amber-800"}`}>
                                ${item.evidence_rule === "SOFT" ? "ส่งได้ทันที (Soft)" : "ต้องแนบ 1 ไฟล์"}
                              </span>
                            </div>
                            <div className="text-slate-800 mt-0.5 leading-snug">${item.title}</div>
                          </div>
                        </label>
                      `;
                    })}
                  </div>
                </div>

                <!-- YELLOW Group (Y01-Y05 Citizen only) -->
                <div className="space-y-2">
                  <h3 className="text-sm font-extrabold text-amber-700">🟡 เกณฑ์สีเหลือง — ความเสี่ยงปานกลาง (Y01–Y05 เฉพาะฝั่งประชาชน)</h3>
                  <div className="grid sm:grid-cols-2 gap-2">
                    ${yellowCodes.map(item => {
                      const checked = effectiveUserCodes.includes(item.code);
                      return html`
                        <label key=${item.code} className=${`flex items-start gap-2.5 p-3 rounded-xl border-2 cursor-pointer transition ${checked ? "border-amber-500 bg-amber-50" : "border-slate-200 bg-white hover:border-amber-200"}`}>
                          <input type="checkbox" checked=${checked} onChange=${() => toggleCode(item.code)} className="mt-1 w-4 h-4 accent-amber-600 shrink-0" />
                          <div className="text-xs sm:text-sm min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-extrabold text-amber-800">${item.code}</span>
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">ต้องแนบ 1 ไฟล์</span>
                            </div>
                            <div className="text-slate-800 mt-0.5 leading-snug">${item.title}</div>
                          </div>
                        </label>
                      `;
                    })}
                  </div>
                </div>

                <!-- GREEN Group -->
                <div className="space-y-2">
                  <h3 className="text-sm font-extrabold text-emerald-700">🟢 เกณฑ์สีเขียว — ความเสี่ยงต่ำ (G01–G02)</h3>
                  <div className="grid sm:grid-cols-2 gap-2">
                    ${greenCodes.map(item => {
                      const checked = effectiveUserCodes.includes(item.code);
                      return html`
                        <label key=${item.code} className=${`flex items-start gap-2.5 p-3 rounded-xl border-2 cursor-pointer transition ${checked ? "border-emerald-500 bg-emerald-50" : "border-slate-200 bg-white hover:border-emerald-200"}`}>
                          <input type="checkbox" checked=${checked} onChange=${() => toggleCode(item.code)} className="mt-1 w-4 h-4 accent-emerald-600 shrink-0" />
                          <div className="text-xs sm:text-sm min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-extrabold text-emerald-800">${item.code}</span>
                              <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 text-[10px] font-bold">ส่งได้ทันที (Soft)</span>
                            </div>
                            <div className="text-slate-800 mt-0.5 leading-snug">${item.title}</div>
                          </div>
                        </label>
                      `;
                    })}
                  </div>
                </div>

                <!-- Free Text Narrative -->
                <div className="space-y-1.5">
                  <label className="block text-sm font-extrabold text-navy-900">เล่าเหตุการณ์เพิ่มเติม (Free Text เพื่อให้ AI Safety Net ช่วยตรวจทาน)</label>
                  <textarea
                    id="step2-narrative"
                    rows="4"
                    value=${narrative}
                    onInput=${e => setNarrative(e.target.value)}
                    placeholder="เช่น วันเวลาที่เกิดเหตุ, จำนวนสายที่โทรทวง, ข้อความข่มขู่, ดอกเบี้ยที่ถูกหักล่วงหน้า, การบังคับซื้อบริการเสริม..."
                    className="w-full rounded-xl border-2 border-slate-300 p-3.5 text-base focus:outline-none focus:border-brand-600"
                  ></textarea>
                </div>

                <div className="flex justify-between gap-3">
                  <button type="button" onClick=${() => setStep(1)} className="min-h-[50px] px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center gap-2">
                    <${Icon} name="arrowLeft" className="w-4 h-4" />
                    ย้อนกลับ
                  </button>
                  <button id="step2-next-btn" type="button" onClick=${() => goToStep(3)} className="min-h-[50px] px-7 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold flex items-center gap-2 shadow-sm">
                    <${Icon} name="sparkles" className="w-5 h-5" />
                    ให้ AI Safety Net ตรวจทาน
                  </button>
                </div>
              </div>
            `}

            <!-- ==================== STEP 3: HYBRID AI SAFETY NET ==================== -->
            ${step === 3 && html`
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-200">ขั้นตอนที่ 3 / 4 · Hybrid AI Safety Net Simulation</span>
                    <h2 className="text-2xl font-extrabold text-navy-900 mt-2">ผลการตรวจทานความเสี่ยงทางกฎหมาย (5 ปัจจัย)</h2>
                    <p className="text-slate-600 text-sm">ระบบตรวจสอบข้อความเล่าเหตุการณ์เพื่อป้องกันการตกหล่นรหัสความผิดร้ายแรง (กฎ Highest Severity Wins)</p>
                  </div>
                  <button type="button" onClick=${runTriageAnalysis} disabled=${triageLoading} className="px-4 py-2 rounded-xl border border-indigo-300 bg-indigo-50 text-indigo-800 font-bold text-xs hover:bg-indigo-100">
                    ${triageLoading ? "กำลังวิเคราะห์..." : "วิเคราะห์ใหม่อีกครั้ง"}
                  </button>
                </div>

                ${triageLoading && html`
                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-8 text-center text-indigo-800 font-bold">
                    กำลังวิเคราะห์ข้อความและประเมินเกณฑ์ความเสี่ยง 5 ปัจจัย...
                  </div>
                `}

                ${!triageLoading && triageResult && (() => {
                  const st = LEVEL_STYLE[triageResult.final_suggested_level] || LEVEL_STYLE.GREEN;
                  const ff = triageResult.five_factor_assessment || {};
                  return html`
                    <div className="space-y-4">
                      <!-- Verdict Card -->
                      <div className=${`rounded-2xl border-2 p-5 space-y-3 ${st.softBg} ${st.border}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className=${`px-4 py-1.5 rounded-full text-sm font-extrabold ${st.pill}`}>
                            ผลคัดกรองแนะนำ: ${st.label}
                          </span>
                          <span className="px-3.5 py-1 rounded-full text-xs font-bold bg-white border border-slate-300 text-slate-800">
                            เพดานดอกเบี้ย: ${CAP_LABELS[triageResult.applicable_interest_cap] || triageResult.applicable_interest_cap}
                          </span>
                        </div>
                        <div className="text-sm text-slate-800"><b>สรุปข้อเท็จจริงสำนวน:</b> ${triageResult.summary}</div>
                        <div className="text-sm text-slate-700"><b>เหตุผลประกอบการจัดสี:</b> ${triageResult.reason}</div>
                      </div>

                      <!-- Upgrade Alert -->
                      ${triageResult.upgrade_alert && html`
                        <div id="ai-upgrade-alert" className="rounded-2xl bg-red-50 border-2 border-red-400 p-4 space-y-2">
                          <div className="font-extrabold text-red-800 flex items-center gap-2">
                            <${Icon} name="alert" className="w-5 h-5" />
                            แจ้งเตือนยกระดับสี! พบพฤติการณ์ร้ายแรงที่ท่านอาจลืมติ๊ก
                          </div>
                          <div className="text-sm text-red-700">
                            AI ตรวจพบรหัสเพิ่มเติมจากข้อความ: <b>${(triageResult.ai_detected_additional_codes || []).join(", ")}</b>
                          </div>
                          <label className="flex items-center gap-2 text-sm font-bold text-navy-900 pt-1 cursor-pointer">
                            <input type="checkbox" checked=${acceptAiCodes} onChange=${e => setAcceptAiCodes(e.target.checked)} className="w-4 h-4 accent-red-600" />
                            รวมรหัสที่ AI ตรวจพบเข้าในสำนวนคำร้องอัตโนมัติ (แนะนำเพื่อคุ้มครองสิทธิผู้ร้อง)
                          </label>
                        </div>
                      `}

                      <!-- Code Comparison -->
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                          <div className="text-xs font-bold text-slate-500 mb-2">รหัสที่ผู้ร้องติ๊กเลือกเอง (user_selected_codes)</div>
                          <div className="flex flex-wrap gap-1.5">
                            ${(triageResult.user_selected_codes || []).length ? triageResult.user_selected_codes.map(c => html`<span key=${c} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold text-xs">${c}</span>`) : html`<span className="text-xs text-slate-400">ไม่มี</span>`}
                          </div>
                        </div>
                        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
                          <div className="text-xs font-bold text-indigo-700 mb-2">รหัสที่ AI ตรวจพบเพิ่ม (ai_detected_additional_codes)</div>
                          <div className="flex flex-wrap gap-1.5">
                            ${(triageResult.ai_detected_additional_codes || []).length ? triageResult.ai_detected_additional_codes.map(c => html`<span key=${c} className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold text-xs">${c}</span>`) : html`<span className="text-xs text-slate-500">ไม่พบพฤติการณ์เพิ่มเติม</span>`}
                          </div>
                        </div>
                      </div>

                      <!-- 5-Factor Assessment -->
                      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                        <div className="text-sm font-extrabold text-navy-900">การประเมิน 5 ปัจจัยความเสี่ยง (Five-Factor Assessment)</div>
                        <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                          ${Object.entries(FACTOR_TH).map(([key, metaInfo]) => html`
                            <div key=${key} className="rounded-lg bg-slate-50 border border-slate-200 p-2.5">
                              <div className="text-slate-500">${metaInfo.label}</div>
                              <div className="font-extrabold text-navy-900 mt-0.5">${metaInfo.map[ff[key]] || ff[key] || "-"}</div>
                            </div>
                          `)}
                        </div>
                      </div>

                      <!-- Recommended Agencies -->
                      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                        <div className="text-sm font-extrabold text-navy-900">หน่วยงานปลายทางที่ระบบแนะนำส่งต่อ</div>
                        <div className="flex flex-wrap gap-2">
                          ${(triageResult.recommended_agencies || []).map(ag => html`
                            <span key=${ag} className="px-3 py-1 rounded-full bg-brand-50 text-brand-800 border border-brand-200 text-xs font-bold">${ag}</span>
                          `)}
                        </div>
                      </div>

                      <!-- Raw JSON Output Inspector -->
                      <details className="rounded-xl border border-slate-300 bg-slate-50 p-3">
                        <summary className="text-xs font-bold text-slate-700 cursor-pointer">ดูผลลัพธ์ JSON ดิบจากระบบ AI Safety Net (สำหรับการตรวจสอบทางเทคนิค)</summary>
                        <div className="mt-2.5">
                          <pre id="ai-raw-json" className="json-box">${JSON.stringify(triageResult, null, 2)}</pre>
                        </div>
                      </details>
                    </div>
                  `;
                })()}

                <div className="flex justify-between gap-3">
                  <button type="button" onClick=${() => setStep(2)} className="min-h-[50px] px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center gap-2">
                    <${Icon} name="arrowLeft" className="w-4 h-4" />
                    แก้ไขพฤติการณ์
                  </button>
                  <button id="step3-next-btn" type="button" onClick=${() => goToStep(4)} className="min-h-[50px] px-7 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold flex items-center gap-2 shadow-sm">
                    ถัดไป: แนบหลักฐาน & ลงนาม
                    <${Icon} name="arrowRight" className="w-5 h-5" />
                  </button>
                </div>
              </div>
            `}

            <!-- ==================== STEP 4: EVIDENCE & SIGN-OFF ==================== -->
            ${step === 4 && html`
              <form onSubmit=${handleSubmitComplaint} className="space-y-5">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-brand-50 text-brand-700 text-xs font-bold border border-brand-200">ขั้นตอนที่ 4 / 4 · Evidence Upload & Legal-Grade Sign-off</span>
                  <h2 className="text-2xl font-extrabold text-navy-900 mt-2">แนบหลักฐาน ตรวจทานสำนวน และลงนามยืนยัน</h2>
                </div>

                <!-- Dynamic Evidence Requirement Banner -->
                ${evidenceRule === "MIN_1_FILE" ? html`
                  <div className="rounded-2xl bg-amber-50 border-2 border-amber-400 p-4 text-sm text-amber-950">
                    <div className="font-extrabold flex items-center gap-2">
                      <${Icon} name="alert" className="w-5 h-5 text-amber-700" />
                      ต้องแนบหลักฐานอย่างน้อย 1 ไฟล์ (Minimum 1 File Rule)
                    </div>
                    <div className="text-xs mt-1">รหัส ${activeCodesForStep4.join(", ")} เข้าเกณฑ์ R01–R05, R08–R09 หรือ Y01–Y05 กรุณาแนบไฟล์ประกอบอย่างน้อย 1 รายการ</div>
                  </div>
                ` : html`
                  <div className="rounded-2xl bg-sky-50 border-2 border-sky-300 p-4 text-sm text-sky-950">
                    <div className="font-extrabold flex items-center gap-2">
                      <${Icon} name="checkCircle" className="w-5 h-5 text-sky-700" />
                      ส่งเรื่องได้ทันทีแม้ยังไม่แนบไฟล์ (Soft Requirement)
                    </div>
                    <div className="text-xs mt-1">เคสกลุ่ม ${activeCodesForStep4.join(", ")} หากยังไม่มีหลักฐานสามารถกดส่งได้ทันที ระบบจะติดแท็ก <b>“รอขอหลักฐานเพิ่มเติม”</b> ให้เจ้าหน้าที่ติดตามภายหลัง</div>
                  </div>
                `}

                <!-- Dynamic Checklist -->
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <div className="text-xs font-extrabold text-navy-900">รายการหลักฐานที่ควรแนบ (Checklist ตามรหัส ${activeCodesForStep4.join(", ")})</div>
                  <ul className="space-y-1 text-xs text-slate-700 list-disc pl-5">
                    ${evidenceChecklist.map((c, idx) => html`
                      <li key=${idx}><b>[${c.code}]</b> ${c.item}</li>
                    `)}
                  </ul>
                </div>

                <!-- File Uploader -->
                <div className="space-y-2.5">
                  <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand-300 bg-brand-50/40 hover:bg-brand-50 p-6 cursor-pointer transition text-center">
                    <${Icon} name="upload" className="w-7 h-7 text-brand-600 mb-2" />
                    <span className="font-bold text-sm text-brand-800">คลิกเลือกไฟล์หลักฐาน (ภาพหน้าจอ, สัญญา, สลิป, PDF, คลิปเสียง)</span>
                    <span className="text-xs text-slate-500 mt-0.5">อัปโหลดได้สูงสุด 8 ไฟล์ (ไม่เกิน 5 MB/ไฟล์)</span>
                    <input id="step4-file-input" type="file" multiple accept="image/*,.pdf,.txt,.mp3,.m4a,.wav,.mp4" onChange=${handleFileSelect} className="hidden" />
                  </label>
                  ${uploadedFiles.length > 0 && html`
                    <div className="space-y-1.5">
                      ${uploadedFiles.map((f, idx) => html`
                        <div key=${idx} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs">
                          <span className="flex items-center gap-2 font-semibold truncate">
                            <${Icon} name="file" className="w-4 h-4 text-brand-600 shrink-0" />
                            ${f.name} (${Math.max(1, Math.round((f.size || 0) / 1024))} KB)
                          </span>
                          <button type="button" onClick=${() => setUploadedFiles(prev => prev.filter((_, i) => i !== idx))} className="text-red-600 hover:bg-red-50 p-1 rounded">
                            <${Icon} name="trash" className="w-4 h-4" />
                          </button>
                        </div>
                      `)}
                    </div>
                  `}
                </div>

                <!-- Complainant Info -->
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-sm font-bold text-navy-900 mb-1">ชื่อ-นามสกุล ผู้ร้องเรียน *</label>
                    <input id="step4-name" type="text" required value=${complainantName} onInput=${e => { setComplainantName(e.target.value); if (!signoffName) setSignoffName(e.target.value); }} placeholder="เช่น นายสมชาย ใจดี" className="w-full min-h-[46px] rounded-xl border-2 border-slate-300 px-3.5 text-sm focus:border-brand-600 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-navy-900 mb-1">เบอร์โทรศัพท์ติดต่อ</label>
                    <input id="step4-phone" type="tel" value=${complainantPhone} onInput=${e => setComplainantPhone(e.target.value)} placeholder="08x-xxx-xxxx" className="w-full min-h-[46px] rounded-xl border-2 border-slate-300 px-3.5 text-sm focus:border-brand-600 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-navy-900 mb-1">เลขบัตรประชาชน 13 หลัก (ระบบปิดบางส่วนเพื่อคุ้มครองข้อมูล)</label>
                    <input id="step4-idcard" type="text" maxLength="17" value=${complainantId} onInput=${e => setComplainantId(e.target.value)} placeholder="1-xxxx-xxxxx-xx-x" className="w-full min-h-[46px] rounded-xl border-2 border-slate-300 px-3.5 text-sm focus:border-brand-600 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-navy-900 mb-1">ที่อยู่ตามทะเบียนบ้าน / ที่ทำงาน</label>
                    <input id="step4-address" type="text" value=${complainantAddress} onInput=${e => setComplainantAddress(e.target.value)} placeholder="อำเภอ / จังหวัด" className="w-full min-h-[46px] rounded-xl border-2 border-slate-300 px-3.5 text-sm focus:border-brand-600 focus:outline-none" />
                  </div>
                </div>

                <!-- Summary Legal Dossier Preview -->
                <div className="rounded-2xl border-2 border-brand-200 bg-white p-4 sm:p-5 space-y-3 text-sm">
                  <div className="flex items-center gap-2.5 border-b border-slate-200 pb-2.5">
                    <img src="/mof-seal.svg" alt="ตรากระทรวงการคลัง" className="w-9 h-9" />
                    <div>
                      <div className="font-extrabold text-navy-900">สรุปสำนวนคำร้องก่อนลงนามยืนยัน</div>
                      <div className="text-xs text-slate-500">เวลาปัจจุบัน: ${new Date().toLocaleString("th-TH")}</div>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2 text-xs">
                    <div><b>ผู้ถูกร้อง:</b> ${isLicensed ? selectedOp?.name : (lenderContact || "พิโกเถื่อน / ไม่พบในทะเบียน")}</div>
                    <div><b>จังหวัดที่ทำสัญญา:</b> ${borrowProv?.name} (${isInProvince ? "ในเขต" : isLicensed ? "นอกเขต R01" : "นอกระบบ U01"})</div>
                    <div><b>รหัสที่ดำเนินการ:</b> ${activeCodesForStep4.join(", ")}</div>
                    <div><b>เพดานดอกเบี้ยอ้างอิง:</b> ${CAP_LABELS[previewInterestCap]}</div>
                    <div className="sm:col-span-2"><b>ไฟล์แนบ:</b> ${uploadedFiles.length > 0 ? `${uploadedFiles.length} ไฟล์` : (evidenceRule === "SOFT" ? "ยังไม่แนบ (ติดแท็ก รอขอหลักฐานเพิ่มเติม)" : "ยังไม่ได้แนบ (ต้องแนบอย่างน้อย 1 ไฟล์)")}</div>
                  </div>

                  <label className="flex items-start gap-2.5 rounded-xl bg-brand-50 p-3 border border-brand-200 cursor-pointer">
                    <input id="step4-pdpa" type="checkbox" checked=${pdpaConsent} onChange=${e => setPdpaConsent(e.target.checked)} className="mt-1 w-4 h-4 accent-brand-600 shrink-0" />
                    <span className="text-xs text-slate-800">
                      <b>ยินยอม PDPA:</b> ข้าพเจ้ายินยอมให้สำนักงานเศรษฐกิจการคลัง (สศค.) เก็บ รวบรวม และใช้ข้อมูลพร้อมส่งต่อแก่หน่วยงานที่เกี่ยวข้องตามกฎหมาย (เช่น สคบ. / สคส. / คณะกรรมการทวงหนี้จังหวัด / ตำรวจ / DBD) เพื่อประโยชน์ในการตรวจสอบข้อร้องเรียน
                    </span>
                  </label>

                  <div>
                    <label className="block text-xs font-bold text-navy-900 mb-1">ลงชื่อผู้ร้องเรียนเพื่อยืนยันสำนวน (Sign-off + Timestamp) *</label>
                    <input id="step4-signoff" type="text" required value=${signoffName} onInput=${e => setSignoffName(e.target.value)} placeholder="พิมพ์ชื่อ-นามสกุลเพื่อยืนยันข้อมูลถูกต้อง" className="w-full min-h-[46px] rounded-xl border-2 border-brand-300 px-3.5 text-sm font-semibold focus:border-brand-600 focus:outline-none" />
                  </div>
                </div>

                <div className="flex justify-between gap-3">
                  <button type="button" onClick=${() => setStep(3)} className="min-h-[50px] px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center gap-2">
                    <${Icon} name="arrowLeft" className="w-4 h-4" />
                    ย้อนกลับ
                  </button>
                  <button id="step4-submit-btn" type="submit" disabled=${submitting} className="min-h-[52px] px-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold flex items-center gap-2 shadow-md disabled:opacity-60">
                    <${Icon} name="checkCircle" className="w-5 h-5" />
                    ${submitting ? "กำลังบันทึกสำนวน..." : "ยืนยันส่งคำร้องและรับ Tracking ID"}
                  </button>
                </div>
              </form>
            `}
          </div>
        </div>
      </div>
    `;
  }

  // ==================== MAIN APP SHELL (2 MAIN PAGES) ====================
  function App() {
    const initialPath = window.location.pathname;
    const [page, setPage] = useState(initialPath.startsWith("/officer") ? "officer" : "citizen");
    const [meta, setMeta] = useState(null);
    const [loadingMeta, setLoadingMeta] = useState(true);
    const [trackingModalId, setTrackingModalId] = useState(null);
    const [toast, setToast] = useState(null);

    const showToast = (message, type = "ok") => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 4200);
    };

    const loadMeta = async () => {
      try {
        const res = await fetch("/api/meta");
        const json = await res.json();
        setMeta(json);
      } finally {
        setLoadingMeta(false);
      }
    };

    useEffect(() => {
      loadMeta();
      const onPop = () => {
        setPage(window.location.pathname.startsWith("/officer") ? "officer" : "citizen");
      };
      window.addEventListener("popstate", onPop);
      return () => window.removeEventListener("popstate", onPop);
    }, []);

    const navigate = (target) => {
      setPage(target);
      window.history.pushState({}, "", target === "officer" ? "/officer" : "/");
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    return html`
      <div className="min-h-screen flex flex-col">
        <!-- Top Official Policy Banner -->
        <div className="bg-navy-900 text-white text-xs py-1.5 px-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>ต้นแบบเพื่อการศึกษานโยบายโครงการพัฒนานักบริหารการเปลี่ยนแปลงรุ่นใหม่ รุ่นที่ 18</span>
            <span className="text-amber-300 font-bold">สายด่วนศูนย์แจ้งการเงินนอกระบบ 1359</span>
          </div>
        </div>

        <!-- Sticky Civic Header -->
        <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 flex flex-wrap items-center justify-between gap-3 py-2.5">
            <button onClick=${() => navigate("citizen")} className="flex items-center gap-3 text-left">
              <img src="/mof-seal.svg" alt="ตรากระทรวงการคลัง" className="w-11 h-11 shrink-0" />
              <div>
                <div className="font-extrabold text-base sm:text-lg text-navy-900 leading-tight flex items-center gap-2">
                  ศูนย์แจ้งการเงินนอกระบบ 1359
                  <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[11px] font-bold border border-brand-200">Risk-Based Legal Triage</span>
                </div>
                <div className="text-xs text-slate-500">สำนักงานเศรษฐกิจการคลัง (สศค.) กระทรวงการคลัง</div>
              </div>
            </button>

            <div className="flex items-center gap-2">
              <button
                id="header-track-btn"
                onClick=${() => setTrackingModalId("")}
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs sm:text-sm flex items-center gap-1.5"
              >
                <${Icon} name="search" className="w-4 h-4 text-brand-600" />
                ติดตามเลขรับเรื่อง
              </button>
              <a href="tel:1359" className="hidden sm:inline-flex px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm items-center gap-1.5">
                <${Icon} name="phone" className="w-4 h-4" />
                1359
              </a>
            </div>
          </div>

          <!-- 2 Main Page Tabs -->
          <nav className="border-t border-slate-100 bg-white">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 grid grid-cols-2 max-w-xl sm:max-w-md mx-auto sm:mx-0">
              <button
                id="nav-citizen-tab"
                onClick=${() => navigate("citizen")}
                className=${`civic-nav-tab px-3 text-sm sm:text-base flex items-center justify-center gap-2 ${page === "citizen" ? "active" : "text-slate-600 hover:bg-slate-50"}`}
              >
                <${Icon} name="users" className="w-4 h-4" />
                หน้าประชาชน
              </button>
              <button
                id="nav-officer-tab"
                onClick=${() => navigate("officer")}
                className=${`civic-nav-tab px-3 text-sm sm:text-base flex items-center justify-center gap-2 ${page === "officer" ? "active" : "text-slate-600 hover:bg-slate-50"}`}
              >
                <${Icon} name="shieldCheck" className="w-4 h-4" />
                เจ้าหน้าที่ สศค.
              </button>
            </div>
          </nav>
        </header>

        <main className="flex-1">
          ${loadingMeta ? html`
            <div className="max-w-xl mx-auto p-12 text-center text-slate-600 font-bold">กำลังโหลดฐานข้อมูลจำลอง...</div>
          ` : page === "citizen" ? html`
            <${CitizenPortal} meta=${meta} onOpenTracking=${id => setTrackingModalId(id)} onGoOfficer=${() => navigate("officer")} showToast=${showToast} />
          ` : html`
            <${window.OfficerDashboard} meta=${meta} showToast=${showToast} onRefreshMeta=${loadMeta} />
          `}
        </main>

        <footer className="bg-navy-900 text-slate-300 text-xs py-5 px-4 mt-8">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div>© สำนักงานเศรษฐกิจการคลัง (สศค.) กระทรวงการคลัง · ระบบต้นแบบ Risk-Based Legal Triage & Case Pack System (Mock DB)</div>
            <div>ต้นแบบเพื่อการศึกษานโยบายโครงการพัฒนานักบริหารการเปลี่ยนแปลงรุ่นใหม่ รุ่นที่ 18</div>
          </div>
        </footer>

        ${trackingModalId !== null && html`
          <${TrackingModal} initialId=${trackingModalId} onClose=${() => setTrackingModalId(null)} />
        `}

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
