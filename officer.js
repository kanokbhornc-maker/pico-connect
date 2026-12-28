// Officer Regulator Dashboard & Evidence Dossier (with Officer Login Gate)
const OFFICER = {
  token: sessionStorage.getItem("fpo_officer_token") || "",
  user: JSON.parse(sessionStorage.getItem("fpo_officer_user") || "null"),
  currentCompanyId: null,
  currentDossier: null,
  selectedComplaintId: null,
};

function officerHeaders(extra = {}) {
  return { ...extra, "X-Officer-Token": OFFICER.token };
}

function showOfficerLoginGate() {
  document.getElementById("officer-login-view").style.display = "block";
  document.getElementById("officer-list-view").style.display = "none";
  document.getElementById("officer-dossier-view").style.display = "none";
}

async function openOfficerView() {
  if (!OFFICER.token) {
    showOfficerLoginGate();
    return;
  }
  const res = await fetch("/api/officer/me", { headers: officerHeaders() });
  const data = await res.json();
  if (!data.authenticated) {
    OFFICER.token = "";
    OFFICER.user = null;
    sessionStorage.removeItem("fpo_officer_token");
    sessionStorage.removeItem("fpo_officer_user");
    showOfficerLoginGate();
    return;
  }
  OFFICER.user = data;
  document.getElementById("officer-login-view").style.display = "none";
  document.getElementById("officer-user-badge").textContent = `👤 ${data.name}`;
  closeDossier();
  loadOfficerDashboard();
}

