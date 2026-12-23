// Global app state
const APP = {
  provinces: [],
  issues: [],
  caseSteps: [],
  selectedProvinceId: "sisaket",
  publicStatusFilter: "active",
  uploadedFiles: [], // { checklist_item, name, type, size, data_base64 }
  thaid: { verified: false, ref: "", full_name: "", masked_id: "" },
  currentCase: null,
};

const LICENSE_STATUS_LABEL = {
  active: { text: "ได้รับอนุญาต (เปิดดำเนินการ)", cls: "badge-green" },
  suspended: { text: "ถูกสั่งพัก / ระงับชั่วคราว", cls: "badge-amber" },
  revoked: { text: "ถูกเพิกถอนใบอนุญาต", cls: "badge-red" },
  closed: { text: "เลิกกิจการแล้ว", cls: "badge-slate" },
};

// Utility: escape HTML
function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove("show"), 3200);
}

function openModal(title, bodyHtml) {
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-body").innerHTML = bodyHtml;
  document.getElementById("modal-backdrop").classList.add("open");
}

function closeModal() {
  document.getElementById("modal-backdrop").classList.remove("open");
}

// Landing Page <-> Pico Connect App transitions
function showLanding() {
  document.getElementById("pfi-landing-shell").style.display = "block";
  document.getElementById("pico-app-shell").style.display = "none";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function enterPicoApp(viewName = "home") {
  document.getElementById("pfi-landing-shell").style.display = "none";
  document.getElementById("pico-app-shell").style.display = "block";
  switchView(viewName);
}

function enterPicoAppWithSearch(q) {
  enterPicoApp("home");
  const inp = document.getElementById("public-search-input");
  if (inp) {
    inp.value = q || "";
    loadPublicOperators();
  }
}

// View switching
function switchView(viewName) {
  document.getElementById("pfi-landing-shell").style.display = "none";
  document.getElementById("pico-app-shell").style.display = "block";

  document.querySelectorAll(".view-section").forEach(s => s.classList.remove("active"));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.view === viewName);
  });

  if (viewName === "tracking") {
    loadTraffyDashboard();
    if (!APP.currentCase) {
      lookupCase("PC-2569-000123");
    }
  }
  if (viewName === "officer" && typeof openOfficerView === "function") {
    openOfficerView();
  }
  if (viewName === "calculator") {
    calculateEIR();
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Bootstrap
async function initApp() {
  const res = await fetch("/api/meta");
  const meta = await res.json();
  APP.provinces = meta.provinces || [];
  APP.issues = meta.issues || [];
  APP.caseSteps = meta.case_steps || [];

  document.getElementById("last-updated-label").textContent = `อัปเดตล่าสุด: ${meta.last_updated}`;

  renderThailandDotMap();
  populateComplaintFormMeta();
  if (typeof populateOfficerFilters === "function") {
    populateOfficerFilters();
  }
  loadPublicOperators();

  // Support deep-link paths (default "/" stays on 1359.go.th/pfi/ landing page!)
  const path = window.location.pathname;
  if (path === "/officer") enterPicoApp("officer");
  else if (path === "/complaint") enterPicoApp("complaint");
  else if (path === "/tracking") enterPicoApp("tracking");
  else if (path === "/calculator") enterPicoApp("calculator");
  else if (path.startsWith("/case/")) {
    const code = decodeURIComponent(path.replace("/case/", ""));
    enterPicoApp("tracking");
    lookupCase(code);
  }
}

// ==================== REALISTIC 77-PROVINCE THAILAND MAP ====================
function renderThailandDotMap() {
  const svg = document.getElementById("thailand-dot-map");
  const tooltip = document.getElementById("map-tooltip");
  if (typeof renderRealisticThailandMap === "function") {
    renderRealisticThailandMap(svg, tooltip, APP.provinces, APP.selectedProvinceId, selectProvince);
  }
}

function selectProvince(provinceId) {
  APP.selectedProvinceId = provinceId;
  renderThailandDotMap();

  const prov = APP.provinces.find(p => p.id === provinceId);
  const label = provinceId === "all" ? "ทุกจังหวัดทั่วประเทศ" : (prov ? `จ.${prov.name}` : provinceId);
  document.getElementById("selected-province-pill").textContent = prov ? prov.name : "ทั่วประเทศ";
  document.getElementById("dir-heading-title").textContent = `ผู้ประกอบการที่ได้รับอนุญาต · ${label}`;

  document.querySelectorAll("#quick-province-chips .pilot-chip").forEach(btn => {
    const match = btn.getAttribute("onclick")?.includes(`'${provinceId}'`);
    btn.classList.toggle("active", Boolean(match));
  });

  loadPublicOperators();
}

function setPublicStatusFilter(status, btn) {
  APP.publicStatusFilter = status;
  document.querySelectorAll(".status-pill-btn").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  loadPublicOperators();
}

async function loadPublicOperators() {
  const q = document.getElementById("public-search-input").value.trim();
  const params = new URLSearchParams({
    province_id: q ? "all" : APP.selectedProvinceId,
    status: APP.publicStatusFilter,
    q
  });
  const res = await fetch(`/api/public/operators?${params.toString()}`);
  const data = await res.json();
  const listEl = document.getElementById("public-operator-list");
  document.getElementById("dir-count-badge").textContent = `${data.total} ราย`;

  if (!data.operators.length) {
    listEl.innerHTML = `
      <div style="text-align:center; padding:32px 16px; color:var(--slate-500);">
        ไม่พบผู้ประกอบการในเงื่อนไขที่เลือก
        <div style="margin-top:10px;">
          <button class="btn btn-sm" onclick="selectProvince('all'); setPublicStatusFilter('all', document.querySelector('[data-status=all]'))">แสดงทุกจังหวัดและทุกสถานะ</button>
        </div>
      </div>`;
    return;
  }

  listEl.innerHTML = data.operators.map(op => {
    const st = LICENSE_STATUS_LABEL[op.license_status] || { text: op.license_status, cls: "badge-slate" };
    return `
      <div class="operator-card">
        <div style="flex:1; min-width:0;">
          <div class="op-name">${esc(op.name)}</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:5px;">
            <span class="badge badge-teal">${esc(op.license_type)}</span>
            <span class="badge ${st.cls}">${st.text}</span>
            <span class="badge badge-slate">เลขที่ ${esc(op.license_no)}</span>
          </div>
          <div class="op-meta">
            📍 ${esc(op.district)} · จ.${esc(op.province_name)} · โทร ${esc(op.phone || "-")}<br/>
            🏢 ${esc(op.address)}
            ${op.status_note ? `<div style="color:var(--red-600); font-weight:600; margin-top:3px;">⚠️ ${esc(op.status_note)}</div>` : ""}
          </div>
        </div>
        <div class="op-actions">
          <button class="btn btn-sm" onclick='showOperatorLocation(${JSON.stringify(op).replace(/'/g, "&#39;")})'>📍 ดูตำแหน่ง</button>
          <button class="btn btn-sm btn-danger" onclick="openComplaintForm({provinceId:'${op.province_id}', operatorId:${op.id}})">📢 ร้องเรียน</button>
        </div>
      </div>
    `;
  }).join("");
}

function showOperatorLocation(op) {
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(op.name + " " + op.address)}`;
  openModal(`ข้อมูลที่ตั้งผู้ประกอบการ · ${op.name}`, `
    <div style="font-size:14px; line-height:1.7;">
      <div><b>ประเภทใบอนุญาต:</b> ${esc(op.license_type)} (${esc(op.license_no)})</div>
      <div><b>เลขทะเบียนนิติบุคคล:</b> ${esc(op.juristic_id || "-")}</div>
      <div><b>วันที่เริ่มเปิดดำเนินการ:</b> ${esc(op.open_date || "-")}</div>
      <div><b>ที่อยู่สำนักงาน:</b> ${esc(op.address)}</div>
      <div><b>โทรศัพท์:</b> ${esc(op.phone || "-")}</div>
      <div style="margin:14px 0; padding:14px; background:var(--teal-50); border-radius:10px; border:1px solid #CBE2E6;">
        🗺️ พิกัดโดยประมาณ: <b>${op.lat?.toFixed(4) || "-"}, ${op.lng?.toFixed(4) || "-"}</b> (เขตให้บริการเฉพาะ จ.${esc(op.province_name)})
      </div>
      <div style="display:flex; gap:8px; justify-content:flex-end;">
        <a class="btn btn-primary" href="${mapUrl}" target="_blank" rel="noopener">เปิดใน Google Maps ↗</a>
        <button class="btn btn-danger" onclick="closeModal(); openComplaintForm({provinceId:'${op.province_id}', operatorId:${op.id}})">📢 แจ้งร้องเรียนรายนี้</button>
      </div>
    </div>
  `);
}

// ==================== GUIDED COMPLAINT FORM (SLIDE 5) ====================
function populateComplaintFormMeta() {
  const issueSel = document.getElementById("cmp-issue");
  issueSel.innerHTML = APP.issues.map(i => `<option value="${i.id}">${esc(i.label)}</option>`).join("");

  const provSel = document.getElementById("cmp-province");
  const sortedProvs = [...APP.provinces].sort((a, b) => a.name.localeCompare(b.name, "th"));
  provSel.innerHTML = sortedProvs.map(p => `<option value="${p.id}" ${p.id === "sisaket" ? "selected" : ""}>${esc(p.name)}</option>`).join("");

  const traffyProvSel = document.getElementById("traffy-prov-filter");
  if (traffyProvSel) {
    traffyProvSel.innerHTML = `<option value="all">จังหวัดทั้งหมด (77 จังหวัด)</option>` +
      sortedProvs.map(p => `<option value="${esc(p.name)}">${esc(p.name)}</option>`).join("");
  }

  // Guideline Reference Table (Slide 5)
  const tbody = document.querySelector("#guideline-ref-table tbody");
  tbody.innerHTML = APP.issues.slice(0, 6).map(i => `
    <tr data-issue="${i.id}">
      <td><b>${esc(i.label)}</b></td>
      <td>${i.guidelines.map(g => esc(g)).join(" · ")}</td>
    </tr>
  `).join("");

  renderEvidenceChecklist();
  populateComplaintOperators();
}

function openComplaintForm(opts = {}) {
  switchView("complaint");
  if (opts.issue) {
    document.getElementById("cmp-issue").value = opts.issue;
    renderEvidenceChecklist();
  }
  if (opts.provinceId && opts.provinceId !== "all") {
    document.getElementById("cmp-province").value = opts.provinceId;
  } else if (APP.selectedProvinceId && APP.selectedProvinceId !== "all") {
    document.getElementById("cmp-province").value = APP.selectedProvinceId;
  }
  populateComplaintOperators(opts.operatorId || null);
}

async function populateComplaintOperators(preselectOpId = null) {
  const pid = document.getElementById("cmp-province").value;
  const res = await fetch(`/api/public/operators?province_id=${encodeURIComponent(pid)}&status=all`);
  const data = await res.json();
  const opSel = document.getElementById("cmp-operator");
  opSel.innerHTML =
    data.operators.map(o => `<option value="${o.id}">${esc(o.name)} (${esc(o.license_no)})</option>`).join("") +
    `<option value="custom">⚠️ ไม่พบในรายชื่อ / แอบอ้างไม่มีใบอนุญาต</option>`;

  if (preselectOpId) {
    opSel.value = String(preselectOpId);
  }
  toggleCustomOperatorInput();
}

function toggleCustomOperatorInput() {
  const val = document.getElementById("cmp-operator").value;
  document.getElementById("cmp-custom-operator-wrap").style.display = val === "custom" ? "block" : "none";
}

function renderEvidenceChecklist() {
  const issueId = document.getElementById("cmp-issue").value;
  const issue = APP.issues.find(i => i.id === issueId) || APP.issues[0];
  if (!issue) return;

  const customWrap = document.getElementById("cmp-issue-custom-wrap");
  if (customWrap) {
    customWrap.style.display = issueId === "other" ? "block" : "none";
  }

  document.getElementById("cmp-legal-note").textContent = `📌 ข้อกฎหมาย: ${issue.legal_note}`;

  // Highlight active row in reference table
  document.querySelectorAll("#guideline-ref-table tbody tr").forEach(tr => {
    tr.classList.toggle("active-row", tr.dataset.issue === issueId);
  });

  // Update upload target select
  const targetSel = document.getElementById("cmp-checklist-target");
  targetSel.innerHTML = issue.guidelines.map(g => `<option value="${esc(g)}">${esc(g)}</option>`).join("") +
    `<option value="หลักฐานเพิ่มเติม">หลักฐานเพิ่มเติมอื่นๆ</option>`;

  // Render checklist statuses
  const rowsEl = document.getElementById("cmp-checklist-rows");
  rowsEl.innerHTML = issue.guidelines.map(g => {
    const attached = APP.uploadedFiles.some(f => f.checklist_item === g);
    return `
      <div class="checklist-row">
        <div>
          <span class="dot-status ${attached ? "dot-green" : "dot-amber"}"></span>
          <span>${esc(g)}</span>
        </div>
        <span style="font-weight:600; color:${attached ? "var(--green-600)" : "var(--slate-500)"};">
          ${attached ? "แนบแล้ว ✓" : "ยังไม่ได้แนบ"}
        </span>
      </div>
    `;
  }).join("");

  // Render attached file chips
  const upEl = document.getElementById("cmp-uploaded-list");
  if (APP.uploadedFiles.length) {
    upEl.innerHTML = `<div style="font-size:12px; color:var(--slate-500); margin-bottom:4px;">ไฟล์ที่เตรียมอัปโหลด (${APP.uploadedFiles.length}):</div>` +
      APP.uploadedFiles.map((f, idx) => `
        <div style="display:flex; justify-content:space-between; align-items:center; background:var(--teal-50); padding:5px 9px; border-radius:6px; margin-bottom:4px; font-size:12.5px;">
          <span>📎 <b>[${esc(f.checklist_item)}]</b> ${esc(f.name)}</span>
          <button type="button" class="btn btn-sm" style="padding:2px 7px;" onclick="removeEvidenceFile(${idx})">ลบ</button>
        </div>
      `).join("");
  } else {
    upEl.innerHTML = "";
  }
}

function handleEvidenceFiles(fileList) {
  const targetItem = document.getElementById("cmp-checklist-target").value || "หลักฐานประกอบ";
  Array.from(fileList).forEach(file => {
    if (file.size > 8 * 1024 * 1024) {
      showToast(`ไฟล์ ${file.name} มีขนาดเกิน 8 MB`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      APP.uploadedFiles.push({
        checklist_item: targetItem,
        name: file.name,
        type: file.type || "application/octet-stream",
        size: file.size,
        data_base64: reader.result
      });
      renderEvidenceChecklist();
      showToast(`แนบไฟล์ "${file.name}" เรียบร้อย`);
    };
    reader.readAsDataURL(file);
  });
  document.getElementById("cmp-file-input").value = "";
}

function removeEvidenceFile(idx) {
  APP.uploadedFiles.splice(idx, 1);
  renderEvidenceChecklist();
}

// Simulated ThaiD Verification Modal
function openThaiDModal() {
  openModal("ยืนยันตัวตนผ่านแอปพลิเคชัน ThaiD (จำลอง Prototype)", `
    <div style="text-align:center; padding:6px 0 14px;">
      <div style="display:inline-block; padding:12px 20px; background:#1B365D; color:#fff; border-radius:12px; font-weight:700; font-size:16px; margin-bottom:10px;">
        🪪 DOPA ThaiD Digital Identity
      </div>
      <div style="font-size:13px; color:var(--slate-600);">
        สำหรับ Prototype สามารถกรอกเลขบัตรประชาชนจำลอง 13 หลัก หรือกดปุ่มทดสอบเพื่อยืนยันตัวตน
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">เลขประจำตัวประชาชน 13 หลัก (จำลอง)</label>
      <input id="thaid-nid" class="input" value="1100800123456" maxlength="13" />
    </div>
    <div class="form-group">
      <label class="form-label">ชื่อ-นามสกุล</label>
      <input id="thaid-fullname" class="input" value="นายสมหมาย ยืนยันสิทธิ์" />
    </div>
    <div style="display:flex; gap:8px; justify-content:flex-end; margin-top:16px;">
      <button class="btn" onclick="closeModal()">ยกเลิก</button>
      <button class="btn btn-navy" onclick="confirmThaiD()">ยืนยันตัวตนผ่าน ThaiD</button>
    </div>
  `);
}

async function confirmThaiD() {
  const nid = document.getElementById("thaid-nid").value.trim();
  const fullName = document.getElementById("thaid-fullname").value.trim();
  const res = await fetch("/api/thaid/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ national_id: nid, full_name: fullName })
  });
  const data = await res.json();
  if (!res.ok) {
    showToast(data.error || "ยืนยันตัวตนไม่สำเร็จ");
    return;
  }
  APP.thaid = {
    verified: true,
    ref: data.thaid_ref,
    full_name: data.full_name,
    national_id: data.national_id || nid,
    masked_id: data.masked_id
  };
  document.getElementById("thaid-status-text").innerHTML =
    `<span style="color:var(--green-600); font-weight:700;">✓ ยืนยันผ่าน ThaiD แล้ว (${esc(data.full_name)} · Ref: ${esc(data.thaid_ref)})</span>`;
  document.getElementById("cmp-name").value = data.full_name;
  const nidInput = document.getElementById("cmp-national-id");
  if (nidInput) nidInput.value = data.national_id || nid;
  closeModal();
  showToast("ยืนยันตัวตนผ่าน ThaiD สำเร็จและกรอกข้อมูลให้อัตโนมัติ");
}

async function submitComplaint(e) {
  e.preventDefault();

  const issueType = document.getElementById("cmp-issue").value;
  const issueCustom = document.getElementById("cmp-issue-custom")?.value.trim() || "";
  if (issueType === "other" && !issueCustom) {
    showToast("กรุณาระบุหัวข้อเรื่องร้องเรียนเพิ่มเติม");
    document.getElementById("cmp-issue-custom")?.focus();
    return;
  }

  if (APP.uploadedFiles.length < 1) {
    showToast("กรุณาแนบหลักฐานประกอบอย่างน้อย 1 ไฟล์ (ข้อ 2)");
    return;
  }

  const nameVal = document.getElementById("cmp-name").value.trim();
  const nidVal = document.getElementById("cmp-national-id").value.trim();
  const phoneVal = document.getElementById("cmp-phone").value.trim();
  const addrVal = document.getElementById("cmp-address").value.trim();
  const workAddrVal = document.getElementById("cmp-work-address")?.value.trim() || "";

  if (!APP.thaid.verified) {
    const digits = nidVal.replace(/\D/g, "");
    if (!nameVal || digits.length !== 13 || !phoneVal || !addrVal) {
      showToast("กรุณากรอก ชื่อ-นามสกุล เลขบัตรประชาชน 13 หลัก เบอร์โทร และที่อยู่ตามทะเบียนบ้านให้ครบถ้วน (หรือยืนยันผ่าน ThaiD)");
      return;
    }
  }

  const provId = document.getElementById("cmp-province").value;
  const prov = APP.provinces.find(p => p.id === provId);
  const opVal = document.getElementById("cmp-operator").value;
  const operatorId = opVal === "custom" ? null : parseInt(opVal, 10);
  const customOpName = document.getElementById("cmp-operator-custom").value.trim();

  const payload = {
    issue_type: issueType,
    issue_custom: issueCustom,
    operator_id: operatorId,
    operator_name: operatorId ? "" : (customOpName || "ผู้ประกอบการไม่ระบุชื่อ / แอบอ้าง"),
    province_name: prov ? prov.name : "ศรีสะเกษ",
    description: document.getElementById("cmp-description").value.trim(),
    complainant_name: nameVal || APP.thaid.full_name,
    complainant_national_id: nidVal || APP.thaid.national_id || "",
    complainant_phone: phoneVal,
    complainant_address: addrVal,
    complainant_work_address: workAddrVal,
    thaid_verified: APP.thaid.verified,
    thaid_ref: APP.thaid.ref || "",
    files: APP.uploadedFiles
  };

  const btn = document.getElementById("cmp-submit-btn");
  btn.disabled = true;
  btn.textContent = "กำลังส่งเรื่องร้องเรียน...";

  try {
    const res = await fetch("/api/complaints", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "ส่งเรื่องไม่สำเร็จ");
      return;
    }

    // Reset files & form
    APP.uploadedFiles = [];
    document.getElementById("cmp-description").value = "";
    renderEvidenceChecklist();

    showToast(`ส่งเรื่องร้องเรียนสำเร็จ! เลขเคส ${data.case_code}`);
    switchView("tracking");
    lookupCase(data.case_code);
  } finally {
    btn.disabled = false;
    btn.textContent = "4. ส่งเรื่องร้องเรียนและรับเลขเคส";
  }
}

// ==================== CASE TRACKING & AGENCY ROUTING (SLIDE 6) ====================
async function lookupCase(codeOverride) {
  const input = document.getElementById("track-input");
  const code = (codeOverride || input.value || "").trim();
  if (!code) return;
  input.value = code;

  const area = document.getElementById("tracking-result-area");
  area.innerHTML = `<div class="card" style="text-align:center; padding:28px;">กำลังค้นหาเลขเคส ${esc(code)}...</div>`;

  const res = await fetch(`/api/cases/${encodeURIComponent(code)}`);
  const data = await res.json();
  if (!res.ok) {
    area.innerHTML = `<div class="card" style="color:var(--red-600); text-align:center; padding:28px;">❌ ${esc(data.error || "ไม่พบเลขเคส")}</div>`;
    return;
  }

  APP.currentCase = data;
  const stepsHtml = APP.caseSteps.map(s => {
    const cls = s.step < data.step ? "done" : (s.step === data.step ? "current" : "");
    const sub = s.step < data.step ? "เสร็จแล้ว" : (s.step === data.step ? "ขั้นปัจจุบัน" : "รอ");
    return `
      <div class="step-item ${cls}">
        <div class="step-circle">${s.step}</div>
        <div class="step-label">${esc(s.label)}</div>
        <div class="step-sub">${sub}</div>
      </div>
    `;
  }).join("");

  const filesHtml = (data.files && data.files.length)
    ? data.files.map(f => `
        <a href="${esc(f.url)}" target="_blank" class="badge badge-teal" style="text-decoration:none; padding:5px 10px;">
          📎 ${esc(f.original_name)}
        </a>
      `).join(" ")
    : `<span style="color:var(--slate-500); font-size:13px;">ยังไม่มีไฟล์แนบ</span>`;

  const traffyStatus = data.step >= 5
    ? { label: "🟢 เสร็จสิ้น (ปิดเรื่องแล้ว)", cls: "traffy-st-done" }
    : (data.step >= 2
      ? { label: "🔵 กำลังดำเนินการ", cls: "traffy-st-prog" }
      : { label: "🟡 รอรับเรื่อง / รับเรื่องแล้ว", cls: "traffy-st-wait" });

  const timelineHtml = (data.timeline && data.timeline.length)
    ? data.timeline.map(t => `
        <div class="traffy-node ${esc(t.actor_type)}">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:4px;">
            <span class="badge ${t.actor_type === "citizen" ? "badge-green" : "badge-teal"}">${esc(t.status_badge)}</span>
            <span style="font-size:11.5px; color:var(--slate-500);">🕒 ${esc(t.created_at)}</span>
          </div>
          <div style="font-size:13px; font-weight:700; color:var(--brand-dark);">${esc(t.actor_name)}</div>
          <div style="font-size:13px; color:var(--ink); margin-top:2px;">${esc(t.message)}</div>
        </div>
      `).join("")
    : `<div style="font-size:13px; color:var(--slate-500);">ยังไม่มีประวัติการอัปเดต</div>`;

  const currentRating = data.citizen_rating || 0;
  const starsHtml = [1, 2, 3, 4, 5].map(n => `
    <button type="button" class="traffy-star-btn ${n <= currentRating ? "active" : ""}" onclick="selectTraffyStar(${n})" data-star="${n}" aria-label="${n} ดาว">★</button>
  `).join("");

  area.innerHTML = `
    <div class="card">
      <!-- Traffy Fondue Ticket Card Banner -->
      <div class="traffy-ticket-banner">
        <div>
          <div style="font-size:12px; opacity:0.88;">🎫 การ์ดติดตามเรื่องร้องเรียน (Traffy Fondue Style Ticket)</div>
          <h2 style="margin:3px 0 4px; font-size:21px; color:#fff;">เลขเคส ${esc(data.case_code)}</h2>
          <div style="font-size:13.5px; opacity:0.95;">
            ประเด็น: <b>${esc(data.issue_label)}</b> · จ.${esc(data.province_name)} · ผู้ประกอบการ: <b>${esc(data.linked_operator_name || data.operator_name_input)}</b>
          </div>
        </div>
        <div style="text-align:right; display:flex; flex-direction:column; align-items:flex-end; gap:8px;">
          <span class="traffy-status-pill ${traffyStatus.cls}">${traffyStatus.label}</span>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button class="btn btn-sm" style="background:rgba(255,255,255,0.16); color:#fff; border-color:rgba(255,255,255,0.4);" onclick="toggleLineNotify('${esc(data.case_code)}', ${data.notify_line ? 0 : 1})">
              ${data.notify_line ? "🔔 เปิดแจ้งเตือน LINE/SMS แล้ว ✓" : "🔕 เปิดแจ้งเตือนสถานะ (LINE/SMS)"}
            </button>
            <span class="badge" style="background:rgba(255,255,255,0.2); color:#fff;">${data.thaid_verified ? "🪪 ยืนยัน ThaiD" : "📝 ยืนยันข้อมูลตนเอง"}</span>
          </div>
        </div>
      </div>

      <!-- 5-Step Progress Stepper -->
      <div class="stepper">${stepsHtml}</div>

      <!-- Traffy Fondue 2-Column Layout: Left = Vertical Activity Timeline + Follow-up | Right = Advice + Evidence + 5-Star Rating -->
      <div class="traffy-layout">
        <div>
          <h3 style="margin:0 0 8px; font-size:15.5px; color:var(--brand);">🕒 ไทม์ไลน์การดำเนินงาน (Activity Timeline)</h3>
          <div class="traffy-timeline">${timelineHtml}</div>

          <!-- Citizen Follow-up Box -->
          <div style="margin-top:12px; padding:12px; background:#F8FAFE; border:1px solid var(--border); border-radius:10px;">
            <div style="font-weight:700; font-size:13px; color:var(--brand); margin-bottom:6px;">💬 แจ้งข้อมูลเพิ่มเติมถึงเจ้าหน้าที่ สศค.</div>
            <div style="display:flex; gap:8px;">
              <input id="traffy-comment-input" class="input" placeholder="พิมพ์ข้อความหรือข้อมูลเพิ่มเติมเกี่ยวกับเคสนี้..." />
              <button class="btn btn-primary btn-sm" onclick="postTraffyComment('${esc(data.case_code)}')">ส่งข้อความ</button>
            </div>
          </div>
        </div>

        <div>
          <!-- Officer Advice Box -->
          <div style="background:var(--teal-50); border:1px solid #C9E2E7; border-radius:10px; padding:14px 16px; margin-bottom:14px;">
            <div style="font-weight:700; color:var(--teal-900); margin-bottom:4px;">📋 ข้อเสนอแนะล่าสุดจากเจ้าหน้าที่ สศค.</div>
            <div style="font-size:13.5px; color:var(--slate-800);">${esc(data.officer_advice || "อยู่ระหว่างการพิจารณาของเจ้าหน้าที่")}</div>
          </div>

          <!-- Evidence Summary -->
          <div style="margin-bottom:14px; padding:12px 14px; border:1px solid var(--border); border-radius:10px;">
            <div style="font-size:13px; font-weight:700; color:var(--brand); margin-bottom:6px;">📎 หลักฐานประกอบคำร้อง (${(data.files || []).length} ไฟล์)</div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">${filesHtml}</div>
          </div>

          <!-- Traffy Fondue 5-Star Satisfaction Rating -->
          <div style="padding:14px; background:#FFFDF5; border:1px solid #FDE68A; border-radius:10px;">
            <div style="font-weight:700; font-size:14px; color:#92400E;">⭐ ประเมินความพึงพอใจการให้บริการ (แบบ Traffy Fondue)</div>
            <div style="font-size:12px; color:var(--ink-muted); margin-top:2px;">คะแนนของท่านช่วยปรับปรุงประสิทธิภาพการรับเรื่องของ สศค.</div>
            <div id="traffy-stars-wrap" class="traffy-stars" data-selected="${currentRating}">${starsHtml}</div>
            <input id="traffy-feedback-input" class="input" style="font-size:13px; margin-bottom:8px;" placeholder="ข้อเสนอแนะเพิ่มเติม (ไม่บังคับ)..." value="${esc(data.citizen_feedback || "")}" />
            <button class="btn btn-primary btn-sm btn-block" onclick="submitTraffyRating('${esc(data.case_code)}')">
              ${currentRating ? `อัปเดตคะแนนประเมิน (${currentRating}/5 ดาว)` : "ส่งคะแนนประเมินความพึงพอใจ"}
            </button>
          </div>
        </div>
      </div>

      <!-- Related Agencies Contact Directory (Links & Locations only - no external API forwarding) -->
      <div style="border-top:1px solid var(--slate-200); margin-top:18px; padding-top:14px;">
        <div style="font-weight:700; font-size:15px; color:var(--teal-900);">ช่องทางติดต่อหน่วยงานที่เกี่ยวข้อง</div>
        <div style="font-size:12.5px; color:var(--slate-600); margin-top:2px;">
          กดเลือกหน่วยงานเพื่อดูเว็บไซต์ทางการ สายด่วน และที่ตั้ง/แผนที่ (สำหรับนำเลขเคส <b>${esc(data.case_code)}</b> ไปใช้ติดต่อแจ้งเรื่องเพิ่มเติม)
        </div>
        <div class="agency-buttons">
          <button class="agency-btn agency-police" onclick="openAgencyContactModal('police')">
            🚓 แจ้งความตำรวจไซเบอร์ / ท้องที่
          </button>
          <button class="agency-btn agency-prosecutor" onclick="openAgencyContactModal('prosecutor')">
            ⚖️ อัยการคุ้มครองสิทธิฯ (สคช.)
          </button>
          <button class="agency-btn agency-damrong" onclick="openAgencyContactModal('damrong')">
            🏛️ ศูนย์ดำรงธรรมจังหวัด
          </button>
          <button class="agency-btn agency-pdpc" onclick="openAgencyContactModal('pdpc')">
            🔐 สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.)
          </button>
        </div>
        <div style="font-size:12px; color:var(--slate-500); margin-top:8px;">
          * แสดงช่องทางติดต่อ ลิงก์เว็บไซต์ และพิกัดสถานที่ของหน่วยงานปลายทาง (ยังไม่ได้เชื่อมโยงระบบส่งเคสอัตโนมัติ) · สศค. พร้อมให้ข้อมูลผู้ประกอบการแก่หน่วยงานเมื่อได้รับการประสานอย่างเป็นทางการ
        </div>
      </div>
    </div>
  `;
}

const AGENCY_DIRECTORY = {
  police: {
    name: "ตำรวจไซเบอร์ (บช.สอท.) / สถานีตำรวจท้องที่",
    scope: "แจ้งความดำเนินคดีอาญา กรณีแอปเงินกู้เถื่อน แอบอ้างใบอนุญาต ฉ้อโกง ข่มขู่ทวงหนี้ หรือเรียกดอกเบี้ยเกินอัตราที่กฎหมายกำหนด",
    hotline: "สายด่วน AOC 1441 (ตลอด 24 ชม.) หรือ 191",
    website: "https://thaipoliceonline.go.th",
    websiteLabel: "ระบบรับแจ้งความออนไลน์ สำนักงานตำรวจแห่งชาติ (thaipoliceonline.go.th)",
    address: "กองบัญชาการตำรวจสืบสวนสอบสวนอาชญากรรมทางเทคโนโลยี (บช.สอท.) เมืองทองธานี จ.นนทบุรี หรือสถานีตำรวจภูธร/นครบาลใกล้บ้าน",
    mapQuery: "กองบัญชาการตำรวจสืบสวนสอบสวนอาชญากรรมทางเทคโนโลยี เมืองทองธานี"
  },
  prosecutor: {
    name: "สำนักงานคุ้มครองสิทธิและช่วยเหลือทางกฎหมายแก่ประชาชน (สคช.) สำนักงานอัยการสูงสุด",
    scope: "ขอรับคำปรึกษาทางกฎหมาย การไกล่เกลี่ยประนอมข้อพิพาทหนี้สิน และการช่วยเหลือทางอรรถคดีแก่ประชาชน",
    hotline: "สายด่วนอัยการ 1157",
    website: "https://www.ago.go.th",
    websiteLabel: "สำนักงานอัยการสูงสุด / สคช. (www.ago.go.th)",
    address: "ศูนย์ราชการเฉลิมพระเกียรติฯ อาคารราชบุรีดิเรกฤทธิ์ (อาคาร A) ถ.แจ้งวัฒนะ เขตหลักสี่ กรุงเทพฯ 10210 และสำนักงานอัยการคุ้มครองสิทธิฯ ประจำทุกจังหวัด",
    mapQuery: "สำนักงานคุ้มครองสิทธิและช่วยเหลือทางกฎหมายแก่ประชาชน สำนักงานอัยการสูงสุด แจ้งวัฒนะ"
  },
  damrong: {
    name: "ศูนย์ดำรงธรรมกระทรวงมหาดไทย / ศูนย์ดำรงธรรมจังหวัด",
    scope: "ร้องเรียนขอความเป็นธรรม ประสานงานแก้ไขปัญหาหนี้นอกระบบ/หนี้พิโกไฟแนนซ์ และการไกล่เกลี่ยในระดับจังหวัดและอำเภอ",
    hotline: "สายด่วนศูนย์ดำรงธรรม 1567 (ตลอด 24 ชม.)",
    website: "https://www.damrongdhama.moi.go.th",
    websiteLabel: "ศูนย์ดำรงธรรม กระทรวงมหาดไทย (damrongdhama.moi.go.th)",
    address: "ศาลากลางจังหวัดทุกจังหวัด และที่ว่าการอำเภอทุกอำเภอทั่วประเทศ",
    mapQuery: "ศาลากลางจังหวัด ศูนย์ดำรงธรรม"
  },
  pdpc: {
    name: "สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส. / PDPC)",
    scope: "ร้องเรียนกรณีละเมิดข้อมูลส่วนบุคคล (PDPA) เช่น การนำข้อมูลบัตรประชาชน เบอร์โทร หรือรายชื่อผู้ติดต่อลูกหนี้ไปเปิดเผย ประจาน หรือใช้โดยไม่ได้รับความยินยอม",
    hotline: "โทร 02-114-8504 หรือ ศูนย์เฝ้าระวังการละเมิดข้อมูลส่วนบุคคล (PDPC Eagle Eye)",
    website: "https://www.pdpc.or.th",
    websiteLabel: "สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล สคส. (www.pdpc.or.th)",
    address: "120 หมู่ 3 ชั้น 7 อาคารรัฐประศาสนภักดี (อาคาร B) ศูนย์ราชการเฉลิมพระเกียรติฯ ถ.แจ้งวัฒนะ แขวงทุ่งสองห้อง เขตหลักสี่ กรุงเทพฯ 10210",
    mapQuery: "สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล ศูนย์ราชการ แจ้งวัฒนะ อาคาร B"
  }
};

function openAgencyContactModal(agencyKey) {
  const info = AGENCY_DIRECTORY[agencyKey];
  if (!info) return;
  const c = APP.currentCase;
  const provSuffix = (agencyKey === "damrong" || agencyKey === "prosecutor") && c?.province_name ? ` จังหวัด${c.province_name}` : "";
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(info.mapQuery + provSuffix)}`;
  const caseSummary = c
    ? `เลขเคส สศค.: ${c.case_code} | ผู้ประกอบการ: ${c.linked_operator_name || c.operator_name_input} | ประเด็น: ${c.issue_label} | จังหวัด: ${c.province_name}`
    : "";

  openModal(`ช่องทางติดต่อหน่วยงานที่เกี่ยวข้อง`, `
    <div style="font-size:14px; line-height:1.65;">
      <div style="padding:12px 14px; background:var(--brand-tint); border:1px solid var(--border); border-radius:10px; margin-bottom:14px;">
        <div style="font-size:16px; font-weight:700; color:var(--brand);">${esc(info.name)}</div>
        <div style="font-size:13px; color:var(--ink-700); margin-top:4px;">${esc(info.scope)}</div>
      </div>

      <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:16px;">
        <div><b>📞 สายด่วน / โทรศัพท์:</b> <span style="color:var(--brand); font-weight:700;">${esc(info.hotline)}</span></div>
        <div>
          <b>🌐 เว็บไซต์ / ช่องทางออนไลน์:</b><br/>
          <a href="${esc(info.website)}" target="_blank" rel="noopener" style="color:var(--blue-1359); font-weight:600; word-break:break-all;">
            ${esc(info.websiteLabel)} ↗
          </a>
        </div>
        <div>
          <b>📍 สถานที่ติดต่อ (Location):</b><br/>
          <span>${esc(info.address)}</span>
        </div>
      </div>

      ${caseSummary ? `
        <div style="background:#F8FAFC; border:1px dashed #B9CBE4; border-radius:8px; padding:10px 12px; margin-bottom:14px;">
          <div style="font-size:12px; font-weight:700; color:var(--brand); margin-bottom:4px;">ข้อมูลอ้างอิงเคสของท่าน (คัดลอกไปแจ้งหน่วยงานได้ทันที):</div>
          <div style="font-size:12.5px; color:var(--ink);">${esc(caseSummary)}</div>
        </div>
      ` : ""}

      <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:flex-end;">
        ${caseSummary ? `<button class="btn" onclick="copyCaseSummary('${esc(caseSummary).replace(/'/g, "\\'")}')">📋 คัดลอกสรุปเคส</button>` : ""}
        <a class="btn" href="${mapUrl}" target="_blank" rel="noopener" style="text-decoration:none;">🗺️ ดูพิกัดแผนที่ (Google Maps) ↗</a>
        <a class="btn btn-primary" href="${esc(info.website)}" target="_blank" rel="noopener" style="text-decoration:none;">🌐 ไปยังเว็บไซต์หน่วยงาน ↗</a>
      </div>
    </div>
  `);
}

function copyCaseSummary(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast("คัดลอกสรุปข้อมูลเคสเรียบร้อยแล้ว"));
  } else {
    showToast("คัดลอกข้อมูลแล้ว: " + text);
  }
}

// ==================== EFFECTIVE INTEREST RATE CALCULATOR (1359.go.th) ====================
function calculateEIR() {
  const principal = parseFloat(document.getElementById("calc-principal").value) || 0;
  const upfront = parseFloat(document.getElementById("calc-upfront").value) || 0;
  const payment = parseFloat(document.getElementById("calc-payment").value) || 0;
  const n = parseInt(document.getElementById("calc-months").value, 10) || 1;

  const netReceived = principal - upfront;
  const totalPaid = payment * n;
  const totalCost = totalPaid - netReceived;

  const box = document.getElementById("calc-result-body");
  if (netReceived <= 0 || payment <= 0 || n <= 0) {
    box.innerHTML = `<span style="color:var(--red-600);">กรุณากรอกข้อมูลวงเงินและค่างวดให้ถูกต้อง</span>`;
    return;
  }

  // Solve monthly rate r via bisection: netReceived = payment * (1 - (1+r)^-n) / r
  let lo = 0.0, hi = 1.0, r = 0.0;
  if (totalPaid > netReceived) {
    for (let iter = 0; iter < 80; iter++) {
      const mid = (lo + hi) / 2;
      const pv = mid === 0 ? payment * n : payment * (1 - Math.pow(1 + mid, -n)) / mid;
      if (pv > netReceived) lo = mid;
      else hi = mid;
    }
    r = (lo + hi) / 2;
  }

  const nominalAnnual = r * 12 * 100;
  const effectiveAnnual = (Math.pow(1 + r, 12) - 1) * 100;
  const isOverCap = nominalAnnual > 36.0;

  box.innerHTML = `
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:14px;">
      <div style="background:var(--slate-100); padding:10px 12px; border-radius:8px;">
        <div style="font-size:12px; color:var(--slate-600);">เงินที่ได้รับจริงสุทธิ</div>
        <div style="font-size:19px; font-weight:700;">${netReceived.toLocaleString()} บาท</div>
      </div>
      <div style="background:var(--slate-100); padding:10px 12px; border-radius:8px;">
        <div style="font-size:12px; color:var(--slate-600);">ยอดชำระคืนรวมทั้งหมด</div>
        <div style="font-size:19px; font-weight:700;">${totalPaid.toLocaleString()} บาท</div>
      </div>
    </div>

    <div style="padding:16px; border-radius:10px; background:${isOverCap ? "var(--red-50)" : "var(--green-50)"}; border:1px solid ${isOverCap ? "#FECACA" : "#A7F3D0"}; margin-bottom:14px;">
      <div style="font-size:13px; color:var(--slate-700);">อัตราดอกเบี้ยที่แท้จริงแบบลดต้นลดดอก (เทียบรายปี)</div>
      <div style="font-size:30px; font-weight:700; color:${isOverCap ? "var(--red-600)" : "var(--green-600)"};">
        ${nominalAnnual.toFixed(2)}% ต่อปี
      </div>
      <div style="font-size:12.5px; color:var(--slate-600);">
        (Effective Compounded EIR: ${effectiveAnnual.toFixed(2)}% ต่อปี · ดอกเบี้ย+ค่าธรรมเนียมรวม ${totalCost.toLocaleString()} บาท)
      </div>
      <div style="margin-top:8px; font-weight:700; color:${isOverCap ? "var(--red-700)" : "var(--green-600)"};">
        ${isOverCap
          ? "🚨 เกินเพดานกฎหมายพิโกไฟแนนซ์ (36% ต่อปี)! เข้าข่ายคิดดอกเบี้ยเกินเพดาน"
          : "✅ ไม่เกินเพดานกฎหมายพิโกไฟแนนซ์ (36% ต่อปี)"}
      </div>
    </div>

    ${isOverCap ? `
      <button class="btn btn-danger btn-block" style="padding:11px;" onclick="openComplaintForm({issue:'over_interest'})">
        📢 ดอกเบี้ยเกินเพดาน 36% — กดแจ้งเรื่องร้องเรียนทันที
      </button>
    ` : ""}
  `;
}

// Enter key support for search & tracking
document.addEventListener("DOMContentLoaded", () => {
  initApp();
  document.getElementById("public-search-input")?.addEventListener("keydown", e => {
    if (e.key === "Enter") loadPublicOperators();
  });
  document.getElementById("track-input")?.addEventListener("keydown", e => {
    if (e.key === "Enter") lookupCase();
  });
});


// ==================== TRAFFY FONDUE TRACKING INTERACTIONS ====================
async function postTraffyComment(caseCode) {
  const inp = document.getElementById("traffy-comment-input");
  const msg = (inp?.value || "").trim();
  if (!msg) {
    showToast("กรุณาพิมพ์ข้อความก่อนส่ง");
    return;
  }
  const res = await fetch(`/api/cases/${encodeURIComponent(caseCode)}/comment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: msg })
  });
  if (res.ok) {
    showToast("ส่งข้อมูลเพิ่มเติมเข้าสู่ไทม์ไลน์แล้ว");
    lookupCase(caseCode);
  } else {
    showToast("ส่งข้อความไม่สำเร็จ");
  }
}

