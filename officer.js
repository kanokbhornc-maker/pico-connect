(() => {
  const { useState, useEffect, useMemo } = React;
  const html = htm.bind(React.createElement);

  function formatCountdown(sec) {
    if (sec === undefined || sec === null) return "-";
    if (sec <= 0) return "เกินกำหนด SLA";
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const pad = n => String(n).padStart(2, "0");
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  window.OfficerDashboard = function OfficerDashboard({ meta, showToast, onRefreshMeta }) {
    const { Icon } = window.PicoUI;
    const { LEVEL_STYLE, CAP_LABELS, FACTOR_TH } = window.PicoStyles;

    const [authedName, setAuthedName] = useState(() => sessionStorage.getItem("pico_triage_officer") || "");
    const [username, setUsername] = useState("officer");
    const [password, setPassword] = useState("fpo1359");
    const [loginErr, setLoginErr] = useState("");

    const [loading, setLoading] = useState(false);
    const [dash, setDash] = useState(null);
    const [viewMode, setViewMode] = useState("cases"); // "cases" (Case Management) | "registry" (ทะเบียนผู้ประกอบการ)
    const [statsModalOpen, setStatsModalOpen] = useState(false);
    const [levelFilter, setLevelFilter] = useState("ALL");
    const [searchQ, setSearchQ] = useState("");
    const [selectedId, setSelectedId] = useState(null);
    const [detail, setDetail] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);

    // Live ticker for SLA countdowns (ticks every second)
    const [tick, setTick] = useState(0);
    useEffect(() => {
      const iv = setInterval(() => setTick(t => t + 1), 1000);
      return () => clearInterval(iv);
    }, []);

    // Escalation simulator target operator
    const [escOpId, setEscOpId] = useState("");
    const [simBusy, setSimBusy] = useState(false);

    // Human-in-the-Loop form state
    const [overrideLevel, setOverrideLevel] = useState("RED");
    const [reviewReason, setReviewReason] = useState("");
    const [y06Flag, setY06Flag] = useState(false);
    const [savingReview, setSavingReview] = useState(false);

    // Dispatch letter refs map
    const [letterRefs, setLetterRefs] = useState({});
    // Reply to citizen
    const [replyMsg, setReplyMsg] = useState("");

    const loadDashboard = async (lvl = levelFilter, q = searchQ, preserveId = true) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (lvl && lvl !== "ALL") params.set("level", lvl);
        if (q.trim()) params.set("q", q.trim());
        const res = await fetch(`/api/officer/dashboard?${params.toString()}`);
        const json = await res.json();
        setDash(json);
        if (!escOpId && json.operators?.length) {
          setEscOpId(String(json.operators[0].id));
        }
        if (json.complaints?.length) {
          const exists = preserveId && json.complaints.some(c => c.id === selectedId);
          const nextId = exists ? selectedId : json.complaints[0].id;
          setSelectedId(nextId);
          loadDetail(nextId);
        } else {
          setSelectedId(null);
          setDetail(null);
        }
      } catch (e) {
        showToast("โหลด Dashboard ไม่สำเร็จ: " + e.message, "error");
      } finally {
        setLoading(false);
      }
    };

    const loadDetail = async (id) => {
      if (!id) return;
      setDetailLoading(true);
      try {
        const res = await fetch(`/api/officer/complaints/${id}`);
        const json = await res.json();
        if (res.ok && json.complaint) {
          setDetail(json.complaint);
          setOverrideLevel(json.complaint.final_level);
          setY06Flag(Boolean(json.complaint.y06_flagged));
          setReviewReason("");
        }
      } finally {
        setDetailLoading(false);
      }
    };

    useEffect(() => {
      if (authedName) loadDashboard("ALL", "", false);
    }, [authedName]);

    const doLogin = async (demo = false) => {
      setLoginErr("");
      try {
        const res = await fetch("/api/officer/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(demo ? { demo: true } : { username, password }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "เข้าสู่ระบบไม่สำเร็จ");
        sessionStorage.setItem("pico_triage_officer", json.name);
        setAuthedName(json.name);
      } catch (e) {
        setLoginErr(e.message);
      }
    };

    const doLogout = () => {
      sessionStorage.removeItem("pico_triage_officer");
      setAuthedName("");
      setDash(null);
      setDetail(null);
    };

    const triggerEscalationSim = async (rule, channel = "A_ENOTICE") => {
      setSimBusy(true);
      try {
        const targetOp = rule === "ESC-02"
          ? (dash?.operators?.find(o => o.code === "PICO-50-004")?.id || escOpId)
          : escOpId;
        const res = await fetch("/api/officer/simulate-escalation", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rule,
            operator_id: targetOp ? Number(targetOp) : undefined,
            complaint_id: rule === "ESC-03" ? selectedId : undefined,
            notice_channel: channel,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "จำลอง Auto-Escalation ไม่สำเร็จ");
        showToast(json.message);
        await loadDashboard(levelFilter, searchQ, true);
        if (onRefreshMeta) onRefreshMeta();
      } catch (e) {
        showToast(e.message, "error");
      } finally {
        setSimBusy(false);
      }
    };

    const handleResetDb = async () => {
      if (!confirm("ยืนยันรีเซ็ตฐานข้อมูลจำลอง (Mock DB) กลับเป็นค่าเริ่มต้น?")) return;
      try {
        const res = await fetch("/api/officer/reset-db", { method: "POST" });
        const json = await res.json();
        showToast(json.message || "รีเซ็ตฐานข้อมูลสำเร็จ");
        setLevelFilter("ALL");
        setSearchQ("");
        await loadDashboard("ALL", "", false);
        if (onRefreshMeta) onRefreshMeta();
      } catch (e) {
        showToast(e.message, "error");
      }
    };

    const submitHumanReview = async (mode) => {
      if (!detail) return;
      if (mode === "OVERRIDE" && !reviewReason.trim()) {
        showToast("กรุณาระบุเหตุผลประกอบการปรับระดับสี (บังคับสำหรับ Audit Log)", "error");
        return;
      }
      setSavingReview(true);
      try {
        const res = await fetch(`/api/officer/complaints/${detail.id}/review`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode,
            new_level: mode === "OVERRIDE" ? overrideLevel : detail.final_level,
            reason: reviewReason.trim(),
            actor_name: authedName,
            y06_flagged: y06Flag,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "บันทึกผลการตรวจสอบไม่สำเร็จ");
        setDetail(json.complaint);
        setReviewReason("");
        showToast(mode === "OVERRIDE" ? `ปรับระดับสีเป็น ${overrideLevel} พร้อมบันทึก Audit Log แล้ว` : "ยืนยันระดับสีและบันทึก Audit Log แล้ว");
        await loadDashboard(levelFilter, searchQ, true);
      } catch (e) {
        showToast(e.message, "error");
      } finally {
        setSavingReview(false);
      }
    };

    const handleDispatchAgency = async (agencyName) => {
      if (!detail) return;
      const refNo = (letterRefs[agencyName] || `กค 1004/${String(detail.id).padStart(3, "0")}/2570`).trim();
      try {
        const res = await fetch(`/api/officer/complaints/${detail.id}/dispatch`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            agency_name: agencyName,
            letter_ref: refNo,
            actor_name: authedName,
            status: "DISPATCHED",
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "บันทึกส่งต่อไม่สำเร็จ");
        setDetail(json.complaint);
        showToast(`บันทึก Phase 1 Manual Dispatch: ส่งต่อ ${agencyName} (${refNo}) แล้ว`);
        await loadDashboard(levelFilter, searchQ, true);
      } catch (e) {
        showToast(e.message, "error");
      }
    };

    const handleSendReply = async (e) => {
      e.preventDefault();
      if (!detail || !replyMsg.trim()) return;
      try {
        const res = await fetch(`/api/officer/complaints/${detail.id}/reply`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: replyMsg.trim(), actor_name: authedName }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "บันทึกข้อความไม่สำเร็จ");
        setDetail(json.complaint);
        setReplyMsg("");
        showToast("บันทึกข้อความตอบกลับผู้ร้องเรียนแล้ว (ตรวจสอบได้ผ่าน Tracking ID)");
      } catch (e) {
        showToast(e.message, "error");
      }
    };

    // ==================== LOGIN GATE ====================
    if (!authedName) {
      return html`
        <div className="max-w-md mx-auto px-4 py-12">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-7 space-y-5">
            <div className="text-center space-y-2">
              <img src="/mof-seal.svg" alt="ตรากระทรวงการคลัง" className="w-16 h-16 mx-auto" />
              <h2 className="text-xl font-extrabold text-navy-900">เข้าสู่ระบบเจ้าหน้าที่ สศค.</h2>
              <p className="text-xs text-slate-600">Pico Finance Supervisory & Complaint Management System</p>
            </div>
            <form onSubmit=${e => { e.preventDefault(); doLogin(false); }} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ชื่อผู้ใช้งาน</label>
                <input id="officer-login-user" type="text" value=${username} onInput=${e => setUsername(e.target.value)} className="w-full min-h-[46px] rounded-xl border-2 border-slate-300 px-3.5 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">รหัสผ่าน</label>
                <input id="officer-login-pass" type="password" value=${password} onInput=${e => setPassword(e.target.value)} className="w-full min-h-[46px] rounded-xl border-2 border-slate-300 px-3.5 text-sm" />
              </div>
              ${loginErr && html`<div className="rounded-xl bg-red-50 border border-red-200 text-red-700 p-2.5 text-xs font-bold">${loginErr}</div>`}
              <button id="officer-login-btn" type="submit" className="w-full min-h-[48px] rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold">
                เข้าสู่ระบบเจ้าหน้าที่
              </button>
              <button id="officer-demo-login-btn" type="button" onClick=${() => doLogin(true)} className="w-full min-h-[44px] rounded-xl bg-navy-900 hover:bg-slate-800 text-white font-bold text-sm">
                เข้าสู่ระบบทดสอบทันที (Demo Mode)
              </button>
              <div className="text-[11px] text-center text-slate-500">บัญชีทดสอบ: <b>officer</b> / <b>fpo1359</b></div>
            </form>
          </div>
        </div>
      `;
    }

    const sum = dash?.summary || { BLACK: 0, RED: 0, YELLOW: 0, GREEN: 0, total: 0, escalated: 0, needs_evidence: 0 };

    return html`
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 space-y-5">
        <!-- EXECUTIVE COMMAND BAR + 4-COLOR KPI CARDS -->
        <section className="exec-command-bar rounded-3xl text-white p-5 sm:p-6 shadow-xl space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold text-blue-200">
                <${Icon} name="shieldCheck" className="w-3.5 h-3.5" />
                ศูนย์ควบคุมและติดตามข้อร้องเรียนสินเชื่อพิโกไฟแนนซ์ · สศค.
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold">Pico Finance Supervisory & Complaint Management System</h1>
              <p className="text-xs sm:text-sm text-blue-100">ผู้ใช้งาน: <b>${authedName}</b> · ทั้งหมด ${sum.total} เคส · ยกระดับอัตโนมัติ: ${sum.escalated} เคส · รอหลักฐานเพิ่ม: ${sum.needs_evidence} เคส</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button onClick=${() => loadDashboard(levelFilter, searchQ, true)} className="px-3.5 py-2 rounded-xl bg-white text-navy-900 font-bold text-xs hover:bg-blue-50">
                รีเฟรชข้อมูล
              </button>
              <button id="btn-reset-mock-db" onClick=${handleResetDb} className="px-3.5 py-2 rounded-xl bg-amber-500/20 border border-amber-300/40 text-amber-200 font-bold text-xs hover:bg-amber-500/30">
                รีเซ็ต Mock DB
              </button>
              <button onClick=${doLogout} className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 text-white font-bold text-xs hover:bg-white/20">
                ออกจากระบบ
              </button>
            </div>
          </div>

          <!-- 4-COLOR SUMMARY CARDS (Clickable Filters) -->
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            ${[
              { key: "BLACK", title: "⚫ นอกระบบ (U01)", count: sum.BLACK, sub: "ส่งตำรวจ/บช.สอท. ทันที", ring: "ring-slate-300 bg-slate-900/80 border-slate-500" },
              { key: "RED", title: "🔴 แดง (R01–R10 / ESC)", count: sum.RED, sub: "แจ้งเตือนด่วน 24 ชม.", ring: "ring-red-400 bg-red-600/25 border-red-400/50" },
              { key: "YELLOW", title: "🟡 เหลือง (Y01–Y06)", count: sum.YELLOW, sub: "เรียกชี้แจงใน 15 วัน", ring: "ring-amber-300 bg-amber-500/25 border-amber-300/50" },
              { key: "GREEN", title: "🟢 เขียว (G01–G02)", count: sum.GREEN, sub: "แจ้งปรับปรุง 7 วันทำการ", ring: "ring-emerald-300 bg-emerald-500/25 border-emerald-300/50" },
              { key: "ESCALATED", title: "⚡ ยกระดับ (ESC)", count: sum.escalated, sub: "Auto-Escalation ชั้นที่ 2", ring: "ring-fuchsia-300 bg-purple-600/25 border-purple-300/50" },
            ].map(card => {
              const active = levelFilter === card.key;
              return html`
                <button
                  key=${card.key}
                  id=${`kpi-filter-${card.key}`}
                  type="button"
                  onClick=${() => {
                    const next = active ? "ALL" : card.key;
                    setLevelFilter(next);
                    loadDashboard(next, searchQ, false);
                  }}
                  className=${`text-left rounded-2xl border p-4 transition ${card.ring} ${active ? "ring-2 scale-[1.02]" : "hover:bg-white/15"}`}
                >
                  <div className="text-xs font-bold text-white/95">${card.title}</div>
                  <div className="text-3xl font-extrabold mt-1">${card.count}</div>
                  <div className="text-[11px] text-white/80 mt-0.5">${card.sub}</div>
                </button>
              `;
            })}
          </div>
        </section>

        <!-- 2-MODE OFFICER WORKSPACE SWITCHER -->
        <div className="flex flex-wrap items-center gap-2 bg-white rounded-2xl border border-slate-200 p-2 shadow-xs">
          <button
            id="officer-subtab-cases"
            type="button"
            onClick=${() => setViewMode("cases")}
            className=${`px-4 py-2.5 rounded-xl text-sm font-extrabold transition ${viewMode === "cases" ? "bg-brand-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"}`}
          >
            Case Management (${sum.total})
          </button>
          <button
            id="officer-subtab-registry"
            type="button"
            onClick=${() => setViewMode("registry")}
            className=${`px-4 py-2.5 rounded-xl text-sm font-extrabold transition ${viewMode === "registry" ? "bg-brand-600 text-white shadow-xs" : "text-slate-600 hover:bg-slate-100"}`}
          >
            ทะเบียนผู้ประกอบการ (${Number(dash?.nationwide_total_operators || 1201).toLocaleString("th-TH")} ราย)
          </button>
        </div>

        ${viewMode === "registry" && html`
          <!-- REGISTRY VIEW (ทะเบียนผู้ประกอบการ) -->
          <section className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-navy-900">ทะเบียนผู้ประกอบการ (${Number(dash?.nationwide_total_operators || 1201).toLocaleString("th-TH")} รายทั่วประเทศ)</h2>
                <p className="text-xs text-slate-600">แสดงรายชื่อผู้ประกอบการทั้งหมดในฐานข้อมูล พร้อมระดับสัญญาณไฟ ทบทวนใบอนุญาตประจำปี และส่งออกรายบริษัท</p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-800 font-bold">จดทะเบียนทั่วประเทศ: 1,201 ราย</span>
                <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-300 text-amber-900 font-bold">
                  ใกล้ทบทวนใบอนุญาต (≤60 วัน): ${(dash?.operators || []).filter(o => o.annual_review?.review_due_soon).length} ราย
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-slate-100 text-navy-900">
                    <th className="border-b border-slate-200 px-3 py-2.5">ชื่อบริษัท / เลขใบอนุญาต</th>
                    <th className="border-b border-slate-200 px-3 py-2.5">จังหวัดอนุญาต</th>
                    <th className="border-b border-slate-200 px-3 py-2.5 text-center">ระดับไฟ</th>
                    <th className="border-b border-slate-200 px-3 py-2.5">เคส / ESC</th>
                    <th className="border-b border-slate-200 px-3 py-2.5">ทบทวนใบอนุญาตประจำปี</th>
                    <th className="border-b border-slate-200 px-3 py-2.5 text-right">การจัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  ${(dash?.operators || []).map(op => {
                    const dotColor = {
                      BLACK: "bg-slate-900 ring-slate-300",
                      RED: "bg-red-600 ring-red-200",
                      YELLOW: "bg-amber-400 ring-amber-200",
                      GREEN: "bg-emerald-500 ring-emerald-200",
                      NONE: "bg-emerald-500 ring-emerald-200",
                    }[op.highest_level] || "bg-emerald-500 ring-emerald-200";
                    const dotTitle = {
                      BLACK: "นอกระบบ",
                      RED: "แดง",
                      YELLOW: "เหลือง",
                      GREEN: "เขียว",
                      NONE: "เขียว",
                    }[op.highest_level] || "เขียว";
                    const rev = op.annual_review || {};
                    return html`
                      <tr key=${op.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-3 py-3">
                          <div className="font-extrabold text-navy-900 flex flex-wrap items-center gap-1.5">
                            <span>${op.name}</span>
                            ${op.new_count > 0 && html`<span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold">NEW</span>`}
                          </div>
                          <div className="text-xs text-slate-500">${op.license_no} · ${op.license_type === "pico_plus" ? "พิโกพลัส" : "พิโกไฟแนนซ์"}</div>
                        </td>
                        <td className="px-3 py-3 font-semibold text-slate-700">${op.province_name}</td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className=${`inline-block w-4 h-4 rounded-full ring-4 ${dotColor}`}
                            title=${dotTitle}
                            aria-label=${dotTitle}
                          ></span>
                        </td>
                        <td className="px-3 py-3">
                          <span className="font-bold text-navy-900">${op.case_count || 0} เคส</span>
                          ${op.escalated_count > 0 && html`<span className="ml-1.5 px-2 py-0.5 rounded bg-red-100 text-red-800 text-[11px] font-bold">⚡ ESC ${op.escalated_count}</span>`}
                        </td>
                        <td className="px-3 py-3 text-xs">
                          <div className="font-semibold text-slate-800">${rev.next_review_date || "-"}</div>
                          ${rev.review_due_soon ? html`
                            <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">ใกล้ครบกำหนด (เหลือ ${rev.days_until_review} วัน)</span>
                          ` : html`
                            <span className="text-slate-500 text-[11px]">เหลือ ${rev.days_until_review ?? "-"} วัน</span>
                          `}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <div className="inline-flex flex-wrap justify-end gap-1.5">
                            <button
                              type="button"
                              onClick=${() => {
                                setSearchQ(op.name);
                                setLevelFilter("ALL");
                                setViewMode("cases");
                                loadDashboard("ALL", op.name, false);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
                            >
                              เปิดคิวเคส
                            </button>
                            <a
                              href=${`/api/officer/operators/${op.id}/export-csv`}
                              className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold"
                            >
                              Excel/CSV
                            </a>
                          </div>
                        </td>
                      </tr>
                    `;
                  })}
                </tbody>
              </table>
            </div>
          </section>
        `}

        ${viewMode === "cases" && html`
          <!-- FRIENDLY AUTO-ESCALATION SIMULATOR (COLLAPSIBLE & EASY TO UNDERSTAND) -->
          <details className="rounded-2xl bg-white border border-indigo-200 p-4 shadow-xs">
            <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-2 text-sm font-extrabold text-navy-900">
              <span>ระบบยกระดับความเร่งด่วนอัตโนมัติ (กดเพื่อทดลองจำลองเงื่อนไขยกระดับ 🟡 → 🔴)</span>
              <span className="text-xs font-bold text-brand-700">เปิดแผงจำลองทดสอบ ▼</span>
            </summary>
            <div className="mt-3 pt-3 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-600 m-0">
                  <b>หลักการทำงานจริง:</b> ระบบจะยกระดับเคสสีเหลืองเป็นสีแดงให้อัตโนมัติเมื่อบริษัทเข้าเงื่อนไขด้านล่าง (เลือกบริษัทแล้วกดปุ่มเพื่อทดสอบดูผลจริงในตาราง)
                </p>
                <select
                  id="esc-operator-select"
                  value=${escOpId}
                  onChange=${e => setEscOpId(e.target.value)}
                  className="min-h-[38px] rounded-xl border border-slate-300 px-3 text-xs font-bold bg-slate-50"
                >
                  ${(dash?.operators || []).map(op => html`
                    <option key=${op.id} value=${op.id}>${op.name} (${op.province_name})</option>
                  `)}
                </select>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                <button id="sim-esc-01-btn" disabled=${simBusy} onClick=${() => triggerEscalationSim("ESC-01")} className="text-left p-2.5 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-900 text-xs disabled:opacity-50">
                  <div className="font-extrabold">ร้องเรียนซ้ำเรื่องเดิม (≥ 3 ราย / 30 วัน)</div>
                  <div className="text-[11px] text-red-700">จำลองมีผู้ร้องเรื่องเดิมซ้ำครบ 3 รายใน 1 เดือน</div>
                </button>
                <button id="sim-esc-02-btn" disabled=${simBusy} onClick=${() => triggerEscalationSim("ESC-02")} className="text-left p-2.5 rounded-xl bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-900 text-xs disabled:opacity-50">
                  <div className="font-extrabold">ทำผิดซ้ำหลังเคยได้รับเตือน (ใน 12 เดือน)</div>
                  <div className="text-[11px] text-orange-700">จำลองบริษัทเคยถูกสั่งแก้ไขแล้วยังทำผิดซ้ำ</div>
                </button>
                <button id="sim-esc-03a-btn" disabled=${simBusy} onClick=${() => triggerEscalationSim("ESC-03", "A_ENOTICE")} className="text-left p-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs disabled:opacity-50">
                  <div className="font-extrabold">ไม่ชี้แจงครบ 2 รอบ — e-Notice (7+3 วัน)</div>
                  <div className="text-[11px] text-amber-800">ส่งหนังสือออนไลน์ครบ 2 รอบแล้วไม่ชี้แจง (จบใน 15 วัน)</div>
                </button>
                <button id="sim-esc-03b-btn" disabled=${simBusy} onClick=${() => triggerEscalationSim("ESC-03", "B_POST")} className="text-left p-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs disabled:opacity-50">
                  <div className="font-extrabold">ไม่ชี้แจงครบ 2 รอบ — ไปรษณีย์ (10+5 วัน)</div>
                  <div className="text-[11px] text-amber-800">ส่งทางไปรษณีย์ครบ 2 รอบ + แจ้ง ปชช. วันที่ 12–13</div>
                </button>
                <button id="sim-esc-05-btn" disabled=${simBusy} onClick=${() => triggerEscalationSim("ESC-05")} className="text-left p-2.5 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-900 text-xs disabled:opacity-50">
                  <div className="font-extrabold">ร้องเรียนหลายประเด็นในบริษัทเดียว (≥ 3 ประเด็น)</div>
                  <div className="text-[11px] text-purple-700">จำลองพบร้องเรียนต่างประเด็น ≥ 3 เรื่องใน 60 วัน</div>
                </button>
              </div>
            </div>
          </details>

          <!-- MAIN WORKSPACE: QUEUE (LEFT) + CASE DOSSIER (RIGHT) -->
          <div className="grid lg:grid-cols-12 gap-5 items-start">
          <!-- LEFT: URGENT-FIRST CASE QUEUE -->
          <div className="lg:col-span-5 xl:col-span-4 space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value=${searchQ}
                onInput=${e => setSearchQ(e.target.value)}
                onKeyDown=${e => { if (e.key === "Enter") loadDashboard(levelFilter, searchQ, false); }}
                placeholder="ค้นหาเลขรับเรื่อง / บริษัท / รหัส..."
                className="flex-1 min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm"
              />
              <button onClick=${() => loadDashboard(levelFilter, searchQ, false)} className="px-4 rounded-xl bg-brand-600 text-white font-bold text-xs">ค้นหา</button>
            </div>

            ${levelFilter !== "ALL" && html`
              <div className="flex items-center justify-between text-xs bg-brand-50 border border-brand-200 rounded-xl px-3 py-1.5">
                <span>กำลังกรอง: <b>${levelFilter}</b> (${dash?.complaints?.length || 0} รายการ)</span>
                <button onClick=${() => { setLevelFilter("ALL"); loadDashboard("ALL", searchQ, false); }} className="text-brand-700 font-bold underline">แสดงทั้งหมด</button>
              </div>
            `}

            <div className="space-y-2.5 max-h-[78vh] overflow-y-auto pr-1">
              ${loading && html`<div className="p-6 text-center text-sm text-slate-500 font-bold">กำลังโหลดคิวเรื่องร้องเรียน...</div>`}
              ${!loading && (!dash?.complaints || dash.complaints.length === 0) && html`
                <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center text-sm text-slate-500">ไม่พบเคสที่ตรงกับตัวกรอง</div>
              `}
              ${(dash?.complaints || []).map(c => {
                const st = LEVEL_STYLE[c.final_level] || LEVEL_STYLE.GREEN;
                const active = selectedId === c.id;
                const redRem = (c.sla?.red_24h_remaining_sec || 0) - tick;
                const intakeRem = (c.sla?.intake_remaining_sec || 0) - tick;
                return html`
                  <button
                    key=${c.id}
                    type="button"
                    onClick=${() => { setSelectedId(c.id); loadDetail(c.id); }}
                    className=${`w-full text-left rounded-2xl border-2 p-3.5 transition bg-white ${active ? "border-brand-600 shadow-md ring-1 ring-brand-200" : "border-slate-200 hover:border-brand-300"}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-extrabold text-sm text-brand-700">${c.tracking_id}</div>
                      <span className=${`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold shrink-0 ${st.pill}`}>${st.label}</span>
                    </div>
                    <div className="font-bold text-sm text-navy-900 mt-1 truncate">${c.operator_name}</div>
                    <div className="text-xs text-slate-600 mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5">
                      <span>จ.${c.borrow_province_name}</span>
                      <span>· รหัส: <b>${(c.active_codes || []).join(", ")}</b></span>
                      ${c.officer_override && html`<span className="text-indigo-700 font-bold">· ปรับสีโดย จนท.</span>`}
                    </div>

                    ${(c.escalation_flags || []).length > 0 && html`
                      <div className="mt-2 space-y-1">
                        ${c.escalation_flags.map(ef => html`
                          <div key=${ef.rule} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-100 text-red-800 text-[11px] font-extrabold">
                            ⚡ ${ef.badge}
                          </div>
                        `)}
                      </div>
                    `}

                    <!-- SLA Countdown Strip -->
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1 text-[11px]">
                      ${c.final_level === "BLACK" || c.final_level === "RED" ? html`
                        <span className="font-extrabold text-red-700 sla-urgent-pulse flex items-center gap-1">
                          <${Icon} name="clock" className="w-3.5 h-3.5" />
                          แดง 24 ชม.: ${formatCountdown(redRem)}
                        </span>
                      ` : html`
                        <span className="font-semibold text-amber-800 flex items-center gap-1">
                          <${Icon} name="clock" className="w-3.5 h-3.5" />
                          ตรวจรับวันทำการถัดไป: ${formatCountdown(intakeRem)}
                        </span>
                      `}
                      <span className="text-slate-600 font-semibold">พ.ร.บ.อำนวยฯ เหลือ ${c.sla?.facil_15d_remaining_days ?? "-"} วัน</span>
                    </div>

                    ${c.evidence_tag === "รอขอหลักฐานเพิ่มเติม" && html`
                      <div className="mt-1.5 text-[11px] font-bold text-sky-700">📎 แท็ก: รอขอหลักฐานเพิ่มเติม (Soft Requirement)</div>
                    `}
                  </button>
                `;
              })}
            </div>
          </div>

          <!-- RIGHT: CASE DOSSIER, HUMAN-IN-THE-LOOP, DISPATCH & AUDIT LOG -->
          <div className="lg:col-span-7 xl:col-span-8">
            ${detailLoading && html`<div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-slate-500 font-bold">กำลังโหลดสำนวนคดี...</div>`}

            ${!detailLoading && !detail && html`
              <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center text-slate-500">เลือกเคสจากคิวด้านซ้ายเพื่อตรวจสอบสำนวนและจัดทำ Case Pack</div>
            `}

            ${!detailLoading && detail && (() => {
              const st = LEVEL_STYLE[detail.final_level] || LEVEL_STYLE.GREEN;
              const ff = detail.triage?.five_factor_assessment || {};
              const redRem = (detail.sla?.red_24h_remaining_sec || 0) - tick;
              return html`
                <div className="space-y-4">
                  <!-- Dossier Header Card -->
                  <div className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span id="dossier-tracking-id" className="text-xl font-extrabold text-brand-700">${detail.tracking_id}</span>
                          <span className=${`px-3 py-1 rounded-full text-xs font-extrabold ${st.pill}`}>${st.label}</span>
                          ${detail.officer_override && html`<span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-bold">ปรับระดับโดยเจ้าหน้าที่</span>`}
                        </div>
                        <h2 className="text-lg font-extrabold text-navy-900 mt-1">${detail.operator_name}</h2>
                        <div className="text-xs text-slate-600">
                          ใบอนุญาต: <b>${detail.license_no}</b> · เขตอนุญาต: <b>${detail.authorized_province_name}</b> · ผู้กู้ทำสัญญาที่: <b>${detail.borrow_province_name}</b> ${detail.is_in_province ? "" : html`<span className="text-red-600 font-extrabold">(นอกเขต R01!)</span>`}
                        </div>
                      </div>
                      <div className="text-right text-xs space-y-1">
                        <div className="font-bold text-navy-900">SLA 24 ชม.: <span className="text-red-600">${formatCountdown(redRem)}</span></div>
                        <div className="text-slate-600">พ.ร.บ.อำนวยฯ 15 วัน: ครบ <b>${detail.sla?.facil_15d_due_display}</b></div>
                        ${detail.sla?.notify_citizen_day_12_13 && html`
                          <div className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold">แจ้งเตือนความคืบหน้า ปชช. (วันที่ 12–13)</div>
                        `}
                      </div>
                    </div>

                    ${(detail.escalation_flags || []).length > 0 && html`
                      <div className="rounded-xl bg-red-50 border-2 border-red-300 p-3.5 text-sm text-red-900 space-y-1">
                        <div className="font-extrabold">⚡ ประวัติการยกระดับอัตโนมัติ (Auto-Escalation ชั้นที่ 2)</div>
                        ${detail.escalation_flags.map(ef => html`
                          <div key=${ef.rule} className="text-xs">• <b>${ef.rule}:</b> ${ef.badge} — ${ef.reason}</div>
                        `)}
                      </div>
                    `}

                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                      <div><span className="text-slate-500">เพดานดอกเบี้ยอ้างอิง:</span><br/><b>${CAP_LABELS[detail.applicable_interest_cap] || detail.applicable_interest_cap}</b></div>
                      <div><span className="text-slate-500">ผู้ร้องเรียน:</span><br/><b>${detail.complainant_name}</b> (${detail.complainant_phone || "-"})</div>
                      <div><span className="text-slate-500">PDPA Sign-off:</span><br/><b>${detail.signoff_name}</b> (${detail.signoff_timestamp})</div>
                      <div><span className="text-slate-500">สถานะหลักฐาน:</span><br/><b>${detail.evidence_tag}</b> (${detail.evidence_requirement})</div>
                      <div><span className="text-slate-500">รหัสพฤติการณ์:</span><br/><b>${(detail.active_codes || []).join(", ")}</b></div>
                      <div><span className="text-slate-500">เลขบัตร ปชช. (Masked):</span><br/><b>${detail.complainant_id_masked}</b></div>
                    </div>

                    <div className="text-sm bg-blue-50/60 border border-blue-200 rounded-xl p-3.5 space-y-1">
                      <div className="text-xs font-extrabold text-brand-800">คำเล่าเหตุการณ์จากผู้ร้องเรียน:</div>
                      <div className="text-slate-800">${detail.narrative || "-"}</div>
                    </div>

                    ${detail.structured_details && Object.values(detail.structured_details).some(v => v && (!Array.isArray(v) || v.length)) && html`
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1.5">
                        <div className="font-extrabold text-navy-900">รายละเอียดทางการเงินและคำขอตามแบบฟอร์มคำร้อง:</div>
                        ${detail.structured_details.transfer_datetime && html`<div><b>วันเวลารับโอน:</b> ${detail.structured_details.transfer_datetime} · <b>รับจริง:</b> ${detail.structured_details.actual_received || "-"} บาท</div>`}
                        ${(detail.structured_details.receiver_bank || detail.structured_details.sender_bank) && html`<div><b>บัญชีผู้กู้:</b> ${detail.structured_details.receiver_bank || "-"} · <b>บัญชีผู้โอน:</b> ${detail.structured_details.sender_bank || "-"}</div>`}
                        ${(detail.structured_details.billed_total || detail.structured_details.hidden_fee_desc) && html`<div><b>ยอดเรียกเก็บ:</b> ${detail.structured_details.billed_total || "-"} (${detail.structured_details.due_date_text || "-"}) · <b>ค่าแฝง:</b> ${detail.structured_details.hidden_fee_desc || "-"}</div>`}
                        ${detail.complainant_work_address && html`<div><b>ที่อยู่ที่ทำงานผู้ร้อง:</b> ${detail.complainant_work_address}</div>`}
                      </div>
                    `}
                  </div>

                  <!-- COLLAPSIBLE AI SAFETY NET DETAILS (CLEAN FOR OFFICERS) -->
                  <details className="rounded-2xl bg-white border border-slate-200 p-4">
                    <summary className="text-xs sm:text-sm font-extrabold text-navy-900 cursor-pointer flex items-center justify-between gap-2">
                      <span>รายละเอียดผลการคัดกรองเบื้องต้นโดยระบบอัตโนมัติ ${(detail.ai_detected_codes || []).length > 0 ? `(ตรวจพบประเด็นเพิ่ม: ${detail.ai_detected_codes.join(", ")})` : "(คลิกเพื่อดูรายละเอียด 5 ปัจจัย)"}</span>
                      <span className="text-xs text-brand-700 font-bold">เปิดดู ▼</span>
                    </summary>
                    <div className="mt-3 space-y-3 pt-3 border-t border-slate-100">
                      <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                          <span className="text-slate-500">รหัสที่ประชาชนเลือก:</span> <b>${(detail.user_selected_codes || []).join(", ") || "-"}</b>
                        </div>
                        <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200">
                          <span className="text-indigo-700">รหัสที่ระบบตรวจพบเพิ่ม:</span> <b>${(detail.ai_detected_codes || []).join(", ") || "ไม่มี"}</b>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        ${Object.entries(FACTOR_TH).map(([k, info]) => html`
                          <div key=${k} className="rounded-lg bg-slate-50 border border-slate-200 p-2">
                            <div className="text-slate-500 text-[11px]">${info.label}</div>
                            <div className="font-bold text-navy-900 mt-0.5">${ff[k] || "-"}</div>
                          </div>
                        `)}
                      </div>
                      <div className="text-xs text-slate-700"><b>เหตุผลประกอบการจัดระดับ:</b> ${detail.triage?.reason || "-"}</div>
                    </div>
                  </details>

                  <!-- การพิจารณาและยืนยันระดับความเสี่ยงโดยเจ้าหน้าที่ (FORMAL THAI) -->
                  <div className="rounded-2xl bg-white border-2 border-indigo-200 p-5 space-y-3">
                    <h3 className="text-sm font-extrabold text-navy-900">การพิจารณาและยืนยันระดับความเสี่ยงโดยเจ้าหน้าที่</h3>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">ระดับความเสี่ยงที่พิจารณา</label>
                        <select id="hitl-level-select" value=${overrideLevel} onChange=${e => setOverrideLevel(e.target.value)} className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm font-bold bg-white">
                          <option value="BLACK">⚫ นอกระบบ / ไม่มีใบอนุญาต</option>
                          <option value="RED">🔴 ความเสี่ยงสูง (แดง)</option>
                          <option value="YELLOW">🟡 ความเสี่ยงปานกลาง (เหลือง)</option>
                          <option value="GREEN">🟢 ความเสี่ยงต่ำ (เขียว)</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">เหตุผลประกอบการพิจารณา (จำเป็นต้องระบุเมื่อปรับเปลี่ยนระดับสี)</label>
                        <input id="hitl-reason-input" type="text" value=${reviewReason} onInput=${e => setReviewReason(e.target.value)} placeholder="เช่น ตรวจพบสัญญาเอาเปรียบชัดเจน หรือเอกสารเพียงพอ..." className="w-full min-h-[42px] rounded-xl border border-slate-300 px-3 text-sm" />
                      </div>
                    </div>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input type="checkbox" checked=${y06Flag} onChange=${e => setY06Flag(e.target.checked)} className="w-4 h-4 accent-amber-600" />
                      ติดแท็ก <b>Y06 (เฉพาะเจ้าหน้าที่)</b>: ไม่ส่งสัญญาชี้แจง / ไม่แจ้งเปลี่ยนกรรมการ ย้าย สนง. หรือช่องทางดิจิทัล
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button id="hitl-confirm-btn" disabled=${savingReview} onClick=${() => submitHumanReview("CONFIRM")} className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs">
                        ยืนยันระดับความเสี่ยงปัจจุบัน
                      </button>
                      <button id="hitl-override-btn" disabled=${savingReview} onClick=${() => submitHumanReview("OVERRIDE")} className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs">
                        บันทึกการปรับระดับความเสี่ยง
                      </button>
                    </div>
                  </div>

                  <!-- รายละเอียดการคัดกรองเบื้องต้น + ดาวน์โหลดเอกสารคำร้อง + Case Pack -->
                  <div className="rounded-2xl bg-white border-2 border-brand-300 p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-extrabold text-navy-900">รายละเอียดการคัดกรองเบื้องต้น</h3>
                        <p className="text-xs text-slate-600">ดาวน์โหลดเอกสารคำร้องฉบับที่ผู้ร้องลงนามส่งมา หรือสรุปสำนวนประกอบหนังสือส่งต่อหน่วยงานที่เกี่ยวข้อง</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a
                          id="btn-download-petition-doc"
                          href=${`/api/officer/complaints/${detail.id}/petition-doc`}
                          target="_blank"
                          rel="noopener"
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm shadow-sm"
                        >
                          <${Icon} name="file" className="w-4 h-4" />
                          ดาวน์โหลดเอกสารคำร้อง
                        </a>
                        <a
                          id="btn-download-case-pack"
                          href=${`/api/officer/complaints/${detail.id}/case-pack`}
                          target="_blank"
                          rel="noopener"
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs sm:text-sm shadow-sm"
                        >
                          <${Icon} name="file" className="w-4 h-4" />
                          ดาวน์โหลดสรุปสำนวน (Case Pack)
                        </a>
                        <a
                          href=${`/api/officer/complaints/${detail.id}/json`}
                          className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs"
                        >
                          JSON
                        </a>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      ${(detail.dispatch_records || []).map(dr => {
                        const ag = dash?.agencies?.[dr.agency_name] || {};
                        const done = dr.status === "DISPATCHED";
                        return html`
                          <div key=${dr.agency_name} className=${`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${done ? "bg-emerald-50 border-emerald-300" : "bg-slate-50 border-slate-200"}`}>
                            <div className="text-xs space-y-0.5 min-w-0">
                              <div className="font-extrabold text-navy-900 flex flex-wrap items-center gap-2">
                                <span>${ag.name || dr.agency_name}</span>
                                <span className=${`px-2 py-0.5 rounded-full text-[10px] font-bold ${done ? "bg-emerald-600 text-white" : "bg-amber-100 text-amber-800"}`}>
                                  ${done ? "จัดทำหนังสือส่งต่อแล้ว" : "รอจัดทำหนังสือ"}
                                </span>
                              </div>
                              <div className="text-slate-600">${ag.role || "-"}</div>
                              <div className="text-brand-700 font-semibold">ช่องทาง: ${ag.channel || "-"}</div>
                              ${done && html`<div className="text-emerald-800 font-bold">เลขที่หนังสือ: ${dr.letter_ref} · โดย ${dr.dispatched_by} (${dr.dispatched_at})</div>`}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <input
                                type="text"
                                placeholder=${dr.letter_ref || `กค 1004/${String(detail.id).padStart(3, "0")}/2570`}
                                value=${letterRefs[dr.agency_name] || ""}
                                onInput=${e => setLetterRefs(prev => ({ ...prev, [dr.agency_name]: e.target.value }))}
                                className="w-36 min-h-[36px] rounded-lg border border-slate-300 px-2.5 text-xs bg-white"
                              />
                              <button
                                type="button"
                                onClick=${() => handleDispatchAgency(dr.agency_name)}
                                className="min-h-[36px] px-3 rounded-lg bg-navy-900 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap"
                              >
                                ${done ? "อัปเดตเลขที่" : "บันทึกส่งต่อแล้ว"}
                              </button>
                            </div>
                          </div>
                        `;
                      })}
                    </div>
                  </div>

                  <!-- EVIDENCE FILES & CITIZEN REPLY -->
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
                      <h3 className="text-sm font-extrabold text-navy-900">📎 ไฟล์หลักฐานแนบ (${(detail.files || []).length} ไฟล์)</h3>
                      ${(detail.files || []).length > 0 ? html`
                        <div className="space-y-2">
                          ${detail.files.map(f => html`
                            <a key=${f.id} href=${f.url} target="_blank" rel="noopener" className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-800">
                              <span className="truncate">${f.original_name}</span>
                              <span className="text-slate-500 shrink-0">${Math.max(1, Math.round((f.size_bytes || 0) / 1024))} KB</span>
                            </a>
                          `)}
                        </div>
                      ` : html`
                        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 font-semibold">
                          ยังไม่มีไฟล์แนบ — สถานะ: ${detail.evidence_tag}
                        </div>
                      `}
                    </div>

                    <form onSubmit=${handleSendReply} className="rounded-2xl bg-white border border-slate-200 p-4 space-y-2.5">
                      <h3 className="text-sm font-extrabold text-navy-900">💬 ตอบกลับผู้ร้องเรียน (แสดงใน Tracking ID)</h3>
                      <textarea rows="2" value=${replyMsg} onInput=${e => setReplyMsg(e.target.value)} placeholder="เช่น รับเรื่องเรียบร้อยแล้ว กำลังออกหนังสือเรียกผู้ประกอบการชี้แจง..." className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"></textarea>
                      <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs">บันทึกการตอบกลับ</button>
                    </form>
                  </div>

                  <!-- COLLAPSIBLE AUDIT LOG (FOR GOVERNANCE & LEGAL REVIEW) -->
                  <details className="rounded-2xl bg-white border border-slate-200 p-4">
                    <summary className="text-xs sm:text-sm font-extrabold text-navy-900 cursor-pointer flex items-center justify-between gap-2">
                      <span>ประวัติการดำเนินการย้อนหลังเพื่อการตรวจสอบ (${(detail.audit_logs || []).length} รายการ)</span>
                      <span className="text-xs text-brand-700 font-bold">เปิดดู ▼</span>
                    </summary>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1 mt-3 pt-3 border-t border-slate-100">
                      ${(detail.audit_logs || []).map(log => html`
                        <div key=${log.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-800">${log.actor_name}</span>
                              ${log.old_level && log.new_level && log.old_level !== log.new_level && html`
                                <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-bold">${log.old_level} → ${log.new_level}</span>
                              `}
                            </div>
                            <span className="text-slate-500">${log.created_at}</span>
                          </div>
                          <div className="text-slate-700 mt-1">${log.reason}</div>
                        </div>
                      `)}
                    </div>
                  </details>
                </div>
              `;
            })()}
          </div>
        </div>
        `}

        <!-- SMALL VISITOR STATS BUTTON AT THE VERY BOTTOM ONLY -->
        <div className="flex justify-end pt-2">
          <button
            id="btn-open-visitor-stats"
            type="button"
            onClick=${() => setStatsModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:border-brand-400 text-slate-600 hover:text-brand-700 font-bold text-xs shadow-2xs"
          >
            สถิติผู้เข้าชมและการใช้งานจริง (${dash?.visit_stats ? Number(dash.visit_stats.total_visits || 0).toLocaleString("th-TH") : "0"} ครั้ง)
          </button>
        </div>

        <!-- VISITOR STATS MODAL (OPENED ONLY WHEN OFFICER CLICKS THE SMALL BUTTON) -->
        ${statsModalOpen && dash?.visit_stats && (() => {
          const vs = dash.visit_stats;
          return html`
            <div id="officer-visitor-stats-modal" className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4" onClick=${() => setStatsModalOpen(false)}>
              <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] overflow-y-auto p-6 shadow-2xl space-y-4" onClick=${e => e.stopPropagation()}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-navy-900">สถิติผู้เข้าชมและการใช้งานจริง (ประกอบรายงานนโยบาย)</h2>
                    <p className="text-xs text-slate-500">ข้อมูล ณ วันที่ ${vs.as_of_th} · เก็บตั้งแต่ ${vs.first_visit_th} (นับเฉพาะการเข้าชมจริง)</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a href="/api/officer/visits-export" className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
                      ดาวน์โหลด CSV (Excel)
                    </a>
                    <button onClick=${() => setStatsModalOpen(false)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500">
                      <${Icon} name="x" className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  ${[
                    { lbl: "ยอดสะสม", val: vs.total_visits, unit: "ครั้ง" },
                    { lbl: "เดือนนี้", val: vs.monthly_visits, unit: "ครั้ง" },
                    { lbl: "สัปดาห์นี้", val: vs.weekly_visits, unit: "ครั้ง" },
                    { lbl: "วันนี้", val: vs.today_visits, unit: "ครั้ง" },
                    { lbl: "ผู้เข้าชมไม่ซ้ำ", val: vs.unique_visitors, unit: "ราย" },
                    { lbl: "ค้นหาคัดกรอง", val: vs.screenings_count, unit: "ครั้ง" },
                    { lbl: "คำร้องในระบบ", val: vs.complaints_submitted, unit: "เรื่อง" },
                  ].map(m => html`
                    <div key=${m.lbl} className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-center">
                      <div className="text-[11px] text-slate-500 font-semibold">${m.lbl}</div>
                      <div className="text-2xl font-extrabold text-navy-900 mt-0.5">${Number(m.val || 0).toLocaleString("th-TH")}</div>
                      <div className="text-[10px] text-slate-500">${m.unit}</div>
                    </div>
                  `)}
                </div>
                <div className="overflow-x-auto text-xs">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700">
                        <th className="border border-slate-200 px-2.5 py-1.5">วันที่</th>
                        <th className="border border-slate-200 px-2.5 py-1.5">ยอดเข้าชม</th>
                        <th className="border border-slate-200 px-2.5 py-1.5">ไม่ซ้ำ (ราย)</th>
                        <th className="border border-slate-200 px-2.5 py-1.5">คัดกรองบริษัท</th>
                        <th className="border border-slate-200 px-2.5 py-1.5">คำร้องที่ยื่น</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${(vs.recent_daily || []).map(d => html`
                        <tr key=${d.date}>
                          <td className="border border-slate-200 px-2.5 py-1.5">${d.date_th}</td>
                          <td className="border border-slate-200 px-2.5 py-1.5 font-bold">${d.visits}</td>
                          <td className="border border-slate-200 px-2.5 py-1.5">${d.unique_visitors}</td>
                          <td className="border border-slate-200 px-2.5 py-1.5">${d.screenings}</td>
                          <td className="border border-slate-200 px-2.5 py-1.5">${d.complaints}</td>
                        </tr>
                      `)}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          `;
        })()}
      </div>
    `;
  };
})();