async function submitOfficerLogin(e) {
  e.preventDefault();
  const username = document.getElementById("off-login-user").value.trim();
  const password = document.getElementById("off-login-pass").value.trim();
  const errEl = document.getElementById("off-login-error");
  errEl.style.display = "none";

  const res = await fetch("/api/officer/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  const data = await res.json();
  if (!res.ok) {
    errEl.textContent = data.error || "เข้าสู่ระบบไม่สำเร็จ";
    errEl.style.display = "block";
    return;
  }
  OFFICER.token = data.token;
  OFFICER.user = data;
  sessionStorage.setItem("fpo_officer_token", data.token);
  sessionStorage.setItem("fpo_officer_user", JSON.stringify(data));
  showToast(`ยินดีต้อนรับ ${data.name}`);
  openOfficerView();
}

async function logoutOfficer() {
  if (OFFICER.token) {
    await fetch("/api/officer/logout", { method: "POST", headers: officerHeaders() });
  }
  OFFICER.token = "";
  OFFICER.user = null;
  sessionStorage.removeItem("fpo_officer_token");
  sessionStorage.removeItem("fpo_officer_user");
  showToast("ออกจากระบบเจ้าหน้าที่ สศค. แล้ว");
  showOfficerLoginGate();
}

const RISK_DOT_CLASS = {
  red: "dot-red",
  yellow: "dot-amber",
  green: "dot-green",
};

const RISK_BADGE_CLASS = {
  red: "badge-red",
  yellow: "badge-amber",
  green: "badge-green",
};

function populateOfficerFilters() {
  const provSel = document.getElementById("off-province");
  if (provSel && APP.provinces.length) {
    const sortedProvs = [...APP.provinces].sort((a, b) => a.name.localeCompare(b.name, "th"));
    provSel.innerHTML = `<option value="all">ทุกจังหวัด (77 จังหวัด)</option>` +
      sortedProvs.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join("");
  }
  const issueSel = document.getElementById("off-issue");
  if (issueSel && APP.issues.length) {
    issueSel.innerHTML = `<option value="all">ทุกประเด็นร้องเรียน</option>` +
      APP.issues.map(i => `<option value="${i.id}">${esc(i.label)}</option>`).join("");
  }
}

async function loadOfficerDashboard() {
  const q = document.getElementById("off-search")?.value.trim() || "";
  const province_id = document.getElementById("off-province")?.value || "all";
  const risk_level = document.getElementById("off-risk")?.value || "all";
  const issue_type = document.getElementById("off-issue")?.value || "all";

  const params = new URLSearchParams({ q, province_id, risk_level, issue_type });
  const res = await fetch(`/api/officer/dashboard?${params.toString()}`, { headers: officerHeaders() });
  if (res.status === 401) {
    showOfficerLoginGate();
    return;
  }
  const data = await res.json();

  // KPI strip & Alert badges
  document.getElementById("kpi-red").textContent = data.summary.red;
  document.getElementById("kpi-yellow").textContent = data.summary.yellow;
  document.getElementById("kpi-green").textContent = data.summary.green;
  const complaintsBadge = document.getElementById("kpi-complaints-badge");
  if (complaintsBadge) complaintsBadge.textContent = `${data.summary.total_complaints} เคสในระบบ`;
  const newBadge = document.getElementById("officer-new-cases-badge");
  if (newBadge) newBadge.textContent = `🆕 เคสใหม่รอคัดกรอง: ${data.summary.new_alert_companies || 0} บริษัท`;
  const revBadge = document.getElementById("officer-review-due-badge");
  if (revBadge) revBadge.textContent = `📅 ใกล้ทบทวนใบอนุญาต: ${data.summary.review_due_soon_count || 0} บริษัท`;
  document.getElementById("red-banner-count").textContent = `พบ ${data.summary.red} ราย (แสดง 3 รายวิกฤตบนสุด)`;

  // Critical Red Headline Banner (Slide 7)
  const redEl = document.getElementById("critical-red-cards");
  if (!data.red_headline.length) {
    redEl.innerHTML = `<div style="grid-column:1/-1; opacity:0.9;">ขณะนี้ไม่มีผู้ประกอบการสถานะไฟแดง</div>`;
  } else {
    redEl.innerHTML = data.red_headline.slice(0, 3).map(op => `
      <div class="critical-card" onclick="openDossier(${op.id})">
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
          <span class="dot-status dot-red" style="width:14px; height:14px; margin:0;"></span>
          <b style="font-size:15px;">${esc(op.name)}</b>
          ${op.has_new_case ? `<span class="badge-new-alert" title="มีเคสร้องเรียนใหม่รอคัดกรอง ${op.new_case_count} เคส">NEW</span>` : ""}
        </div>
        <div style="font-size:12.5px; color:var(--slate-600);">
          คะแนน <b>${op.total_score}</b> · เคสที่ยืนยัน <b>${op.verified_count}</b> · จ.${esc(op.province_name)}
        </div>
        <div style="font-size:12px; color:var(--red-700); font-weight:600; margin-top:4px;">
          ${op.hard_triggers.length ? `⚠️ ${esc(op.hard_triggers[0])}` : `ประเด็นหลัก: ${esc(op.top_issue)}`}
        </div>
      </div>
    `).join("");
  }

  // Operator Registry Table
  const tbody = document.getElementById("officer-table-body");
  if (!data.operators.length) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:26px; color:var(--slate-500);">ไม่พบผู้ประกอบการตามเงื่อนไขที่กรอง</td></tr>`;
  } else {
    tbody.innerHTML = data.operators.map(op => {
      const reviewBtnCls = op.review_due_soon ? "btn-review-due" : "btn-review-normal";
      const reviewBtnText = op.review_due_soon
        ? `🔔 แจ้งเตือนทบทวน (อีก ${op.days_until_review} วัน)`
        : `🔔 แจ้งเตือนทบทวนใบอนุญาต`;
      return `
      <tr>
        <td>
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="dot-status ${RISK_DOT_CLASS[op.risk_level] || "dot-slate"}" style="width:13px; height:13px; margin:0; flex-shrink:0;"></span>
            <div>
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <b>${esc(op.name)}</b>
                ${op.has_new_case ? `<span class="badge-new-alert" title="มีเคสร้องเรียนใหม่รอคัดกรอง ${op.new_case_count} เคส">NEW</span>` : ""}
              </div>
              <div style="font-size:11.5px; color:var(--slate-500);">${esc(op.license_no)}${op.has_new_case ? ` · <span style="color:#DC2626; font-weight:600;">มีเคสใหม่ ${op.new_case_count} เคส</span>` : ""}</div>
            </div>
          </div>
        </td>
        <td>${esc(op.province_name)}</td>
        <td><span class="badge badge-teal">${esc(op.license_type)}</span></td>
        <td>
          <b>${op.total_score}</b>
          ${op.hard_triggers.length ? `<div style="font-size:11px; color:var(--red-600); font-weight:600;">Hard Trigger</div>` : ""}
        </td>
        <td><b>${op.case_count_90d}</b></td>
        <td><span class="badge ${RISK_BADGE_CLASS[op.risk_level] || "badge-slate"}">${esc(op.risk_label)}</span></td>
        <td>
          <div style="font-size:11.5px; color:${op.review_due_soon ? "#B45309" : "var(--slate-500)"}; font-weight:${op.review_due_soon ? "700" : "400"}; margin-bottom:4px;">
            ครบกำหนด: ${esc(op.annual_review_due_date || "-")}
          </div>
          <button class="btn btn-sm ${reviewBtnCls}" onclick="openLicenseReviewModal(${op.id}, '${esc(op.name).replace(/'/g, "\\'")}', '${esc(op.license_no)}', '${esc(op.annual_review_due_date || "-")}', ${op.days_until_review ?? 0})">
            ${reviewBtnText}
          </button>
        </td>
        <td>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" onclick="openDossier(${op.id})">ดูหลักฐาน</button>
            <a class="btn btn-sm" href="/api/officer/companies/${op.id}/export-excel?token=${encodeURIComponent(OFFICER.token)}" style="text-decoration:none; border-color:#15803D; color:#15803D;" title="ดาวน์โหลดรายชื่อผู้ร้องเรียนบริษัทนี้เป็น Excel (.xlsx)">📊 Excel</a>
          </div>
        </td>
      </tr>
    `;
    }).join("");
  }

  // Unassigned / Impersonation complaints
  const unSec = document.getElementById("unassigned-section");
  const unList = document.getElementById("unassigned-list");
  if (data.unassigned_complaints && data.unassigned_complaints.length) {
    unSec.style.display = "block";
    unList.innerHTML = data.unassigned_complaints.map(c => `
      <div style="display:flex; justify-content:space-between; align-items:center; padding:9px 12px; border:1px solid #FECACA; background:var(--red-50); border-radius:8px; margin-bottom:6px; font-size:13px;">
        <div>
          <b>${esc(c.case_code)}</b> · ${esc(c.operator_name_input)} (จ.${esc(c.province_name)}) · ประเด็น: ${esc(c.issue_label)}
        </div>
        <button class="btn btn-sm" onclick="switchView('tracking'); lookupCase('${esc(c.case_code)}')">ดูเคส</button>
      </div>
    `).join("");
  } else {
    unSec.style.display = "none";
  }
}