function selectTraffyStar(n) {
  const wrap = document.getElementById("traffy-stars-wrap");
  if (!wrap) return;
  wrap.dataset.selected = String(n);
  wrap.querySelectorAll(".traffy-star-btn").forEach(btn => {
    btn.classList.toggle("active", parseInt(btn.dataset.star, 10) <= n);
  });
}

async function submitTraffyRating(caseCode) {
  const wrap = document.getElementById("traffy-stars-wrap");
  const rating = parseInt(wrap?.dataset.selected || "0", 10);
  if (!rating) {
    showToast("กรุณากดเลือกจำนวนดาว (1–5 ดาว) ก่อนส่งประเมิน");
    return;
  }
  const feedback = document.getElementById("traffy-feedback-input")?.value.trim() || "";
  const res = await fetch(`/api/cases/${encodeURIComponent(caseCode)}/rate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ rating, feedback })
  });
  if (res.ok) {
    showToast(`ขอบคุณสำหรับการประเมิน ${rating}/5 ดาว`);
    lookupCase(caseCode);
  } else {
    showToast("บันทึกการประเมินไม่สำเร็จ");
  }
}

async function toggleLineNotify(caseCode, enabled) {
  const res = await fetch(`/api/cases/${encodeURIComponent(caseCode)}/notify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ enabled: Boolean(enabled) })
  });
  if (res.ok) {
    showToast(enabled ? "เปิดรับการแจ้งเตือนสถานะผ่าน LINE/SMS แล้ว" : "ปิดการแจ้งเตือนสถานะแล้ว");
    lookupCase(caseCode);
  }
}


