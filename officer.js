// React 18 + Tailwind + Shadcn UI — Officer Login Gate, Regulator Dashboard & Evidence Dossier
(function () {
  const { useState, useEffect, useCallback } = React;
  const html = htm.bind(React.createElement);

  const LICENSE_STATUS = {
    active: { text: "ได้รับอนุญาต (เปิดดำเนินการ)", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    suspended: { text: "ถูกสั่งพัก / ระงับชั่วคราว", cls: "bg-amber-50 text-amber-700 border-amber-200" },
    revoked: { text: "ถูกเพิกถอนใบอนุญาต", cls: "bg-red-50 text-red-700 border-red-200" },
    closed: { text: "เลิกกิจการแล้ว", cls: "bg-slate-100 text-slate-600 border-slate-200" },
  };

  const RISK_STYLE = {
    red: { dot: "bg-red-600", badge: "bg-red-50 text-red-700 border-red-200", hex: "#DC2626" },
    yellow: { dot: "bg-amber-500", badge: "bg-amber-50 text-amber-700 border-amber-200", hex: "#D97706" },
    green: { dot: "bg-emerald-600", badge: "bg-emerald-50 text-emerald-700 border-emerald-200", hex: "#059669" },
  };

  window.OfficerPortalComponent = function OfficerPortal({ provinces, issues, caseSteps, showToast, onOpenCase }) {
    const Icon = window.UI.Icon;
    const [token, setToken] = useState(() => sessionStorage.getItem("fpo_officer_token") || "");
    const [user, setUser] = useState(() => {
      try { return JSON.parse(sessionStorage.getItem("fpo_officer_user") || "null"); } catch { return null; }
    });
    const [authChecked, setAuthChecked] = useState(false);

    // Login state
    const [loginUser, setLoginUser] = useState("officer");
    const [loginPass, setLoginPass] = useState("fpo1359");
    const [loginErr, setLoginErr] = useState("");
    const [loginLoading, setLoginLoading] = useState(false);

    // Dashboard state
    const [q, setQ] = useState("");
    const [provinceId, setProvinceId] = useState("all");
    const [riskLevel, setRiskLevel] = useState("all");
    const [issueType, setIssueType] = useState("all");
    const [dashData, setDashData] = useState(null);
    const [loadingDash, setLoadingDash] = useState(false);

    // Dossier state
    const [dossier, setDossier] = useState(null);
    const [selectedCaseId, setSelectedCaseId] = useState(null);
    const [editGrade, setEditGrade] = useState("A");
    const [editStep, setEditStep] = useState(1);
    const [editAdvice, setEditAdvice] = useState("");
    const [replyOfficerName, setReplyOfficerName] = useState("");
    const [replyMessage, setReplyMessage] = useState("");
    const [replySaving, setReplySaving] = useState(false);

    // Modals
    const [reviewModal, setReviewModal] = useState(null);
    const [previewFile, setPreviewFile] = useState(null);

    const headers = useCallback((extra = {}) => ({ ...extra, "X-Officer-Token": token }), [token]);

    // Verify token on mount
    useEffect(() => {
      let active = true;
      async function verify() {
        if (!token) {
          setAuthChecked(true);
          return;
        }
        try {
          const res = await fetch("/api/officer/me", { headers: { "X-Officer-Token": token } });
          const data = await res.json();
          if (!active) return;
          if (!data.authenticated) {
            setToken("");
            setUser(null);
            sessionStorage.removeItem("fpo_officer_token");
            sessionStorage.removeItem("fpo_officer_user");
          } else {
            setUser(data);
          }
        } catch {
          // ignore
        } finally {
          if (active) setAuthChecked(true);
        }
      }
      verify();
      return () => { active = false; };
    }, [token]);

    const loadDashboard = useCallback(async () => {
      if (!token) return;
      setLoadingDash(true);
      try {
        const params = new URLSearchParams({ q, province_id: provinceId, risk_level: riskLevel, issue_type: issueType });
        const res = await fetch(`/api/officer/dashboard?${params.toString()}`, { headers: { "X-Officer-Token": token } });
        if (res.status === 401) {
          setToken("");
          setUser(null);
          return;
        }
        const data = await res.json();
        setDashData(data);
      } finally {
        setLoadingDash(false);
      }
    }, [token, q, provinceId, riskLevel, issueType]);

    useEffect(() => {
      if (token && authChecked && !dossier) {
        loadDashboard();
      }
    }, [token, authChecked, dossier, loadDashboard]);

    async function handleLogin(e) {
      e.preventDefault();
      setLoginErr("");
      setLoginLoading(true);
      try {
        const res = await fetch("/api/officer/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: loginUser.trim(), password: loginPass.trim() }),
        });
        const data = await res.json();
        if (!res.ok) {
          setLoginErr(data.error || "เข้าสู่ระบบไม่สำเร็จ");
          return;
        }
        setToken(data.token);
        setUser(data);
        sessionStorage.setItem("fpo_officer_token", data.token);
        sessionStorage.setItem("fpo_officer_user", JSON.stringify(data));
        showToast(`ยินดีต้อนรับ ${data.name}`);
      } finally {
        setLoginLoading(false);
      }
    }

    async function handleLogout() {
      if (token) {
        await fetch("/api/officer/logout", { method: "POST", headers: headers() }).catch(() => {});
      }
      setToken("");
      setUser(null);
      setDossier(null);
      setDashData(null);
      sessionStorage.removeItem("fpo_officer_token");
      sessionStorage.removeItem("fpo_officer_user");
      showToast("ออกจากระบบเจ้าหน้าที่ สศค. แล้ว");
    }

    async function openDossier(operatorId, preserveCaseId = null) {
      const res = await fetch(`/api/officer/companies/${operatorId}`, { headers: headers() });
      if (res.status === 401) {
        setToken("");
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "โหลดแฟ้มหลักฐานไม่สำเร็จ");
        return;
      }
      setDossier(data);
      const chosen = (preserveCaseId && data.complaints.find(c => c.id === preserveCaseId)) || data.complaints[0] || null;
      setSelectedCaseId(chosen ? chosen.id : null);
      if (chosen) {
        setEditGrade(chosen.evidence_grade || "C");
        setEditStep(chosen.step || 1);
        setEditAdvice(chosen.officer_advice || "");
      }
      setReplyOfficerName(prev => prev || (user && user.name) || "เจ้าหน้าที่ สศค.");
      setReplyMessage("");
    }

    function selectCase(c) {
      setSelectedCaseId(c.id);
      setEditGrade(c.evidence_grade || "C");
      setEditStep(c.step || 1);
      setEditAdvice(c.officer_advice || "");
      setReplyMessage("");
    }

    async function saveReplyLog(complaintId) {
      if (!replyMessage.trim()) {
        showToast("กรุณากรอกรายละเอียดที่ตอบกลับเคสร้องเรียน");
        return;
      }
      setReplySaving(true);
      try {
        const res = await fetch(`/api/officer/complaints/${complaintId}/reply`, {
          method: "POST",
          headers: headers({ "Content-Type": "application/json" }),
          body: JSON.stringify({
            reply_officer_name: (replyOfficerName || (user && user.name) || "เจ้าหน้าที่ สศค.").trim(),
            reply_message: replyMessage.trim(),
          }),
        });
        const data = await res.json();
        if (res.ok) {
          showToast(`บันทึก Log การตอบกลับแล้ว (${data.created_at})`);
          setReplyMessage("");
          openDossier(dossier.operator.id, complaintId);
        } else {
          showToast(data.error || "บันทึก Log ไม่สำเร็จ");
        }
      } finally {
        setReplySaving(false);
      }
    }

    async function saveCaseUpdate(complaintId) {
      const res = await fetch(`/api/officer/complaints/${complaintId}/update`, {
        method: "POST",
        headers: headers({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          evidence_grade: editGrade,
          step: Number(editStep),
          officer_advice: editAdvice.trim(),
          verified_by_officer: true,
          reply_officer_name: (replyOfficerName || (user && user.name) || "เจ้าหน้าที่ สศค.").trim(),
          reply_message: replyMessage.trim(),
        }),
      });
      if (res.ok) {
        setReplyMessage("");
        showToast("บันทึกเกรดหลักฐาน Log การตอบกลับ และคำนวณคะแนนความเสี่ยงใหม่แล้ว");
        openDossier(dossier.operator.id, complaintId);
      } else {
        showToast("บันทึกการพิจารณาไม่สำเร็จ");
      }
    }

    async function triggerAction(operatorId, actionType) {
      const res = await fetch(`/api/officer/companies/${operatorId}/action`, {
        method: "POST",
        headers: headers({ "Content-Type": "application/json" }),
        body: JSON.stringify({ action_type: actionType }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast(`บันทึกการดำเนินการสำเร็จ: ${data.note}`);
        if (dossier && dossier.operator.id === operatorId) {
          openDossier(operatorId, selectedCaseId);
        } else {
          loadDashboard();
        }
      } else {
        showToast(data.error || "ดำเนินการไม่สำเร็จ");
      }
    }

    const sortedProvs = [...(provinces || [])].sort((a, b) => a.name.localeCompare(b.name, "th"));

    // ==================== 1. OFFICER LOGIN GATE ====================
    if (!token || !user) {
      return html`
        <div className="max-w-4xl mx-auto my-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid md:grid-cols-2">
            <div className="bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 p-8 text-white flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-semibold mb-4">
                  <${Icon} name="shield" className="w-3.5 h-3.5" />
                  ระบบกำกับดูแลภายใน สศค.
                </div>
                <h2 className="text-2xl font-bold tracking-tight">Regulator Dashboard</h2>
                <p className="text-sm text-blue-100 mt-2 leading-relaxed">
                  ศูนย์เฝ้าระวังความเสี่ยงผู้ประกอบธุรกิจสินเชื่อพิโกไฟแนนซ์ 1,200+ รายทั่วประเทศ พร้อมระบบคัดกรองเคสใหม่ แจ้งเตือนทบทวนใบอนุญาตประจำปี และแฟ้มหลักฐานรวม
                </p>
              </div>
              <div className="mt-6 rounded-xl overflow-hidden border border-white/20 shadow-lg bg-white">
                <img src="/feature-dashboard.jpg" alt="Regulator Early-Warning Analytics" className="w-full h-44 object-cover" />
              </div>
            </div>

            <div className="p-8 flex flex-col justify-center">
              <div className="mb-6">
                <h3 className="text-xl font-bold text-slate-900">เข้าสู่ระบบเจ้าหน้าที่ สศค.</h3>
                <p className="text-sm text-slate-500 mt-1">กรุณายืนยันตัวตนเจ้าหน้าที่เพื่อเข้าถึงข้อมูลความเสี่ยงและหลักฐาน</p>
              </div>

              <form id="officer-login-form" onSubmit=${handleLogin} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">ชื่อผู้ใช้งาน (Username)</label>
                  <input
                    id="off-login-user"
                    type="text"
                    required
                    value=${loginUser}
                    onInput=${e => setLoginUser(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                    placeholder="กรอกชื่อผู้ใช้งานเจ้าหน้าที่"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">รหัสผ่าน (Password)</label>
                  <input
                    id="off-login-pass"
                    type="password"
                    required
                    value=${loginPass}
                    onInput=${e => setLoginPass(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500"
                    placeholder="กรอกรหัสผ่าน"
                  />
                </div>

                ${loginErr ? html`
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
                    ${loginErr}
                  </div>
                ` : null}

                <button
                  type="submit"
                  disabled=${loginLoading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold py-2.5 px-4 text-sm shadow-sm transition disabled:opacity-60"
                >
                  <${Icon} name="lock" className="w-4 h-4" />
                  ${loginLoading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ Regulator Dashboard"}
                </button>
              </form>

              <div className="mt-5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                <div className="font-semibold text-slate-800">บัญชีสำหรับทดสอบระบบต้นแบบ (Demo)</div>
                <div>เจ้าหน้าที่: <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-semibold text-brand-700">officer</code> / รหัสผ่าน <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-semibold text-brand-700">fpo1359</code></div>
                <div>ผู้บริหาร: <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-semibold text-brand-700">admin</code> / รหัสผ่าน <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-semibold text-brand-700">1359</code></div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // ==================== 2. COMPANY EVIDENCE DOSSIER VIEW ====================
    if (dossier) {
      const { operator: op, risk, complaints, actions } = dossier;
      const selectedCase = complaints.find(c => c.id === selectedCaseId) || complaints[0] || null;
      const stInfo = LICENSE_STATUS[op.license_status] || { text: op.license_status, cls: "bg-slate-100 text-slate-600 border-slate-200" };
      const rStyle = RISK_STYLE[risk.risk_level] || RISK_STYLE.green;

      return html`
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              onClick=${() => { setDossier(null); loadDashboard(); }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition"
            >
              <${Icon} name="arrowLeft" className="w-4 h-4" />
              กลับหน้าทะเบียนผู้ประกอบการ (Regulator Dashboard)
            </button>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-medium text-slate-600">
              เกรดหลักฐาน: A สัญญา/สลิป · B บางส่วน · C ข้อกล่าวหา
            </div>
          </div>

          <!-- TOP FULL-WIDTH: ภาพรวมธุรกิจ (Business Overview) -->
          <div id="dossier-overview-top" className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-full flex items-center justify-center text-white font-extrabold text-xl shadow-md shrink-0" style=${{ backgroundColor: rStyle.hex }}>
                  ${risk.total_score}
                </div>
                <div>
                  <div className="text-xs font-bold text-brand-700 mb-0.5">ภาพรวมธุรกิจ · ข้อมูลใช้ภายใน สศค.</div>
                  <h2 className="text-xl font-extrabold text-navy-900">${op.name}</h2>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-600">
                    <span>จังหวัด${op.province_name}</span>
                    <span>·</span>
                    <span>${op.license_type} (${op.license_no})</span>
                    <span className=${`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${stInfo.cls}`}>${stInfo.text}</span>
                    <span className="font-bold" style=${{ color: rStyle.hex }}>สถานะ${risk.risk_label} · ${risk.total_score}/100</span>
                  </div>
                </div>
              </div>

              ${risk.hard_triggers.length > 0 ? html`
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs max-w-md space-y-0.5">
                  <div className="font-bold flex items-center gap-1.5">
                    <${Icon} name="alertTriangle" className="w-4 h-4 text-red-600 shrink-0" />
                    Hard Trigger
                  </div>
                  ${risk.hard_triggers.map(t => html`<div key=${t}>• ${t}</div>`)}
                </div>
              ` : null}
            </div>

            <!-- Breakdown 5 components horizontally across top -->
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              ${Object.values(risk.breakdown).map(b => {
                const pct = Math.min(100, Math.round((b.score / b.max) * 100));
                return html`
                  <div key=${b.label} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                      <span className="truncate pr-1">${b.label}</span>
                      <span className="font-bold shrink-0">${b.score}/${b.max}</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full rounded-full bg-brand-600" style=${{ width: `${pct}%` }}></div>
                    </div>
                  </div>
                `;
              })}
            </div>

            ${actions.length > 0 ? html`
              <div className="pt-3 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-700 mb-2">ประวัติการดำเนินการ สศค. ล่าสุด</div>
                <div className="grid md:grid-cols-3 gap-2.5 max-h-36 overflow-y-auto pr-1">
                  ${actions.slice(0, 6).map(a => html`
                    <div key=${a.id} className="text-xs p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                      <div className="text-[11px] text-slate-400">${a.created_at} · ${a.officer_name}</div>
                      <div className="text-slate-700 mt-0.5 leading-snug">${a.note}</div>
                    </div>
                  `)}
                </div>
              </div>
            ` : null}
          </div>

          <!-- 3-COLUMN CASE MANAGEMENT: LEFT = TICKET LIST | CENTER = UPDATE & REPLY LOG | RIGHT = EVIDENCE & DOWNLOADS -->
          <div className="grid lg:grid-cols-12 gap-5 items-start">
            <!-- LEFT: เคสที่เกิดขึ้น (Ticket Number) -->
            <div id="dossier-tickets-left" className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-navy-900">เคสที่เกิดขึ้น (${complaints.length})</h3>
                <span className="text-[11px] text-slate-500">Ticket Number</span>
              </div>
              ${complaints.length === 0
                ? html`<div className="text-center py-10 text-xs text-slate-400">ยังไม่มีคำร้องเรียนสำหรับบริษัทนี้</div>`
                : html`
                  <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
                    ${complaints.map(c => {
                      const isSel = selectedCase && selectedCase.id === c.id;
                      const isNew = c.is_new !== undefined ? Boolean(c.is_new) : (!c.verified_by_officer && c.step <= 1);
                      return html`
                        <button
                          key=${c.id}
                          type="button"
                          onClick=${() => selectCase(c)}
                          className=${`w-full text-left p-3 rounded-xl border transition ${isSel ? "border-brand-600 bg-brand-50/70 ring-1 ring-brand-500" : "border-slate-200 bg-white hover:bg-slate-50"}`}
                        >
                          <div className="flex items-center justify-between gap-1.5 flex-wrap">
                            <span className="font-bold text-sm text-brand-700">${c.case_code}</span>
                            ${isNew ? html`<span className="badge-new-alert">NEW</span>` : null}
                          </div>
                          <div className="text-xs font-medium text-slate-700 mt-1 line-clamp-2">${c.issue_label}</div>
                          <div className="flex items-center justify-between mt-1.5">
                            <span className="text-[11px] text-slate-400">ขั้น ${c.step}/5</span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-900 text-white">เกรด ${c.evidence_grade}</span>
                          </div>
                        </button>
                      `;
                    })}
                  </div>
                `}
            </div>

            <!-- CENTER: อัปเดตเกรดหลักฐาน สถานะเคส + Log พนักงานตอบกลับ (Name + Date/Timestamp) -->
            <div id="dossier-update-center" className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-5">
              ${selectedCase ? html`
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-bold text-navy-900">อัปเดตเกรดหลักฐานและสถานะเคส</h3>
                    <div className="text-xs text-slate-500">Ticket: <b className="text-brand-700">${selectedCase.case_code}</b></div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-brand-50 text-brand-700 border border-brand-200">
                    ขั้นที่ ${selectedCase.step}/5
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">เกรดหลักฐาน</label>
                    <select value=${editGrade} onChange=${e => setEditGrade(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
                      <option value="A">เกรด A (สัญญา/สลิป)</option>
                      <option value="B">เกรด B (บางส่วน)</option>
                      <option value="C">เกรด C (ข้อกล่าวหา)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">ขั้นสถานะ (1–5)</label>
                    <select value=${editStep} onChange=${e => setEditStep(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white">
                      ${(caseSteps || []).map(s => html`<option key=${s.step} value=${s.step}>${s.step}. ${s.label}</option>`)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ข้อเสนอแนะถึงประชาชน</label>
                  <textarea
                    rows="2"
                    value=${editAdvice}
                    onInput=${e => setEditAdvice(e.target.value)}
                    placeholder="ข้อเสนอแนะถึงประชาชน..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                  ></textarea>
                </div>

                <!-- NEW: Officer Reply Log Section (before Save button) -->
                <div id="officer-reply-log-section" className="rounded-xl border-2 border-brand-200 bg-brand-50/50 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-brand-900 flex items-center gap-1.5">
                      <${Icon} name="clipboardList" className="w-4 h-4 text-brand-600" />
                      Log พนักงานที่รับเรื่องและตอบกลับไปแล้ว
                    </div>
                    <span className="text-[11px] font-semibold text-brand-700">${(selectedCase.reply_logs || []).length} รายการ</span>
                  </div>

                  <!-- Existing Reply Logs (Name + Timestamp + Message) -->
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    ${(selectedCase.reply_logs || []).length === 0
                      ? html`<div className="text-xs text-slate-500 bg-white rounded-lg p-3 border border-slate-200">ยังไม่มีประวัติการตอบกลับโดยเจ้าหน้าที่</div>`
                      : selectedCase.reply_logs.map(log => html`
                        <div key=${log.id} className="bg-white rounded-lg p-3 border border-brand-100 text-xs space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-bold text-navy-900">${log.actor_name}</span>
                            <span className="text-[11px] text-slate-500 font-medium">${log.created_at}</span>
                          </div>
                          <div className="text-[11px] text-brand-700 font-semibold">${log.status_badge}</div>
                          <div className="text-slate-700 leading-relaxed">${log.message}</div>
                        </div>
                      `)}
                  </div>

                  <!-- Input to Add New Reply Log -->
                  <div className="pt-2 border-t border-brand-200/70 space-y-2">
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input
                        id="reply-officer-name"
                        type="text"
                        value=${replyOfficerName}
                        onInput=${e => setReplyOfficerName(e.target.value)}
                        placeholder="ชื่อเจ้าหน้าที่ผู้รับเรื่อง/ตอบกลับ"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600 flex items-center gap-1">
                        <${Icon} name="clock" className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                        <span>บันทึกวันที่/เวลา (Timestamp) อัตโนมัติ</span>
                      </div>
                    </div>
                    <textarea
                      id="reply-message-input"
                      rows="2"
                      value=${replyMessage}
                      onInput=${e => setReplyMessage(e.target.value)}
                      placeholder="ระบุรายละเอียดว่าตอบกลับเคสร้องเรียนนี้ไปว่าอะไร..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                    ></textarea>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        id="reply-log-save-btn"
                        disabled=${replySaving}
                        onClick=${() => saveReplyLog(selectedCase.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold disabled:opacity-60"
                      >
                        <${Icon} name="send" className="w-3.5 h-3.5" />
                        ${replySaving ? "กำลังบันทึก..." : "บันทึกการตอบกลับลง Log"}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  id="save-case-consideration-btn"
                  onClick=${() => saveCaseUpdate(selectedCase.id)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition"
                >
                  <${Icon} name="checkCircle" className="w-4 h-4" />
                  บันทึกการพิจารณาเคส (คำนวณคะแนนใหม่ทันที)
                </button>
              ` : html`<div className="text-sm text-slate-400 text-center py-12">เลือก Ticket ด้านซ้ายเพื่อพิจารณาเคส</div>`}
            </div>

            <!-- RIGHT: รายละเอียดและหลักฐาน + ไฟล์แนบ + ปุ่มดาวน์โหลด PDF / Excel -->
            <div id="dossier-evidence-right" className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
              ${selectedCase ? html`
                <div>
                  <div className="text-sm font-bold text-navy-900 mb-2">รายละเอียดและหลักฐาน · ${selectedCase.case_code}</div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1 leading-relaxed">
                    <div><span className="font-semibold text-slate-900">ผู้ร้อง:</span> ${selectedCase.complainant_name || "-"} (${selectedCase.complainant_phone || "-"})</div>
                    <div><span className="font-semibold text-slate-900">เลขบัตร ปชช.:</span> ${selectedCase.complainant_national_id || "-"}</div>
                    <div><span className="font-semibold text-slate-900">ที่อยู่ตามทะเบียนบ้าน:</span> ${selectedCase.complainant_address || "-"}</div>
                    ${selectedCase.complainant_work_address ? html`<div><span className="font-semibold text-slate-900">ที่อยู่ที่ทำงาน:</span> ${selectedCase.complainant_work_address}</div>` : null}
                    ${selectedCase.circumstance ? html`<div><span className="font-semibold text-slate-900">พฤติการณ์ที่ควรทราบ:</span> ${selectedCase.circumstance}</div>` : null}
                    ${selectedCase.prior_agencies ? html`<div><span className="font-semibold text-slate-900">หน่วยงานที่เคยร้องแล้ว:</span> ${selectedCase.prior_agencies} ${selectedCase.prior_stage ? `(${selectedCase.prior_stage})` : ""}</div>` : null}
                    ${selectedCase.signoff_name ? html`<div><span className="font-semibold text-slate-900">ลงนามรับรอง:</span> ${selectedCase.signoff_name} (${selectedCase.signoff_timestamp || "-"})</div>` : null}
                    <div className="pt-1 border-t border-slate-200 mt-1"><span className="font-semibold text-slate-900">รายละเอียด:</span> ${selectedCase.description || "-"}</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-800">ไฟล์หลักฐานแนบ (${(selectedCase.files || []).length})</div>
                  ${(selectedCase.files || []).length === 0
                    ? html`<div className="text-xs text-slate-400">ไม่มีไฟล์แนบ</div>`
                    : selectedCase.files.map(f => html`
                      <div key=${f.id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-800 truncate">${f.original_name}</div>
                          <div className="text-[11px] text-slate-500">${f.checklist_item || "หลักฐาน"}</div>
                        </div>
                        <button
                          type="button"
                          onClick=${() => setPreviewFile(f)}
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                        >
                          <${Icon} name="eye" className="w-3.5 h-3.5" />
                          เปิดดู
                        </button>
                      </div>
                    `)}
                </div>
              ` : html`<div className="text-xs text-slate-400">เลือกคำร้องด้านซ้ายเพื่อดูหลักฐาน</div>`}

              <div className="border-t border-slate-200 pt-4 space-y-2">
                <a
                  href=${`/api/officer/companies/${op.id}/bundle?token=${encodeURIComponent(token)}`}
                  target="_blank"
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition"
                >
                  <${Icon} name="fileDown" className="w-4 h-4" />
                  ดาวน์โหลดแฟ้มหลักฐานรวม (PDF)
                </a>
                <a
                  href=${`/api/officer/companies/${op.id}/export-excel?token=${encodeURIComponent(token)}`}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition"
                >
                  <${Icon} name="fileSpreadsheet" className="w-4 h-4" />
                  ดาวน์โหลดข้อมูลรายบริษัท (Excel .xlsx)
                </a>
                <button type="button" onClick=${() => triggerAction(op.id, "request_docs")} className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold">
                  <${Icon} name="mail" className="w-4 h-4" /> ขอเอกสารจากบริษัท
                </button>
                <button type="button" onClick=${() => triggerAction(op.id, "record_no_show")} className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-red-300 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold">
                  <${Icon} name="alertTriangle" className="w-4 h-4" /> บันทึกไม่มาชี้แจง (ปัจจุบัน ${op.no_show_count} ครั้ง)
                </button>
                <button type="button" onClick=${() => triggerAction(op.id, "forward_legal")} className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold">
                  <${Icon} name="scale" className="w-4 h-4" /> ส่งต่อตำรวจ / อัยการ
                </button>
                <button type="button" onClick=${() => triggerAction(op.id, "record_measure")} className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold">
                  <${Icon} name="clipboardList" className="w-4 h-4" /> บันทึกมาตรการกำกับดูแล
                </button>
              </div>
            </div>
          </div>

          ${previewFile ? html`
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4" onClick=${() => setPreviewFile(null)}>
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden" onClick=${e => e.stopPropagation()}>
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
                  <div className="font-bold text-sm text-slate-900 truncate">One-Click Evidence Viewer · ${previewFile.original_name}</div>
                  <button onClick=${() => setPreviewFile(null)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500">
                    <${Icon} name="x" className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-5 text-center max-h-[75vh] overflow-auto">
                  ${(previewFile.mime_type || "").startsWith("image/") || /\.(png|jpe?g|gif|webp|svg)$/i.test(previewFile.url)
                    ? html`<img src=${previewFile.url} alt=${previewFile.original_name} className="max-w-full mx-auto rounded-lg border border-slate-200" />`
                    : (previewFile.mime_type || "").startsWith("audio/") || /\.(mp3|wav|m4a|ogg)$/i.test(previewFile.url)
                      ? html`<audio controls src=${previewFile.url} className="w-full" />`
                      : (previewFile.mime_type === "application/pdf" || /\.pdf$/i.test(previewFile.url))
                        ? html`<iframe src=${previewFile.url} className="w-full h-96 rounded-lg border border-slate-200" />`
                        : html`<div className="py-10 text-sm text-slate-500">ไม่สามารถแสดงตัวอย่างไฟล์ประเภทนี้ได้โดยตรง</div>`}
                  <div className="mt-4 flex justify-end gap-2">
                    <a href=${previewFile.url} target="_blank" download className="px-4 py-2 rounded-lg bg-brand-600 text-white text-xs font-semibold">ดาวน์โหลดไฟล์ต้นฉบับ</a>
                    <button onClick=${() => setPreviewFile(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700">ปิด</button>
                  </div>
                </div>
              </div>
            </div>
          ` : null}
        </div>
      `;
    }

    // ==================== 3. REGULATOR DASHBOARD LIST VIEW (EXECUTIVE COMMAND CENTER) ====================
    const summary = dashData?.summary || { red: 0, yellow: 0, green: 0, total_complaints: 0, new_alert_companies: 0, review_due_soon_count: 0 };
    const redHeadline = dashData?.red_headline || [];
    const operators = dashData?.operators || [];
    const unassigned = dashData?.unassigned_complaints || [];

    return html`
      <div className="space-y-6">
        <!-- Dark-Navy Executive Command Center Hero & Glass KPI Strip -->
        <div className="exec-command-bar rounded-3xl p-6 sm:p-7 text-white shadow-lg space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img src="/feature-dashboard.jpg" alt="Regulator Dashboard" className="hidden sm:block w-20 h-20 rounded-2xl object-cover border border-white/25 shadow-md shrink-0 bg-white" />
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/15 border border-white/20 text-xs font-semibold text-blue-100 mb-1.5">
                  <${Icon} name="shield" className="w-3.5 h-3.5 text-amber-300" />
                  Executive Command Center · ใช้ภายใน สศค. เท่านั้น
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">ศูนย์เฝ้าระวังผู้ประกอบการพิโกไฟแนนซ์</h1>
                <p className="text-sm text-blue-100 mt-1">
                  ติดตามผู้ประกอบการ 1,200+ รายทั่วประเทศ · คะแนนความเสี่ยง 0–100 ถ่วงความรุนแรง + Hard Trigger
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 text-xs font-semibold">
                <${Icon} name="userCheck" className="w-4 h-4 text-sky-300" />
                ${user.name}
              </span>
              <button onClick=${loadDashboard} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-navy-900 hover:bg-blue-50 text-xs font-bold transition">
                <${Icon} name="refreshCw" className="w-4 h-4" /> รีเฟรชข้อมูล
              </button>
              <button onClick=${handleLogout} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-300/40 text-red-100 text-xs font-bold transition">
                <${Icon} name="logOut" className="w-4 h-4" /> ออกจากระบบ
              </button>
            </div>
          </div>

          <!-- Alert Pills Strip -->
          <div className="flex flex-wrap items-center gap-2.5">
            <span id="officer-new-cases-badge" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/25 border border-red-400/50 text-white text-sm font-bold">
              <${Icon} name="bellRing" className="w-4 h-4 text-red-300" />
              เคสใหม่รอคัดกรอง: ${summary.new_alert_companies || 0} บริษัท
            </span>
            <span id="officer-review-due-badge" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/25 border border-amber-300/50 text-amber-100 text-sm font-bold">
              <${Icon} name="calendarClock" className="w-4 h-4 text-amber-300" />
              ใกล้ทบทวนใบอนุญาต: ${summary.review_due_soon_count || 0} บริษัท
            </span>
            <span id="kpi-complaints-badge" className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-blue-100 text-sm font-semibold">
              ${summary.total_complaints} เคสในระบบทั้งหมด
            </span>
          </div>

          <!-- 3-Color Executive Glass KPI Cards (NO White Status) -->
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="exec-kpi-card p-5 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-red-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-500 ring-4 ring-red-500/30"></span>
                  แดง (≥ 60 / Hard Trigger)
                </div>
                <div id="kpi-red" className="text-4xl font-extrabold text-white mt-1.5">${summary.red}</div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-500 text-white">ตรวจสอบด่วน</span>
            </div>
            <div className="exec-kpi-card p-5 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-amber-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-amber-400 ring-4 ring-amber-400/30"></span>
                  เหลือง (30–59)
                </div>
                <div id="kpi-yellow" className="text-4xl font-extrabold text-white mt-1.5">${summary.yellow}</div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-400 text-slate-900">ขอเอกสารเพิ่ม</span>
            </div>
            <div className="exec-kpi-card p-5 flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-emerald-200 flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-400 ring-4 ring-emerald-400/30"></span>
                  ${"เขียว (< 30)"}
                </div>
                <div id="kpi-green" className="text-4xl font-extrabold text-white mt-1.5">${summary.green}</div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500 text-white">เฝ้าระวังปกติ</span>
            </div>
          </div>
        </div>

        <!-- Critical Red Headline Banner -->
        <div className="rounded-2xl bg-gradient-to-r from-red-700 via-red-600 to-rose-600 p-5 text-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div className="font-bold text-base sm:text-lg flex items-center gap-2">
              <${Icon} name="alertOctagon" className="w-5 h-5" />
              แดง · วิกฤตต้องดำเนินการทันที (Critical Red Headline Banner)
            </div>
            <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-semibold">
              พบ ${summary.red} ราย (แสดง 3 รายวิกฤตบนสุด)
            </span>
          </div>
          <div className="grid md:grid-cols-3 gap-3.5">
            ${redHeadline.length === 0
              ? html`<div className="col-span-3 text-sm opacity-90">ขณะนี้ไม่มีผู้ประกอบการสถานะไฟแดง</div>`
              : redHeadline.slice(0, 3).map(op => html`
                <div
                  key=${op.id}
                  onClick=${() => openDossier(op.id)}
                  className="bg-white text-slate-900 rounded-2xl p-4 cursor-pointer hover:-translate-y-0.5 transition shadow-md"
                >
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <span className="w-3 h-3 rounded-full bg-red-600 shrink-0"></span>
                    <span className="font-bold text-base">${op.name}</span>
                    ${op.has_new_case ? html`<span className="badge-new-alert" title=${`มีเคสร้องเรียนใหม่รอคัดกรอง ${op.new_case_count} เคส`}>NEW</span>` : null}
                  </div>
                  <div className="text-sm text-slate-600">
                    คะแนน <b>${op.total_score}</b> · เคสที่ยืนยัน <b>${op.verified_count}</b> · จังหวัด${op.province_name}
                  </div>
                  <div className="text-xs text-red-700 font-semibold mt-2 flex items-center gap-1.5">
                    <${Icon} name="alertTriangle" className="w-4 h-4 shrink-0" />
                    <span className="truncate">${op.hard_triggers.length ? op.hard_triggers[0] : `ประเด็นหลัก: ${op.top_issue}`}</span>
                  </div>
                </div>
              `)}
          </div>
        </div>

        <!-- Filters & Operator Registry Table -->
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="grid md:grid-cols-4 gap-3 mb-4">
            <div className="relative">
              <input
                id="off-search"
                value=${q}
                onInput=${e => setQ(e.target.value)}
                placeholder="ค้นหาชื่อบริษัท / จังหวัด / เลขที่ใบอนุญาต..."
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <span className="absolute left-3 top-2.5 text-slate-400"><${Icon} name="search" className="w-4 h-4" /></span>
            </div>
            <select id="off-province" value=${provinceId} onChange=${e => setProvinceId(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
              <option value="all">ทุกจังหวัด (77 จังหวัด)</option>
              ${sortedProvs.map(p => html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}
            </select>
            <select id="off-risk" value=${riskLevel} onChange=${e => setRiskLevel(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
              <option value="all">ทุกสถานะไฟ</option>
              <option value="red">แดง (วิกฤต)</option>
              <option value="yellow">เหลือง (เฝ้าระวัง)</option>
              <option value="green">เขียว (ปกติ)</option>
            </select>
            <select id="off-issue" value=${issueType} onChange=${e => setIssueType(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
              <option value="all">ทุกประเด็นร้องเรียน</option>
              ${(issues || []).map(i => html`<option key=${i.id} value=${i.id}>${i.label}</option>`)}
            </select>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="py-3 px-4">ผู้ประกอบการ</th>
                  <th className="py-3 px-3">จังหวัด</th>
                  <th className="py-3 px-3">ประเภท</th>
                  <th className="py-3 px-3">คะแนน (0–100)</th>
                  <th className="py-3 px-3">เคส 90 วัน</th>
                  <th className="py-3 px-3">สถานะ</th>
                  <th className="py-3 px-3">ทบทวนใบอนุญาตประจำปี</th>
                  <th className="py-3 px-4">หลักฐาน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                ${loadingDash && !operators.length
                  ? html`<tr><td colSpan="8" className="py-10 text-center text-slate-400">กำลังโหลดข้อมูล...</td></tr>`
                  : operators.length === 0
                    ? html`<tr><td colSpan="8" className="py-10 text-center text-slate-400">ไม่พบผู้ประกอบการตามเงื่อนไขที่กรอง</td></tr>`
                    : operators.map(op => {
                      const rs = RISK_STYLE[op.risk_level] || RISK_STYLE.green;
                      return html`
                        <tr key=${op.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-4">
                            <div className="flex items-start gap-2.5">
                              <span className=${`w-3 h-3 rounded-full mt-1 shrink-0 ${rs.dot}`}></span>
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-semibold text-slate-900">${op.name}</span>
                                  ${op.has_new_case ? html`<span className="badge-new-alert" title=${`มีเคสร้องเรียนใหม่รอคัดกรอง ${op.new_case_count} เคส`}>NEW</span>` : null}
                                </div>
                                <div className="text-xs text-slate-500">
                                  ${op.license_no}
                                  ${op.has_new_case ? html` · <span className="text-red-600 font-semibold">มีเคสใหม่ ${op.new_case_count} เคส</span>` : null}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-700">${op.province_name}</td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 border border-brand-100 text-xs font-medium">${op.license_type}</span>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900">${op.total_score}</div>
                            ${op.hard_triggers.length ? html`<div className="text-[11px] text-red-600 font-semibold">Hard Trigger</div>` : null}
                          </td>
                          <td className="py-3 px-3 font-semibold text-slate-800">${op.case_count_90d}</td>
                          <td className="py-3 px-3">
                            <span className=${`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${rs.badge}`}>${op.risk_label}</span>
                          </td>
                          <td className="py-3 px-3">
                            <div className=${`text-[11px] mb-1 ${op.review_due_soon ? "text-amber-700 font-bold" : "text-slate-500"}`}>
                              ครบกำหนด: ${op.annual_review_due_date || "-"}
                            </div>
                            <button
                              type="button"
                              onClick=${() => setReviewModal(op)}
                              className=${`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${op.review_due_soon ? "bg-amber-50 border-amber-400 text-amber-800 hover:bg-amber-100" : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50"}`}
                            >
                              <${Icon} name="bell" className="w-3.5 h-3.5" />
                              ${op.review_due_soon ? `แจ้งเตือนทบทวน (อีก ${op.days_until_review} วัน)` : "แจ้งเตือนทบทวนใบอนุญาต"}
                            </button>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <button
                                type="button"
                                onClick=${() => openDossier(op.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                              >
                                <${Icon} name="folderOpen" className="w-3.5 h-3.5" /> ดูหลักฐาน
                              </button>
                              <a
                                href=${`/api/officer/companies/${op.id}/export-excel?token=${encodeURIComponent(token)}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-600 text-emerald-700 hover:bg-emerald-50 text-xs font-semibold"
                              >
                                <${Icon} name="fileSpreadsheet" className="w-3.5 h-3.5" /> Excel
                              </a>
                            </div>
                          </td>
                        </tr>
                      `;
                    })}
              </tbody>
            </table>
          </div>

          ${unassigned.length > 0 ? html`
            <div className="mt-5 pt-4 border-t border-slate-200">
              <h3 className="text-sm font-bold text-red-700 mb-2 flex items-center gap-1.5">
                <${Icon} name="alertTriangle" className="w-4 h-4" />
                คำร้องเรียนกรณีแอบอ้าง / ไม่พบในทะเบียนใบอนุญาต (${unassigned.length})
              </h3>
              <div className="space-y-2">
                ${unassigned.map(c => html`
                  <div key=${c.id} className="flex items-center justify-between gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs">
                    <div><b>${c.case_code}</b> · ${c.operator_name_input} (จังหวัด${c.province_name}) · ประเด็น: ${c.issue_label}</div>
                    <button onClick=${() => onOpenCase(c.case_code)} className="px-2.5 py-1 rounded-md bg-white border border-red-200 text-red-700 font-semibold">ดูเคส</button>
                  </div>
                `)}
              </div>
            </div>
          ` : null}
        </div>

        <!-- Annual License Review Alert Modal -->
        ${reviewModal ? html`
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4" onClick=${() => setReviewModal(null)}>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden" onClick=${e => e.stopPropagation()}>
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
                <h3 className="font-bold text-slate-900 flex items-center gap-2 text-base">
                  <${Icon} name="calendarClock" className="w-5 h-5 text-amber-600" />
                  แจ้งเตือนมาตรการทบทวนใบอนุญาตประจำปี
                </h3>
                <button onClick=${() => setReviewModal(null)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500">
                  <${Icon} name="x" className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4 text-sm">
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="font-bold text-base text-amber-900">${reviewModal.name}</div>
                  <div className="text-xs text-amber-800 mt-1">
                    เลขที่ใบอนุญาต: <b>${reviewModal.license_no}</b> · กำหนดครบรอบทบทวน: <b>${reviewModal.annual_review_due_date}</b>
                  </div>
                  <div className="mt-2">
                    <span className=${`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold border ${reviewModal.review_due_soon ? "bg-amber-100 border-amber-400 text-amber-900" : "bg-brand-50 border-brand-200 text-brand-700"}`}>
                      ${reviewModal.review_due_soon ? `ใกล้ครบกำหนดทบทวน (อีก ${reviewModal.days_until_review} วัน)` : `รอบทบทวนปกติ (อีก ${reviewModal.days_until_review} วัน)`}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="font-bold text-slate-900 text-xs mb-2">รายการตรวจสอบตามมาตรการทบทวนใบอนุญาตประจำปี สศค.</div>
                  <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-5">
                    <li>ตรวจสอบทุนจดทะเบียนที่ชำระแล้วและการดำรงคุณสมบัติกรรมการ/ผู้ถือหุ้น</li>
                    <li>ตรวจสอบประวัติการส่งรายงาน e-Report และข้อมูลสินเชื่อประจำเดือนครบถ้วน</li>
                    <li>ตรวจสอบสถิติเรื่องร้องเรียนย้อนหลัง 12 เดือน และผลการแก้ไขข้อร้องเรียน</li>
                    <li>ตรวจสอบการปล่อยสินเชื่อให้อยู่ในเขตจังหวัดและเพดานดอกเบี้ยตามประกาศ กค.</li>
                  </ul>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button onClick=${() => setReviewModal(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700">ปิด</button>
                  <button
                    onClick=${() => { const id = reviewModal.id; setReviewModal(null); triggerAction(id, "license_review_alert"); }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                  >
                    <${Icon} name="send" className="w-3.5 h-3.5" />
                    ส่งแจ้งเตือนมาตรการทบทวนใบอนุญาตทันที
                  </button>
                </div>
              </div>
            </div>
          </div>
        ` : null}
      </div>
    `;
  };
})();