async function openDossier(operatorId, preserveSelectedComplaintId = null) {
  OFFICER.currentCompanyId = operatorId;
  document.getElementById("officer-list-view").style.display = "none";
  document.getElementById("officer-dossier-view").style.display = "block";
  const container = document.getElementById("dossier-content");
  container.innerHTML = `<div class="card" style="text-align:center; padding:32px;">กำลังโหลดแฟ้มหลักฐานผู้ประกอบการ...</div>`;

  const res = await fetch(`/api/officer/companies/${operatorId}`, { headers: officerHeaders() });
  if (res.status === 401) {
    showOfficerLoginGate();
    return;
  }
  const data = await res.json();
  if (!res.ok) {
    container.innerHTML = `<div class="card" style="color:var(--red-600);">${esc(data.error || "โหลดข้อมูลไม่สำเร็จ")}</div>`;
    return;
  }

  OFFICER.currentDossier = data;
  if (preserveSelectedComplaintId && data.complaints.some(c => c.id === preserveSelectedComplaintId)) {
    OFFICER.selectedComplaintId = preserveSelectedComplaintId;
  } else {
    OFFICER.selectedComplaintId = data.complaints.length ? data.complaints[0].id : null;
  }
  renderDossier();
}

function closeDossier() {
  const listView = document.getElementById("officer-list-view");
  const dosView = document.getElementById("officer-dossier-view");
  if (listView) listView.style.display = "block";
  if (dosView) dosView.style.display = "none";
}