// ==================== BANGKOK.TRAFFY.IN.TH STYLE DASHBOARD & API SYNC ====================
const TRAFFY_UI = {
  statusFilter: "all",
  mapMode: "marker",
  cases: [],
};

const TRAFFY_BUCKET_META = {
  pending:     { label: "รอรับเรื่อง", color: "#EF4444", pillBg: "#FEE2E2", pillInk: "#991B1B" },
  in_progress: { label: "ดำเนินการ", color: "#F59E0B", pillBg: "#FEF3C7", pillInk: "#92400E" },
  forwarded:   { label: "ส่งต่อ", color: "#3B82F6", pillBg: "#DBEAFE", pillInk: "#1E40AF" },
  done:        { label: "เสร็จสิ้น", color: "#22C55E", pillBg: "#DCFCE7", pillInk: "#166534" },
};

function toggleTraffyApiPanel() {
  const el = document.getElementById("traffy-api-panel");
  if (!el) return;
  el.style.display = el.style.display === "none" ? "block" : "none";
}

function filterTraffyStatus(st) {
  TRAFFY_UI.statusFilter = st;
  document.querySelectorAll("#bkk-status-pills .bkk-stat-pill").forEach(btn => {
    btn.classList.toggle("active-filter", btn.dataset.st === st);
  });
  loadTraffyDashboard();
}

