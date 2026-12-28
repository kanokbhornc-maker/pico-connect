// Global app state
const APP = {
  provinces: [],
  issues: [],
  caseSteps: [],
  selectedProvinceId: "nakhon-si-thammarat",
  publicStatusFilter: "active",
  uploadedFiles: [], // { checklist_item, name, type, size, data_base64 }
  thaid: { verified: false, provider: "manual", provider_label: "", ref: "", full_name: "", national_id: "", masked_id: "" },
  pendingComplaintPayload: null,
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
    if (!APP.currentCase) {
      lookupCase("PC-2569-000123");
    }
  }
  if (viewName === "officer" && typeof openOfficerView === "function") {
    openOfficerView();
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
  provSel.innerHTML = sortedProvs.map(p => `<option value="${p.id}" ${p.id === "nakhon-si-thammarat" ? "selected" : ""}>${esc(p.name)}</option>`).join("");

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

// ==================== 3-CHANNEL e-KYC POP-UP (เป๋าตัง / ทางรัฐ / ThaiD) ====================
const KYC_CHANNELS = {
  paotang: {
    id: "paotang",
    name: "เป๋าตัง (Paotang ID)",
    org: "ธนาคารกรุงไทย · เชื่อมต่อยืนยันตัวตนดิจิทัล",
    icon: "💙",
    color: "#009FE3",
    bg: "#E6F6FD",
    sampleNid: "1809900412581",
    sampleName: "นายสมศักดิ์ เป๋าตังยืนยัน"
  },
  thangrat: {
    id: "thangrat",
    name: "ทางรัฐ (Thang Rat)",
    org: "สำนักงานพัฒนารัฐบาลดิจิทัล (DGA)",
    icon: "🏛️",
    color: "#0F766E",
    bg: "#E6FAF8",
    sampleNid: "1800500821194",
    sampleName: "นางสาวสุพัตรา ทางรัฐยืนยัน"
  },
  thaid: {
    id: "thaid",
    name: "ThaiD (กรมการปกครอง)",
    org: "กระทรวงมหาดไทย · DOPA Digital Identity",
    icon: "🪪",
    color: "#1B365D",
    bg: "#EAF0FA",
    sampleNid: "1100800123456",
    sampleName: "นายสมหมาย ยืนยันสิทธิ์"
  }
};

function openKycModal() {
  const cardsHtml = Object.values(KYC_CHANNELS).map(ch => `
    <button type="button" class="kyc-channel-card" style="border-color:${ch.color}; background:${ch.bg};" onclick="openKycChannelStep('${ch.id}')">
      <div style="font-size:28px; margin-bottom:6px;">${ch.icon}</div>
      <div style="font-weight:700; font-size:15px; color:${ch.color};">${esc(ch.name)}</div>
      <div style="font-size:12px; color:var(--slate-600); margin-top:4px;">${esc(ch.org)}</div>
      <div style="margin-top:10px; font-size:12px; font-weight:700; color:${ch.color};">เลือกช่องทางนี้ →</div>
    </button>
  `).join("");

  openModal("🔐 เลือกช่องทางยืนยันตัวตนดิจิทัล (e-KYC)", `
    <div style="font-size:13.5px; color:var(--slate-600); margin-bottom:14px;">
      เลือกแอปพลิเคชันภาครัฐที่ท่านใช้งานเพื่อเชื่อมต่อและดึงข้อมูลยืนยันตัวตนอัตโนมัติ (Prototype Simulation)
    </div>
    <div class="kyc-channel-grid">${cardsHtml}</div>
    <div style="margin-top:14px; display:flex; justify-content:flex-end;">
      <button type="button" class="btn" onclick="closeModal()">ยกเลิก (กรอกข้อมูลด้วยตนเอง)</button>
    </div>
  `);
}

function openKycChannelStep(providerId) {
  const ch = KYC_CHANNELS[providerId] || KYC_CHANNELS.thaid;
  openModal(`ยืนยันตัวตนผ่าน ${ch.name}`, `
    <div style="text-align:center; padding:6px 0 14px;">
      <div style="display:inline-block; padding:12px 20px; background:${ch.color}; color:#fff; border-radius:12px; font-weight:700; font-size:16px; margin-bottom:10px;">
        ${ch.icon} ${esc(ch.name)}
      </div>
      <div style="font-size:13px; color:var(--slate-600);">
        ${esc(ch.org)} · กรอกเลขบัตรประชาชนจำลอง 13 หลัก หรือกดยืนยันเพื่อทดสอบดึงข้อมูล
      </div>
    </div>
    <div class="form-group">
      <label class="form-label">เลขประจำตัวประชาชน 13 หลัก (จำลอง)</label>
      <input id="kyc-nid" class="input" value="${ch.sampleNid}" maxlength="13" />
    </div>
    <div class="form-group">
      <label class="form-label">ชื่อ-นามสกุล</label>
      <input id="kyc-fullname" class="input" value="${esc(ch.sampleName)}" />
    </div>
    <div style="display:flex; gap:8px; justify-content:space-between; margin-top:16px; flex-wrap:wrap;">
      <button type="button" class="btn" onclick="openKycModal()">← เปลี่ยนช่องทาง e-KYC</button>
      <div style="display:flex; gap:8px;">
        <button type="button" class="btn" onclick="closeModal()">ยกเลิก</button>
        <button type="button" class="btn btn-primary" style="background:${ch.color}; border-color:${ch.color};" onclick="confirmKyc('${ch.id}')">ยืนยันตัวตนผ่าน ${esc(ch.name)}</button>
      </div>
    </div>
  `);
}

async function confirmKyc(providerId) {
  const nid = document.getElementById("kyc-nid").value.trim();
  const fullName = document.getElementById("kyc-fullname").value.trim();
  const res = await fetch("/api/thaid/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ national_id: nid, full_name: fullName, provider: providerId })
  });
  const data = await res.json();
  if (!res.ok) {
    showToast(data.error || "ยืนยันตัวตนไม่สำเร็จ");
    return;
  }
  APP.thaid = {
    verified: true,
    provider: data.provider || providerId,
    provider_label: data.provider_label || providerId,
    ref: data.thaid_ref,
    full_name: data.full_name,
    national_id: data.national_id || nid,
    masked_id: data.masked_id
  };
  document.getElementById("thaid-status-text").innerHTML =
    `<span style="color:var(--green-600); font-weight:700;">✓ ยืนยันตัวตนผ่าน ${esc(APP.thaid.provider_label)} แล้ว (${esc(data.full_name)} · Ref: ${esc(data.thaid_ref)})</span>`;
  document.getElementById("cmp-name").value = data.full_name;
  const nidInput = document.getElementById("cmp-national-id");
  if (nidInput) nidInput.value = data.national_id || nid;
  closeModal();
  showToast(`ยืนยันตัวตนผ่าน ${APP.thaid.provider_label} สำเร็จและกรอกข้อมูลให้อัตโนมัติ`);
}