function renderDossier() {
  const { operator: op, risk, complaints, actions } = OFFICER.currentDossier;
  const selectedCase = complaints.find(c => c.id === OFFICER.selectedComplaintId) || complaints[0] || null;
  const container = document.getElementById("dossier-content");

  const stInfo = LICENSE_STATUS_LABEL[op.license_status] || { text: op.license_status, cls: "badge-slate" };
  const colorHex = risk.risk_level === "red" ? "#DC2626" : (risk.risk_level === "yellow" ? "#D97706" : (risk.risk_level === "green" ? "#1E9E5A" : "#64748B"));

  const barsHtml = Object.values(risk.breakdown).map(b => {
    const pct = Math.min(100, Math.round((b.score / b.max) * 100));
    return `
      <div class="score-bar-row">
        <div class="score-bar-head">
          <span>${esc(b.label)}</span>
          <span>${b.score}/${b.max}</span>
        </div>
        <div class="score-bar-track">
          <div class="score-bar-fill" style="width:${pct}%;"></div>
        </div>
      </div>
    `;
  }).join("");

  const casesHtml = complaints.length
    ? complaints.map(c => {
        const isSel = selectedCase && c.id === selectedCase.id;
        const gradeCls = c.evidence_grade === "A" ? "btn-primary" : (c.evidence_grade === "B" ? "btn-navy" : "");
        return `
          <div class="case-item-card ${isSel ? "selected" : ""}" onclick="selectDossierCase(${c.id})">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <div>
                <div style="font-weight:700; font-size:14.5px; color:var(--teal-900);">${esc(c.case_code)}</div>
                <div style="font-size:13px; color:var(--slate-700);">${esc(c.issue_label)}</div>
                <div style="font-size:11.5px; color:var(--slate-500); margin-top:2px;">${esc(c.created_at)} · ขั้นที่ ${c.step}/5</div>
              </div>
              <span class="btn btn-sm ${gradeCls}" style="pointer-events:none;">หลักฐาน ${esc(c.evidence_grade)}</span>
            </div>
          </div>
        `;
      }).join("")
    : `<div style="text-align:center; padding:26px; color:var(--slate-500);">ยังไม่มีคำร้องเรียนจากประชาชนสำหรับบริษัทนี้</div>`;

  // Right Panel: Selected Case Evidence Viewer + Officer Update Controls + Company Action Buttons (Slide 8)
  let rightPanelHtml = "";
  if (selectedCase) {
    const filesHtml = selectedCase.files && selectedCase.files.length
      ? selectedCase.files.map(f => `
          <div style="display:flex; justify-content:space-between; align-items:center; background:var(--slate-100); padding:8px 10px; border-radius:8px; margin-bottom:7px; font-size:13px;">
            <div style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:210px;" title="${esc(f.original_name)}">
              📄 <b>${esc(f.original_name)}</b>
              <div style="font-size:11px; color:var(--slate-500);">${esc(f.checklist_item || "หลักฐาน")}</div>
            </div>
            <button class="btn btn-sm btn-primary" onclick="previewEvidence('${esc(f.url)}', '${esc(f.original_name)}', '${esc(f.mime_type || "")}')">เปิดดู</button>
          </div>
        `).join("")
      : `<div style="font-size:13px; color:var(--slate-500); margin-bottom:10px;">เคสนี้ไม่มีไฟล์หลักฐานแนบ</div>`;

    rightPanelHtml = `
      <div style="font-weight:700; font-size:15px; color:var(--teal-900); margin-bottom:8px;">
        หลักฐานของเคส ${esc(selectedCase.case_code)}
      </div>
      <div style="font-size:13px; color:var(--slate-700); background:#F8FAFC; padding:10px; border-radius:8px; margin-bottom:10px; border:1px solid var(--slate-200);">
        <b>ผู้ร้อง:</b> ${esc(selectedCase.complainant_name || "-")} (${esc(selectedCase.complainant_phone || "-")})<br/>
        <b>เลขบัตร ปชช.:</b> ${esc(selectedCase.complainant_national_id || "-")}<br/>
        <b>ที่อยู่ตามทะเบียนบ้าน:</b> ${esc(selectedCase.complainant_address || "-")}<br/>
        ${selectedCase.complainant_work_address ? `<b>ที่อยู่ที่ทำงาน:</b> ${esc(selectedCase.complainant_work_address)}<br/>` : ""}
        <b>รายละเอียด:</b> ${esc(selectedCase.description || "-")}
      </div>
      ${filesHtml}

      <!-- Officer Grade & Step Editor -->
      <div style="border-top:1px solid var(--slate-200); margin-top:12px; padding-top:12px;">
        <div style="font-weight:700; font-size:13.5px; color:var(--navy-800); margin-bottom:8px;">อัปเดตเกรดหลักฐานและสถานะเคส</div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
          <div>
            <label style="font-size:12px; color:var(--slate-600);">เกรดหลักฐาน</label>
            <select id="edit-case-grade" class="select" style="padding:6px 8px; font-size:13px;">
              <option value="A" ${selectedCase.evidence_grade === "A" ? "selected" : ""}>เกรด A (สัญญา/สลิป)</option>
              <option value="B" ${selectedCase.evidence_grade === "B" ? "selected" : ""}>เกรด B (บางส่วน)</option>
              <option value="C" ${selectedCase.evidence_grade === "C" ? "selected" : ""}>เกรด C (ข้อกล่าวหา)</option>
            </select>
          </div>
          <div>
            <label style="font-size:12px; color:var(--slate-600);">ขั้นสถานะ (1–5)</label>
            <select id="edit-case-step" class="select" style="padding:6px 8px; font-size:13px;">
              ${APP.caseSteps.map(s => `<option value="${s.step}" ${selectedCase.step === s.step ? "selected" : ""}>${s.step}. ${esc(s.label)}</option>`).join("")}
            </select>
          </div>
        </div>
        <textarea id="edit-case-advice" class="textarea" rows="2" style="font-size:12.5px; margin-bottom:8px;" placeholder="ข้อเสนอแนะถึงประชาชน...">${esc(selectedCase.officer_advice || "")}</textarea>
        <button class="btn btn-navy btn-block btn-sm" onclick="saveCaseUpdate(${selectedCase.id})">💾 บันทึกการพิจารณาเคส (คำนวณคะแนนใหม่ทันที)</button>
      </div>
    `;
  } else {
    rightPanelHtml = `<div style="color:var(--slate-500); font-size:13.5px;">เลือกคำร้องด้านซ้ายเพื่อดูหลักฐาน</div>`;
  }

  const actionLogHtml = actions.length
    ? actions.slice(0, 5).map(a => `
        <div style="font-size:12px; padding:6px 0; border-bottom:1px solid var(--slate-100);">
          <div style="color:var(--slate-500);">${esc(a.created_at)} · ${esc(a.officer_name)}</div>
          <div style="color:var(--slate-800);">${esc(a.note)}</div>
        </div>
      `).join("")
    : `<div style="font-size:12px; color:var(--slate-500);">ยังไม่มีบันทึกการดำเนินการ</div>`;

  container.innerHTML = `
    <div class="dossier-grid">
      <!-- Left: Company Score & 5-Component Breakdown (Slide 8) -->
      <div class="card">
        <h2 style="margin:0 0 4px; font-size:18px; color:var(--teal-900);">${esc(op.name)}</h2>
        <div style="font-size:12.5px; color:var(--slate-600); margin-bottom:10px;">
          จ.${esc(op.province_name)} · ${esc(op.license_type)} (${esc(op.license_no)})<br/>
          <span class="badge ${stInfo.cls}" style="margin-top:4px;">${stInfo.text}</span>
        </div>

        <div style="display:flex; align-items:center; gap:14px; margin:14px 0 18px;">
          <div style="width:54px; height:54px; border-radius:50%; background:${colorHex}; flex-shrink:0; box-shadow:0 4px 12px rgba(0,0,0,0.18);"></div>
          <div>
            <div style="font-size:21px; font-weight:700; color:${colorHex};">
              ${esc(risk.risk_label)} · คะแนน ${risk.total_score}
            </div>
            <div style="font-size:12px; color:var(--slate-500);">คะแนนความเสี่ยง 0–100 (ใช้ภายใน สศค.)</div>
          </div>
        </div>

        ${barsHtml}

        ${risk.hard_triggers.length ? `
          <div style="margin-top:12px; padding:10px; background:var(--red-50); border:1px solid #FECACA; border-radius:8px; color:var(--red-700); font-size:12.5px; font-weight:700;">
            🚨 Hard Trigger:<br/>${risk.hard_triggers.map(t => `• ${esc(t)}`).join("<br/>")}
          </div>
        ` : ""}

        <div style="margin-top:16px; border-top:1px solid var(--slate-200); padding-top:10px;">
          <div style="font-weight:700; font-size:13px; color:var(--teal-900); margin-bottom:4px;">ประวัติการดำเนินการ สศค.</div>
          ${actionLogHtml}
        </div>
      </div>

      <!-- Center: Complaints List -->
      <div class="card">
        <div style="font-weight:700; font-size:16px; color:var(--teal-900); margin-bottom:12px;">
          คำร้องจากประชาชน (${complaints.length})
        </div>
        ${casesHtml}
      </div>

      <!-- Right: One-Click Evidence Viewer & Official Actions -->
      <div class="card">
        ${rightPanelHtml}

        <div style="border-top:1px solid var(--slate-200); margin-top:14px; padding-top:14px; display:flex; flex-direction:column; gap:8px;">
          <a class="btn btn-primary btn-block" href="/api/officer/companies/${op.id}/bundle?token=${encodeURIComponent(OFFICER.token)}" target="_blank" style="text-decoration:none;">
            📥 ดาวน์โหลดแฟ้มหลักฐานรวม (PDF)
          </a>
          <a class="btn btn-block" href="/api/officer/companies/${op.id}/export-excel?token=${encodeURIComponent(OFFICER.token)}" style="text-decoration:none; background:#15803D; border-color:#15803D; color:#FFFFFF;">
            📊 ดาวน์โหลดข้อมูลรายบริษัท (Excel .xlsx)
          </a>
          <button class="btn btn-block" onclick="triggerOfficerAction(${op.id}, 'request_docs')">📨 ขอเอกสารจากบริษัท</button>
          <button class="btn btn-block" style="border-color:var(--red-600); color:var(--red-600);" onclick="triggerOfficerAction(${op.id}, 'record_no_show')">
            ⚠️ บันทึกไม่มาชี้แจง (ปัจจุบัน ${op.no_show_count} ครั้ง)
          </button>
          <button class="btn btn-block" onclick="triggerOfficerAction(${op.id}, 'forward_legal')">⚖️ ส่งต่อตำรวจ / อัยการ</button>
          <button class="btn btn-block" onclick="triggerOfficerAction(${op.id}, 'record_measure')">📝 บันทึกมาตรการกำกับดูแล</button>
        </div>
      </div>
    </div>
  `;
}