function setTraffyMapMode(mode) {
  TRAFFY_UI.mapMode = mode;
  document.getElementById("traffy-mode-marker")?.classList.toggle("active", mode === "marker");
  document.getElementById("traffy-mode-heat")?.classList.toggle("active", mode === "heat");
  renderTraffyStatusMap();
}

function searchTraffyOrCase() {
  const q = (document.getElementById("track-input")?.value || "").trim();
  if (/^PC-\d{4}-\d+$/i.test(q)) {
    lookupCase(q);
  }
  loadTraffyDashboard();
}

async function loadTraffyDashboard() {
  const q = (document.getElementById("track-input")?.value || "").trim();
  const province = document.getElementById("traffy-prov-filter")?.value || "all";
  const params = new URLSearchParams({ status: TRAFFY_UI.statusFilter, province, q });
  const res = await fetch(`/api/public/cases?${params.toString()}`);
  if (!res.ok) return;
  const data = await res.json();
  TRAFFY_UI.cases = data.cases || [];

  const c = data.counts || {};
  const tot = Math.max(1, c.total || 0);
  const pct = n => `${Math.round(((n || 0) / tot) * 100)}%`;

  // Single-line KPI summary strip (exact bangkok.traffy.in.th style)
  const kpiEl = document.getElementById("bkk-kpi-strip");
  if (kpiEl) {
    kpiEl.innerHTML = `
      <span><b>ธ.ค. 69 สศค. 1359</b> รับแจ้ง <b style="color:#15803D; text-decoration:underline;">${c.total || 0} เรื่อง</b></span>
      <span>|</span>
      <span>พอใจการแก้ไข <b>${data.satisfaction_pct}%</b></span>
      <span>|</span>
      <span>ปกติรับเรื่องใน <b>2 ชม. 15 น.</b></span>
      <span>|</span>
      <span>ปกติตรวจสอบเบื้องต้นใน <b>3 วัน</b></span>
      <span>|</span>
      <span style="color:#D97706; font-weight:700;">★★★★★ ${data.avg_rating} <span style="color:#6B7280; font-weight:400;">(${data.rating_count || 0} เรื่อง)</span></span>
    `;
  }

  // Update 6 oversized status pills
  const setTxt = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  setTxt("bkk-cnt-pending", `${c.pending || 0} (${pct(c.pending)})`);
  setTxt("bkk-cnt-in_progress", `${c.in_progress || 0} (${pct(c.in_progress)})`);
  setTxt("bkk-cnt-forwarded", `${c.forwarded || 0} (${pct(c.forwarded)})`);
  setTxt("bkk-cnt-done", `${c.done || 0} (${pct(c.done)})`);
  setTxt("bkk-cnt-unsatisfied", `${c.unsatisfied || 0}`);
  setTxt("bkk-cnt-satisfied", `${c.satisfied || 0}`);
  setTxt("bkk-cnt-all", `${c.total || 0} (100%)`);

  // Render 3-column ticket card feed
  const feedEl = document.getElementById("bkk-ticket-feed");
  setTxt("bkk-feed-count", `แสดง ${TRAFFY_UI.cases.length} รายการ`);
  if (feedEl) {
    if (!TRAFFY_UI.cases.length) {
      feedEl.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:24px; color:#6B7280; background:#fff; border-radius:12px; border:1px solid #E5E7EB;">ไม่พบเรื่องร้องเรียนตามเงื่อนไขที่เลือก</div>`;
    } else {
      feedEl.innerHTML = TRAFFY_UI.cases.map(item => {
        const meta = TRAFFY_BUCKET_META[item.status_bucket] || TRAFFY_BUCKET_META.pending;
        const isSel = APP.currentCase && APP.currentCase.case_code === item.case_code;
        const stars = item.citizen_rating ? `<span style="color:#F59E0B; font-size:13px;">${"★".repeat(item.citizen_rating)}</span>` : "";
        return `
          <div class="bkk-ticket-card st-${esc(item.status_bucket)} ${isSel ? "selected-card" : ""}" onclick="lookupCase('${esc(item.case_code)}'); document.getElementById('tracking-result-area')?.scrollIntoView({behavior:'smooth'});">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px;">
                <b style="color:#1E1B57; font-size:14px;">${esc(item.case_code)}</b>
                <span class="badge" style="background:${meta.pillBg}; color:${meta.pillInk};">${meta.label}</span>
              </div>
              <div style="font-size:12px; color:#6B7280; margin-bottom:6px;">
                📍 ${esc(item.province_name)} · แจ้ง ${esc(item.created_at)} ${stars}
              </div>
              <div style="font-size:13px; color:#1F2937; line-height:1.45; margin-bottom:8px;">
                ${esc(item.description || "-")}
              </div>
              <div style="font-size:12px; color:#4B5563;">
                <b>ดำเนินการ:</b> ${esc(item.officer_advice || "รอเจ้าหน้าที่ตรวจสอบ")}
              </div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid #F3F4F6; padding-top:8px;">
              <span class="badge badge-slate" style="font-size:11.5px;">${esc(item.short_label)}</span>
              <span style="font-size:12px; color:#5C60A8; font-weight:600;">ดูไทม์ไลน์ →</span>
            </div>
          </div>
        `;
      }).join("");
    }
  }

  renderTraffyStatusMap();
}