// ==================== SPEECH-TO-TEXT (THAI, EDITABLE) ====================
let STT_RECOGNITION = null;
let STT_LISTENING = false;

function toggleSpeechToText() {
  const btn = document.getElementById("stt-toggle-btn");
  const statusEl = document.getElementById("stt-status-bar");
  const textarea = document.getElementById("cmp-description");
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRec) {
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:#B45309; font-weight:600;">⚠️ เบราว์เซอร์นี้ไม่รองรับ Web Speech API (แนะนำใช้ Chrome / Edge / Safari) — ท่านสามารถพิมพ์รายละเอียดในช่องด้านบนได้ตามปกติ</span>`;
    }
    showToast("เบราว์เซอร์นี้ไม่รองรับการแปลงเสียงเป็นข้อความ");
    return;
  }

  if (STT_LISTENING && STT_RECOGNITION) {
    STT_RECOGNITION.stop();
    return;
  }

  const rec = new SpeechRec();
  rec.lang = "th-TH";
  rec.continuous = true;
  rec.interimResults = true;
  STT_RECOGNITION = rec;

  let baseText = textarea.value;
  if (baseText && !baseText.endsWith(" ")) baseText += " ";

  rec.onstart = () => {
    STT_LISTENING = true;
    if (btn) {
      btn.classList.add("listening");
      btn.textContent = "⏹️ กำลังฟังเสียงภาษาไทย... (กดเพื่อหยุด)";
    }
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:#DC2626; font-weight:700;">🔴 กำลังบันทึกเสียงและแปลงเป็นข้อความภาษาไทย... เมื่อพูดเสร็จสามารถพิมพ์แก้ไขคำที่แปลงผิดได้ทันที</span>`;
    }
  };

  rec.onresult = (event) => {
    let finalTranscript = "";
    let interimTranscript = "";
    for (let i = 0; i < event.results.length; i++) {
      const piece = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalTranscript += piece;
      else interimTranscript += piece;
    }
    textarea.value = baseText + finalTranscript + interimTranscript;
  };

  rec.onerror = (event) => {
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:#B45309;">⚠️ ไม่สามารถรับเสียงได้ (${esc(event.error)}) — ท่านสามารถพิมพ์แก้ไขรายละเอียดได้ตามปกติ</span>`;
    }
  };

  rec.onend = () => {
    STT_LISTENING = false;
    if (btn) {
      btn.classList.remove("listening");
      btn.textContent = "🎙️ พูดเพื่อพิมพ์ข้อความ (Speech-to-Text)";
    }
    if (statusEl) {
      statusEl.innerHTML = `<span style="color:var(--green-600); font-weight:600;">✓ หยุดรับเสียงแล้ว — ท่านสามารถพิมพ์ตรวจสอบและแก้ไขคำในช่องรายละเอียดด้านบนได้ทันที</span>`;
    }
    textarea.focus();
  };

  try {
    rec.start();
  } catch (err) {
    showToast("ไม่สามารถเปิดไมโครโฟนได้");
  }
}