function selectDossierCase(caseId) {
  OFFICER.selectedComplaintId = caseId;
  renderDossier();
}

function previewEvidence(url, name, mime) {
  let content = "";
  if (mime.startsWith("image/") || /\.(png|jpe?g|gif|webp|svg)$/i.test(url)) {
    content = `<img src="${esc(url)}" alt="${esc(name)}" style="max-width:100%; border-radius:8px; border:1px solid var(--slate-200);" />`;
  } else if (mime.startsWith("audio/") || /\.(mp3|wav|m4a|ogg)$/i.test(url)) {
    content = `<audio controls src="${esc(url)}" style="width:100%;"></audio>`;
  } else if (mime === "application/pdf" || /\.pdf$/i.test(url)) {
    content = `<iframe src="${esc(url)}" style="width:100%; height:440px; border:1px solid var(--slate-200); border-radius:8px;"></iframe>`;
  } else {
    content = `<div style="padding:18px; text-align:center;">ไม่สามารถแสดงตัวอย่างไฟล์ประเภทนี้ได้โดยตรง</div>`;
  }
  openModal(`One-Click Evidence Viewer · ${name}`, `
    <div style="text-align:center;">
      ${content}
      <div style="margin-top:14px; display:flex; justify-content:flex-end; gap:8px;">
        <a class="btn btn-primary" href="${esc(url)}" target="_blank" download>ดาวน์โหลดไฟล์ต้นฉบับ</a>
        <button class="btn" onclick="closeModal()">ปิด</button>
      </div>
    </div>
  `);
}