function renderTraffyStatusMap() {
  const svg = document.getElementById("traffy-status-map");
  if (!svg || typeof THAILAND_MAINLAND_GEO === "undefined" || typeof projectGeo !== "function") return;

  const mainlandPath = geoPolyToSvgPath(THAILAND_MAINLAND_GEO);
  const phuketPath = geoPolyToSvgPath(PHUKET_ISLAND_GEO);
  const samuiPath = geoPolyToSvgPath(SAMUI_ISLAND_GEO);

  let pinsHtml = "";
  TRAFFY_UI.cases.forEach((item, idx) => {
    let lat = item.lat, lng = item.lng;
    if (!lat || !lng) {
      const provObj = APP.provinces.find(p => p.name === item.province_name);
      const geo = provObj && PROVINCE_GEO[provObj.id];
      if (geo) { lat = geo[0]; lng = geo[1]; }
    }
    if (!lat || !lng) return;
    // Slight deterministic jitter so multiple complaints in same province are both visible
    const jLat = lat + (((idx % 5) - 2) * 0.08);
    const jLng = lng + ((((idx * 3) % 5) - 2) * 0.08);
    const [cx, cy] = projectGeo(jLng, jLat);
    const meta = TRAFFY_BUCKET_META[item.status_bucket] || TRAFFY_BUCKET_META.pending;

    if (TRAFFY_UI.mapMode === "heat") {
      pinsHtml += `<circle cx="${cx}" cy="${cy}" r="18" fill="${meta.color}" opacity="0.26" pointer-events="none"></circle>`;
      pinsHtml += `<circle cx="${cx}" cy="${cy}" r="8" fill="${meta.color}" opacity="0.55" style="cursor:pointer;" onclick="lookupCase('${esc(item.case_code)}')"><title>${esc(item.case_code)} (${esc(item.province_name)})</title></circle>`;
    } else {
      pinsHtml += `<circle cx="${cx}" cy="${cy}" r="6.5" fill="${meta.color}" stroke="#FFFFFF" stroke-width="1.8" style="cursor:pointer;" onclick="lookupCase('${esc(item.case_code)}')"><title>${esc(item.case_code)} · ${esc(item.issue_label)} (${esc(item.province_name)})</title></circle>`;
    }
  });

  svg.innerHTML = `
    <path d="${mainlandPath}" fill="#FFFFFF" stroke="#5C60A8" stroke-width="1.5" stroke-linejoin="round" />
    <path d="${phuketPath}" fill="#FFFFFF" stroke="#5C60A8" stroke-width="1.3" />
    <path d="${samuiPath}" fill="#FFFFFF" stroke="#5C60A8" stroke-width="1.3" />
    ${pinsHtml}
  `;
}

async function triggerTraffyApiSync() {
  const code = (APP.currentCase && APP.currentCase.case_code) || "PC-2569-000123";
  const res = await fetch("/api/traffy/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ case_code: code })
  });
  const data = await res.json();
  if (!res.ok) {
    showToast(data.error || "ซิงก์ไม่สำเร็จ");
    return;
  }
  const jsonBox = document.getElementById("traffy-api-json");
  if (jsonBox) {
    jsonBox.textContent = `HTTP 200 OK · Synced with Traffy Fondue Open API (${data.synced_at})\n` +
      JSON.stringify(data.webhook_payload, null, 2);
  }
  showToast(`ซิงก์สถานะเคส ${code} กับ Traffy Fondue API สำเร็จ!`);
  lookupCase(code);
  loadTraffyDashboard();
}