// ==================== COMPLAINT FORM -> SUMMARY DOCUMENT + SIGN-OFF + PDPA ====================
function getThaiNowTimestamp() {
  const now = new Date();
  const beYear = now.getFullYear() + 543;
  const pad = n => String(n).padStart(2, "0");
  return `${beYear}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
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
  const circumstanceVal = document.getElementById("cmp-circumstance")?.value || "";
  const descVal = document.getElementById("cmp-description").value.trim();

  if (!APP.thaid.verified) {
    const digits = nidVal.replace(/\D/g, "");
    if (!nameVal || digits.length !== 13 || !phoneVal || !addrVal) {
      showToast("กรุณากรอก ชื่อ-นามสกุล เลขบัตรประชาชน 13 หลัก เบอร์โทร และที่อยู่ตามทะเบียนบ้านให้ครบถ้วน (หรือยืนยันผ่าน e-KYC)");
      return;
    }
  }

  const provId = document.getElementById("cmp-province").value;
  const prov = APP.provinces.find(p => p.id === provId);
  const opSel = document.getElementById("cmp-operator");
  const opVal = opSel.value;
  const operatorId = opVal === "custom" ? null : parseInt(opVal, 10);
  const customOpName = document.getElementById("cmp-operator-custom").value.trim();
  const opDisplayName = operatorId ? (opSel.options[opSel.selectedIndex]?.text || "") : (customOpName || "ผู้ประกอบการไม่ระบุชื่อ / แอบอ้าง");
  const issueObj = APP.issues.find(i => i.id === issueType);
  const issueDisplayLabel = issueType === "other" && issueCustom ? `อื่นๆ: ${issueCustom}` : (issueObj ? issueObj.label : issueType);

  APP.pendingComplaintPayload = {
    issue_type: issueType,
    issue_custom: issueCustom,
    issue_display: issueDisplayLabel,
    circumstance: circumstanceVal,
    operator_id: operatorId,
    operator_name: operatorId ? "" : (customOpName || "ผู้ประกอบการไม่ระบุชื่อ / แอบอ้าง"),
    operator_display: opDisplayName,
    province_name: prov ? prov.name : "นครศรีธรรมราช",
    description: descVal,
    complainant_name: nameVal || APP.thaid.full_name,
    complainant_national_id: nidVal || APP.thaid.national_id || "",
    complainant_phone: phoneVal,
    complainant_address: addrVal,
    complainant_work_address: workAddrVal,
    kyc_provider: APP.thaid.verified ? (APP.thaid.provider || "thaid") : "manual",
    kyc_label: APP.thaid.verified ? (APP.thaid.provider_label || "ThaiD") : "กรอกข้อมูลด้วยตนเอง",
    thaid_verified: APP.thaid.verified,
    thaid_ref: APP.thaid.ref || "",
    files: APP.uploadedFiles
  };

  openComplaintSummaryModal(APP.pendingComplaintPayload);
}

let SIGNOFF_CLOCK_TIMER = null;

function openComplaintSummaryModal(p) {
  const ts = getThaiNowTimestamp();
  const filesListHtml = p.files.map((f, i) => `<div>${i + 1}. [${esc(f.checklist_item)}] ${esc(f.name)}</div>`).join("");

  openModal("📄 สรุปบันทึกคำร้องเรียน (Document Preview, PDPA & Sign-Off)", `
    <div id="printable-complaint-doc" class="doc-summary-paper">
      <div style="text-align:center; border-bottom:2px solid #02449B; padding-bottom:10px; margin-bottom:12px;">
        <div style="font-size:15px; font-weight:700; color:#02449B;">บันทึกคำร้องเรียนสินเชื่อรายย่อยระดับจังหวัดภายใต้การกำกับ (พิโกไฟแนนซ์)</div>
        <div style="font-size:12px; color:#475569;">สำนักงานเศรษฐกิจการคลัง (สศค.) กระทรวงการคลัง · ศูนย์แจ้งการเงินนอกระบบ สายด่วน 1359</div>
      </div>

      <div style="font-size:13px; line-height:1.7; color:#0F172A;">
        <div><b>วันที่/เวลาจัดทำเอกสาร (Timestamp):</b> <span id="doc-live-timestamp" style="color:#02449B; font-weight:700;">${esc(ts)}</span></div>
        <hr style="border:none; border-top:1px dashed #CBD5E1; margin:8px 0;" />
        <div><b>1. ข้อมูลผู้ร้องเรียน</b></div>
        <div style="padding-left:12px;">
          • ชื่อ-นามสกุล: <b>${esc(p.complainant_name)}</b><br/>
          • เลขประจำตัวประชาชน: <b>${esc(p.complainant_national_id || "-")}</b><br/>
          • ช่องทางยืนยันตัวตน (KYC): <b>${esc(p.kyc_label)}</b> ${p.thaid_ref ? `(Ref: ${esc(p.thaid_ref)})` : ""}<br/>
          • เบอร์โทรศัพท์: <b>${esc(p.complainant_phone)}</b><br/>
          • ที่อยู่ตามทะเบียนบ้าน: ${esc(p.complainant_address || "-")}<br/>
          ${p.complainant_work_address ? `• ที่อยู่ที่ทำงาน: ${esc(p.complainant_work_address)}<br/>` : ""}
        </div>

        <div style="margin-top:8px;"><b>2. ข้อมูลเรื่องร้องเรียนและพฤติการณ์</b></div>
        <div style="padding-left:12px;">
          • ประเด็นที่ร้องเรียน: <b>${esc(p.issue_display)}</b><br/>
          • จังหวัดที่เกิดเหตุ: <b>${esc(p.province_name)}</b><br/>
          • ผู้ประกอบการที่ถูกร้องเรียน: <b>${esc(p.operator_display)}</b><br/>
          ${p.circumstance ? `• พฤติการณ์ที่ควรทราบ: <b>${esc(p.circumstance)}</b><br/>` : ""}
          • รายละเอียดเหตุการณ์: ${esc(p.description)}
        </div>

        <div style="margin-top:8px;"><b>3. รายการเอกสารหลักฐานประกอบ (${p.files.length} ไฟล์)</b></div>
        <div style="padding-left:12px;">${filesListHtml}</div>
      </div>
    </div>

    <!-- PDPA Consent -->
    <div style="margin-top:12px; padding:12px; background:#F0F9FF; border:1px solid #BAE6FD; border-radius:8px; font-size:13px;">
      <label style="display:flex; align-items:flex-start; gap:8px; cursor:pointer;">
        <input id="doc-pdpa-consent" type="checkbox" style="margin-top:3px; width:16px; height:16px;" onchange="updateSignoffSubmitState()" />
        <span>
          <b>ยินยอมตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA) <span style="color:#DC2626;">*</span></b><br/>
          <span style="font-size:12px; color:#334155;">ข้าพเจ้ายินยอมให้สำนักงานเศรษฐกิจการคลัง (สศค.) เก็บรวบรวม ใช้ และเปิดเผยข้อมูลส่วนบุคคลและเอกสารหลักฐานที่แนบไว้ เพื่อประโยชน์ในการตรวจสอบข้อเท็จจริง กำกับดูแลผู้ประกอบธุรกิจ และประสานงานกับหน่วยงานบังคับใช้กฎหมายที่เกี่ยวข้อง</span>
        </span>
      </label>
    </div>

    <!-- Electronic Sign-Off + Timestamp -->
    <div style="margin-top:10px; padding:12px; background:#FFFBEB; border:1px solid #FDE68A; border-radius:8px; font-size:13px;">
      <div style="font-weight:700; color:#92400E; margin-bottom:6px;">✍️ ลงลายมือชื่ออิเล็กทรอนิกส์รับรองความถูกต้อง (Electronic Sign-Off) <span style="color:#DC2626;">*</span></div>
      <div style="display:grid; grid-template-columns:1fr auto; gap:8px; align-items:center; margin-bottom:8px;">
        <input id="doc-signoff-name" class="input" type="text" placeholder="พิมพ์ชื่อ-นามสกุลเพื่อลงนามรับรอง" value="${esc(p.complainant_name)}" oninput="updateSignoffSubmitState()" />
        <span style="font-size:12px; color:#78350F; white-space:nowrap;">🕒 <b id="signoff-ts-badge">${esc(ts)}</b></span>
      </div>
      <label style="display:flex; align-items:flex-start; gap:8px; cursor:pointer; font-size:12.5px; color:#78350F;">
        <input id="doc-truth-check" type="checkbox" style="margin-top:2px; width:15px; height:15px;" onchange="updateSignoffSubmitState()" />
        <span>ข้าพเจ้าขอรับรองว่าข้อความและเอกสารหลักฐานทั้งหมดเป็นความจริงทุกประการ</span>
      </label>
    </div>

    <div style="margin-top:14px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
      <button type="button" class="btn" onclick="printComplaintSummaryDoc()">🖨️ พิมพ์ / บันทึกเอกสาร PDF</button>
      <div style="display:flex; gap:8px;">
        <button type="button" class="btn" onclick="closeModal()">กลับไปแก้ไข</button>
        <button type="button" id="doc-final-submit-btn" class="btn btn-primary" disabled onclick="finalizeComplaintSubmission()">
          ✅ ยืนยันลงนามและส่งเรื่องร้องเรียน
        </button>
      </div>
    </div>
  `);

  clearInterval(SIGNOFF_CLOCK_TIMER);
  SIGNOFF_CLOCK_TIMER = setInterval(() => {
    const t = getThaiNowTimestamp();
    const el1 = document.getElementById("doc-live-timestamp");
    const el2 = document.getElementById("signoff-ts-badge");
    if (!el1 && !el2) {
      clearInterval(SIGNOFF_CLOCK_TIMER);
      return;
    }
    if (el1) el1.textContent = t;
    if (el2) el2.textContent = t;
  }, 1000);
}

function updateSignoffSubmitState() {
  const pdpa = document.getElementById("doc-pdpa-consent")?.checked;
  const truth = document.getElementById("doc-truth-check")?.checked;
  const signName = (document.getElementById("doc-signoff-name")?.value || "").trim();
  const btn = document.getElementById("doc-final-submit-btn");
  if (btn) btn.disabled = !(pdpa && truth && signName.length >= 2);
}

function printComplaintSummaryDoc() {
  const docEl = document.getElementById("printable-complaint-doc");
  const signName = (document.getElementById("doc-signoff-name")?.value || "").trim();
  const ts = getThaiNowTimestamp();
  if (!docEl) return;
  const w = window.open("", "_blank", "width=820,height=720");
  if (!w) { showToast("กรุณาอนุญาต Pop-up เพื่อพิมพ์เอกสาร PDF"); return; }
  w.document.write(`<!doctype html><html lang="th"><head><meta charset="utf-8"/><title>สรุปบันทึกคำร้องเรียน สศค. 1359</title>
    <style>body{font-family:'Sarabun',sans-serif;padding:32px;color:#0f172a;line-height:1.7;} .sig{margin-top:28px;border-top:1px solid #cbd5e1;padding-top:14px;}</style>
    </head><body>${docEl.innerHTML}<div class="sig"><b>ลงลายมือชื่ออิเล็กทรอนิกส์:</b> ${esc(signName || "-")}<br/><b>วันเวลาที่ลงนาม (Timestamp):</b> ${esc(ts)}<br/><b>สถานะความยินยอม PDPA:</b> ยินยอมตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562</div></body></html>`);
  w.document.close();
  w.focus();
  w.print();
}

async function finalizeComplaintSubmission() {
  const p = APP.pendingComplaintPayload;
  if (!p) return;

  const pdpaChecked = Boolean(document.getElementById("doc-pdpa-consent")?.checked);
  const signName = (document.getElementById("doc-signoff-name")?.value || "").trim();
  const signTs = getThaiNowTimestamp();

  if (!pdpaChecked || !signName) {
    showToast("กรุณากดยินยอม PDPA และลงลายมือชื่อก่อนส่งคำร้อง");
    return;
  }

  const finalPayload = {
    ...p,
    pdpa_consent: true,
    signoff_name: signName,
    signoff_timestamp: signTs
  };

  const btn = document.getElementById("doc-final-submit-btn");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "กำลังส่งเรื่องร้องเรียน...";
  }

  try {
    const res = await fetch("/api/complaints", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(finalPayload)
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "ส่งเรื่องไม่สำเร็จ");
      if (btn) {
        btn.disabled = false;
        btn.textContent = "✅ ยืนยันลงนามและส่งเรื่องร้องเรียน";
      }
      return;
    }

    clearInterval(SIGNOFF_CLOCK_TIMER);
    closeModal();
    APP.pendingComplaintPayload = null;
    APP.uploadedFiles = [];
    document.getElementById("cmp-description").value = "";
    const circEl = document.getElementById("cmp-circumstance");
    if (circEl) circEl.value = "";
    renderEvidenceChecklist();

    showToast(`ลงนามและส่งเรื่องร้องเรียนสำเร็จ! เลขเคส ${data.case_code}`);
    switchView("tracking");
    lookupCase(data.case_code);
  } catch (err) {
    showToast("เกิดข้อผิดพลาดในการส่งคำร้อง");
    if (btn) {
      btn.disabled = false;
      btn.textContent = "✅ ยืนยันลงนามและส่งเรื่องร้องเรียน";
    }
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

  const caseStatus = data.step >= 5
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

  area.innerHTML = `
    <div class="card">
      <!-- Case Status Banner -->
      <div class="traffy-ticket-banner">
        <div>
          <div style="font-size:12px; opacity:0.88;">🎫 สถานะเรื่องร้องเรียน สศค. 1359</div>
          <h2 style="margin:3px 0 4px; font-size:21px; color:#fff;">เลขเคส ${esc(data.case_code)}</h2>
          <div style="font-size:13.5px; opacity:0.95;">
            ประเด็น: <b>${esc(data.issue_label)}</b> · จังหวัด${esc(data.province_name)} · ผู้ประกอบการ: <b>${esc(data.linked_operator_name || data.operator_name_input)}</b>
          </div>
        </div>
        <div style="text-align:right; display:flex; flex-direction:column; align-items:flex-end; gap:8px;">
          <span class="traffy-status-pill ${caseStatus.cls}">${caseStatus.label}</span>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <span class="badge" style="background:rgba(255,255,255,0.2); color:#fff;">${data.thaid_verified ? "🪪 ยืนยัน ThaiD" : "📝 ยืนยันข้อมูลตนเอง"}</span>
          </div>
        </div>
      </div>

      <!-- 5-Step Progress Stepper -->
      <div class="stepper">${stepsHtml}</div>

      <!-- 2-Column Layout: Left = Timeline + Follow-up | Right = Officer Advice + Evidence -->
      <div class="traffy-layout">
        <div>
          <h3 style="margin:0 0 8px; font-size:15.5px; color:var(--brand);">🕒 ประวัติการดำเนินงาน</h3>
          <div class="traffy-timeline">${timelineHtml}</div>

          <!-- Citizen Follow-up Box -->
          <div style="margin-top:12px; padding:12px; background:#F8FAFE; border:1px solid var(--border); border-radius:10px;">
            <div style="font-weight:700; font-size:13px; color:var(--brand); margin-bottom:6px;">💬 แจ้งข้อมูลเพิ่มเติมถึงเจ้าหน้าที่ สศค.</div>
            <div style="display:flex; gap:8px;">
              <input id="case-comment-input" class="input" placeholder="พิมพ์ข้อความหรือข้อมูลเพิ่มเติมเกี่ยวกับเคสนี้..." />
              <button class="btn btn-primary btn-sm" onclick="postCaseComment('${esc(data.case_code)}')">ส่งข้อความ</button>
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

// ==================== CASE FOLLOW-UP COMMENT ====================
async function postCaseComment(caseCode) {
  const inp = document.getElementById("case-comment-input");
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
    showToast("ส่งข้อมูลเพิ่มเติมเข้าสู่ประวัติการดำเนินงานแล้ว");
    lookupCase(caseCode);
  } else {
    showToast("ส่งข้อความไม่สำเร็จ");
  }
}