async function saveCaseUpdate(complaintId) {
  const grade = document.getElementById("edit-case-grade").value;
  const step = parseInt(document.getElementById("edit-case-step").value, 10);
  const advice = document.getElementById("edit-case-advice").value.trim();

  const res = await fetch(`/api/officer/complaints/${complaintId}/update`, {
    method: "POST",
    headers: officerHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      evidence_grade: grade,
      step,
      officer_advice: advice,
      verified_by_officer: true
    })
  });
  if (res.ok) {
    showToast("บันทึกเกรดหลักฐานและคำนวณคะแนนความเสี่ยงใหม่แล้ว");
    openDossier(OFFICER.currentCompanyId, complaintId);
  } else {
    showToast("บันทึกไม่สำเร็จ");
  }
}

async function triggerOfficerAction(operatorId, actionType) {
  const res = await fetch(`/api/officer/companies/${operatorId}/action`, {
    method: "POST",
    headers: officerHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ action_type: actionType })
  });
  const data = await res.json();
  if (res.ok) {
    showToast(`บันทึกการดำเนินการสำเร็จ: ${data.note}`);
    if (OFFICER.currentCompanyId === operatorId && document.getElementById("officer-dossier-view").style.display !== "none") {
      openDossier(operatorId, OFFICER.selectedComplaintId);
    } else {
      loadOfficerDashboard();
    }
  } else {
    showToast(data.error || "ดำเนินการไม่สำเร็จ");
  }
}

function openLicenseReviewModal(operatorId, companyName, licenseNo, dueDate, daysLeft) {
  const urgencyBadge = daysLeft <= 60
    ? `<span class="badge badge-amber" style="font-size:12.5px;">⚠️ ใกล้ครบกำหนดทบทวน (อีก ${daysLeft} วัน)</span>`
    : `<span class="badge badge-teal" style="font-size:12.5px;">📅 รอบทบทวนปกติ (อีก ${daysLeft} วัน)</span>`;

  openModal("🔔 แจ้งเตือนมาตรการทบทวนใบอนุญาตประจำปี", `
    <div style="font-size:14px; line-height:1.6;">
      <div style="padding:12px 14px; background:#FFFBEB; border:1px solid #FDE68A; border-radius:10px; margin-bottom:14px;">
        <div style="font-weight:700; font-size:16px; color:#92400E;">${esc(companyName)}</div>
        <div style="font-size:13px; color:#78350F; margin-top:4px;">
          เลขที่ใบอนุญาต: <b>${esc(licenseNo)}</b> · กำหนดครบรอบทบทวนประจำปี: <b>${esc(dueDate)}</b>
        </div>
        <div style="margin-top:6px;">${urgencyBadge}</div>
      </div>

      <div style="font-weight:700; color:var(--brand); margin-bottom:6px;">รายการตรวจสอบตามมาตรการทบทวนใบอนุญาตประจำปี สศค.</div>
      <ul style="margin:0 0 14px 18px; padding:0; font-size:13px; color:var(--slate-700);">
        <li>ตรวจสอบทุนจดทะเบียนที่ชำระแล้วและการดำรงคุณสมบัติกรรมการ/ผู้ถือหุ้น</li>
        <li>ตรวจสอบประวัติการส่งรายงาน e-Report และข้อมูลสินเชื่อประจำเดือนครบถ้วน</li>
        <li>ตรวจสอบสถิติเรื่องร้องเรียนย้อนหลัง 12 เดือน และผลการแก้ไขข้อร้องเรียน</li>
        <li>ตรวจสอบการปล่อยสินเชื่อให้อยู่ในเขตจังหวัดและเพดานดอกเบี้ยตามประกาศ กค.</li>
      </ul>

      <div style="display:flex; gap:8px; justify-content:flex-end; flex-wrap:wrap;">
        <button class="btn" onclick="closeModal()">ปิด</button>
        <button class="btn btn-primary" onclick="closeModal(); triggerOfficerAction(${operatorId}, 'license_review_alert')">
          📨 ส่งแจ้งเตือนมาตรการทบทวนใบอนุญาตทันที
        </button>
      </div>
    </div>
  `);
}
