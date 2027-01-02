import os
import re
import json
import html
import base64
import secrets
import datetime
import mimetypes
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote

import database as db

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
PORT = int(os.environ.get("PORT", "8085"))

# Simple in-memory session tokens (stateless fallback allowed for serverless demo)
OFFICER_TOKENS = {}


def _safe_filename(name):
    base = os.path.basename(name or "evidence.bin")
    cleaned = re.sub(r"[^A-Za-z0-9._\-\u0E00-\u0E7F]", "_", base)
    return cleaned[:100] or "evidence.bin"


def _row_to_complaint_dict(row, include_details=False, conn=None):
    d = dict(row)
    d["is_licensed"] = bool(d.get("is_licensed"))
    d["is_in_province"] = bool(d.get("is_in_province"))
    d["officer_override"] = bool(d.get("officer_override"))
    d["pdpa_consent"] = bool(d.get("pdpa_consent"))
    d["y06_flagged"] = bool(d.get("y06_flagged"))
    for k in ("user_selected_codes", "ai_detected_codes", "active_codes", "recommended_agencies", "escalation_flags"):
        try:
            d[k] = json.loads(d.get(k) or "[]")
        except Exception:
            d[k] = []
    try:
        d["triage"] = json.loads(d.get("triage_json") or "{}")
    except Exception:
        d["triage"] = {}
    try:
        d["structured_details"] = json.loads(d.get("structured_details") or "{}")
    except Exception:
        d["structured_details"] = {}
    d["sla"] = db.compute_sla_info(d.get("created_at"), d.get("final_level"))
    d["level_meta"] = db.LEVEL_META.get(d.get("final_level"), db.LEVEL_META["GREEN"])

    if include_details and conn is not None:
        files = [dict(f) for f in conn.execute(
            "SELECT * FROM evidence_files WHERE complaint_id = ? ORDER BY id ASC", (d["id"],)
        ).fetchall()]
        for f in files:
            f["url"] = f"/uploads/{f['stored_name']}"
        d["files"] = files
        d["file_count"] = len(files)
        d["audit_logs"] = [dict(a) for a in conn.execute(
            "SELECT * FROM audit_logs WHERE complaint_id = ? ORDER BY id DESC", (d["id"],)
        ).fetchall()]
        d["dispatch_records"] = [dict(r) for r in conn.execute(
            "SELECT * FROM dispatch_records WHERE complaint_id = ? ORDER BY id ASC", (d["id"],)
        ).fetchall()]
        d["evidence_checklist"] = db.get_evidence_checklist(d["active_codes"])
        if d.get("operator_id"):
            d["prior_warnings"] = [dict(w) for w in conn.execute(
                "SELECT * FROM prior_warnings WHERE operator_id = ? ORDER BY issued_at DESC", (d["operator_id"],)
            ).fetchall()]
        else:
            d["prior_warnings"] = []
    elif conn is not None:
        d["file_count"] = conn.execute(
            "SELECT COUNT(*) FROM evidence_files WHERE complaint_id = ?", (d["id"],)
        ).fetchone()[0]
    return d


class PicoConnectHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        print(f"[PicoTriage] {self.address_string()} - {fmt % args}")

    def send_json(self, payload, status=200):
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def send_html(self, html_str, status=200, download_name=None):
        data = html_str.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        if download_name:
            self.send_header("Content-Disposition", f'inline; filename="{download_name}"')
        self.end_headers()
        self.wfile.write(data)

    def read_json_body(self):
        length = int(self.headers.get("Content-Length") or "0")
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return {}

    def _serve_file(self, full_path, cache_control="no-cache"):
        if not os.path.isfile(full_path):
            self.send_response(404)
            self.end_headers()
            return
        mime, _ = mimetypes.guess_type(full_path)
        if full_path.endswith(".svg"):
            mime = "image/svg+xml"
        elif full_path.endswith(".js"):
            mime = "application/javascript; charset=utf-8"
        elif full_path.endswith(".css"):
            mime = "text/css; charset=utf-8"
        elif full_path.endswith(".html"):
            mime = "text/html; charset=utf-8"
        elif full_path.endswith(".txt"):
            mime = "text/plain; charset=utf-8"
        with open(full_path, "rb") as f:
            content = f.read()
        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", cache_control)
        self.end_headers()
        self.wfile.write(content)

    # ==================== GET ROUTES ====================
    def do_GET(self):
        parsed = urlparse(self.path)
        path = unquote(parsed.path)

        if path == "/api/meta":
            return self.handle_meta()

        if path == "/api/screen":
            qs = parse_qs(parsed.query)
            q = (qs.get("q") or [""])[0]
            vid = (qs.get("visitor_id") or ["anon"])[0]
            db.record_visit(vid, page="home", event_type="screen")
            return self.send_json(db.screen_operators(q))

        if path == "/api/visits":
            return self.send_json(db.compute_visit_stats())

        if path == "/api/officer/visits-export":
            return self.handle_officer_visits_export()

        if path.startswith("/api/officer/operators/"):
            rest = path[len("/api/officer/operators/"):].strip("/").split("/")
            if len(rest) == 2 and rest[0].isdigit() and rest[1] == "export-csv":
                return self.handle_officer_operator_export_csv(int(rest[0]))

        if path.startswith("/api/tracking/"):
            tid = path[len("/api/tracking/"):].strip()
            return self.handle_tracking(tid)

        if path == "/api/officer/dashboard":
            return self.handle_officer_dashboard(parse_qs(parsed.query))

        if path.startswith("/api/officer/complaints/"):
            rest = path[len("/api/officer/complaints/"):].strip("/").split("/")
            if rest and rest[0].isdigit():
                cid = int(rest[0])
                if len(rest) == 1:
                    return self.handle_officer_complaint_detail(cid)
                if len(rest) == 2 and rest[1] == "case-pack":
                    return self.handle_case_pack(cid)
                if len(rest) == 2 and rest[1] == "petition-doc":
                    return self.handle_petition_document(cid)
                if len(rest) == 2 and rest[1] == "json":
                    return self.handle_case_json(cid)

        if path.startswith("/uploads/"):
            fname = os.path.basename(path[len("/uploads/"):])
            return self._serve_file(os.path.join(db.UPLOADS_DIR, fname), cache_control="no-cache")

        # SPA routes
        if path in ("/", "/directory", "/citizen", "/complaint", "/officer", "/tracking") or path.startswith("/case/"):
            return self._serve_file(os.path.join(STATIC_DIR, "index.html"), cache_control="no-store")

        # Static assets
        rel = path.lstrip("/")
        candidate = os.path.normpath(os.path.join(STATIC_DIR, rel))
        if candidate.startswith(STATIC_DIR) and os.path.isfile(candidate):
            return self._serve_file(candidate)

        # Fallback to SPA index
        return self._serve_file(os.path.join(STATIC_DIR, "index.html"), cache_control="no-store")

    # ==================== POST ROUTES ====================
    def do_POST(self):
        parsed = urlparse(self.path)
        path = unquote(parsed.path)

        if path == "/api/visits":
            return self.handle_record_visit()

        if path == "/api/citizen/evidence-guide":
            return self.handle_citizen_evidence_guide()

        if path.startswith("/api/tracking/") and path.endswith("/upload"):
            tid = path[len("/api/tracking/"):-len("/upload")].strip("/")
            return self.handle_tracking_upload(tid)

        if path == "/api/triage/analyze":
            return self.handle_triage_analyze()

        if path == "/api/complaints":
            return self.handle_create_complaint()

        if path == "/api/officer/login":
            return self.handle_officer_login()

        if path == "/api/officer/simulate-escalation":
            return self.handle_simulate_escalation()

        if path == "/api/officer/reset-db":
            db.init_db(force_reset=True)
            return self.send_json({"ok": True, "message": "รีเซ็ตฐานข้อมูลจำลองกลับเป็นค่าเริ่มต้นเรียบร้อยแล้ว"})

        if path.startswith("/api/officer/complaints/"):
            rest = path[len("/api/officer/complaints/"):].strip("/").split("/")
            if rest and rest[0].isdigit():
                cid = int(rest[0])
                if len(rest) == 2 and rest[1] == "review":
                    return self.handle_officer_review(cid)
                if len(rest) == 2 and rest[1] == "dispatch":
                    return self.handle_officer_dispatch(cid)
                if len(rest) == 2 and rest[1] == "reply":
                    return self.handle_officer_reply(cid)

        return self.send_json({"error": "ไม่พบ API endpoint ที่ร้องขอ"}, 404)

    # ==================== HANDLERS ====================
    def handle_meta(self):
        conn = db.get_conn()
        operators = [dict(r) for r in conn.execute("SELECT id, code, name, license_type, license_no, province_id, province_name, district, open_date, license_status FROM operators ORDER BY id ASC").fetchall()]
        conn.close()

        self.send_json({
            "provinces": db.PROVINCES_77,
            "operators": operators,
            "citizen_issues": db.get_citizen_issue_options(),
            "agencies": db.AGENCIES,
        })

    def handle_record_visit(self):
        body = self.read_json_body()
        visitor_id = (body.get("visitor_id") or "anon").strip()
        page = (body.get("page") or "home").strip()
        device_type = (body.get("device_type") or "desktop").strip()
        event_type = (body.get("event_type") or "visit").strip()
        recorded = db.record_visit(visitor_id, page=page, device_type=device_type, event_type=event_type)
        stats = db.compute_visit_stats()
        stats["recorded"] = recorded
        self.send_json(stats)

    def handle_officer_visits_export(self):
        """Export daily visitor & usage stats as UTF-8 BOM CSV for Excel/policy reports."""
        stats = db.compute_visit_stats()
        lines = [
            "\ufeffวันที่,ยอดเข้าชม (ครั้ง),ผู้เข้าชมไม่ซ้ำ (ราย),ค้นหาคัดกรองบริษัท (ครั้ง),คำร้องที่ยื่น (เรื่อง)"
        ]
        for row in stats["recent_daily"]:
            lines.append(f"{row['date_th']},{row['visits']},{row['unique_visitors']},{row['screenings']},{row['complaints']}")
        lines.append("")
        lines.append(f"สรุปยอดสะสมทั้งหมด,{stats['total_visits']},{stats['unique_visitors']},{stats['screenings_count']},{stats['complaints_submitted']}")
        lines.append(f"ยอดประจำเดือน ({stats['month_th']}),{stats['monthly_visits']},,,")
        lines.append(f"ยอดประจำสัปดาห์ ({stats['week_start_th']}),{stats['weekly_visits']},,,")
        lines.append(f"ข้อมูล ณ วันที่,{stats['as_of_th']},,,")
        csv_bytes = "\n".join(lines).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/csv; charset=utf-8")
        self.send_header("Content-Disposition", 'attachment; filename="pico_connect_visitor_stats.csv"')
        self.send_header("Content-Length", str(len(csv_bytes)))
        self.end_headers()
        self.wfile.write(csv_bytes)

    def handle_citizen_evidence_guide(self):
        body = self.read_json_body()
        is_licensed = bool(body.get("is_licensed", True))
        operator_id = body.get("operator_id")
        borrow_province_id = (body.get("borrow_province_id") or "").strip()
        selected_slugs = body.get("selected_issue_slugs") or []
        narrative = (body.get("narrative") or "").strip()
        other_issue = (body.get("other_issue") or "").strip()

        is_in_province = True
        if is_licensed and operator_id:
            conn = db.get_conn()
            op = conn.execute("SELECT province_id FROM operators WHERE id = ?", (int(operator_id),)).fetchone()
            conn.close()
            if op and borrow_province_id:
                is_in_province = (op["province_id"] == borrow_province_id)
        elif not is_licensed:
            is_in_province = False

        guide = db.get_citizen_evidence_guide(
            is_licensed=is_licensed,
            is_in_province=is_in_province,
            selected_slugs=selected_slugs,
            narrative=narrative,
            other_issue=other_issue,
        )
        self.send_json(guide)

    def handle_officer_operator_export_csv(self, op_id):
        """Export all complaints for a single operator as UTF-8 BOM CSV (Excel-friendly)."""
        conn = db.get_conn()
        op = conn.execute("SELECT * FROM operators WHERE id = ?", (op_id,)).fetchone()
        if not op:
            conn.close()
            return self.send_json({"error": "ไม่พบข้อมูลผู้ประกอบการ"}, 404)
        rows = conn.execute("SELECT * FROM complaints WHERE operator_id = ? ORDER BY created_at DESC", (op_id,)).fetchall()
        conn.close()

        def esc(v):
            s = str(v or "").replace('"', '""')
            return f'"{s}"'

        lines = [
            "\ufeffเลขรับเรื่อง,ชื่อบริษัท,ระดับความเสี่ยง,รหัสพฤติการณ์,ผู้ร้องเรียน,เบอร์โทร,จังหวัดทำสัญญา,สถานะหลักฐาน,สถานะเคส,วันที่รับเรื่อง"
        ]
        for r in rows:
            codes = ", ".join(json.loads(r["active_codes"] or "[]"))
            lines.append(",".join([
                esc(r["tracking_id"]), esc(r["operator_name"]), esc(r["final_level"]), esc(codes),
                esc(r["complainant_name"]), esc(r["complainant_phone"]), esc(r["borrow_province_name"]),
                esc(r["evidence_tag"]), esc(r["officer_status"]), esc(r["created_at"])
            ]))
        raw = "\n".join(lines).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/csv; charset=utf-8")
        self.send_header("Content-Disposition", f'attachment; filename="operator_{op_id}_complaints.csv"')
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def handle_triage_analyze(self):
        body = self.read_json_body()
        is_licensed = bool(body.get("is_licensed", True))
        is_in_province = bool(body.get("is_in_province", True))
        user_codes = body.get("user_selected_codes") or []
        narrative = body.get("narrative") or ""
        license_type = body.get("license_type") or "pico"
        loan_amount = body.get("loan_amount") or 0
        has_evidence = bool(body.get("has_evidence", False))

        result = db.analyze_triage(
            is_licensed=is_licensed,
            is_in_province=is_in_province,
            user_selected_codes=user_codes,
            narrative=narrative,
            license_type=license_type,
            loan_amount=loan_amount,
            has_evidence=has_evidence,
        )
        # Return exact schema requested by user
        self.send_json(result)

    def handle_create_complaint(self):
        body = self.read_json_body()
        is_licensed = bool(body.get("is_licensed", True))
        operator_id = body.get("operator_id")
        borrow_province_id = (body.get("borrow_province_id") or "").strip()
        borrow_prov = db.PROVINCE_BY_ID.get(borrow_province_id)
        borrow_province_name = borrow_prov["name"] if borrow_prov else (body.get("borrow_province_name") or "ไม่ระบุ")
        loan_amount = float(body.get("loan_amount") or 0)
        lender_contact = (body.get("lender_contact") or "").strip()
        lender_bank = (body.get("lender_bank_account") or "").strip()
        raw_slugs = body.get("selected_issue_slugs") or []
        raw_codes = body.get("user_selected_codes") or []
        user_codes = list(raw_codes)
        for sl in raw_slugs:
            mapped = db.SLUG_TO_INTERNAL.get(sl)
            if mapped and mapped not in user_codes:
                user_codes.append(mapped)
        accept_ai_codes = bool(body.get("accept_ai_codes", True))
        other_issue = (body.get("other_issue") or "").strip()
        narrative_raw = (body.get("narrative") or "").strip()
        narrative = (f"[ประเด็นอื่นๆ: {other_issue}] " + narrative_raw).strip() if other_issue else narrative_raw
        files_in = body.get("files") or []
        pdpa_consent = bool(body.get("pdpa_consent", False))
        complainant_name = (body.get("complainant_name") or "").strip()
        complainant_phone = (body.get("complainant_phone") or "").strip()
        complainant_id_raw = re.sub(r"\D", "", body.get("complainant_id") or "")
        complainant_address = (body.get("complainant_address") or "").strip()
        complainant_work_address = (body.get("complainant_work_address") or "").strip()
        structured_details = body.get("structured_details") or {}
        signoff_name = (body.get("signoff_name") or complainant_name).strip()

        if not pdpa_consent:
            return self.send_json({"error": "กรุณากดยินยอมเงื่อนไข PDPA ก่อนส่งคำร้อง"}, 400)
        if not complainant_name:
            return self.send_json({"error": "กรุณาระบุชื่อ-นามสกุลผู้ร้องเรียน"}, 400)
        if not complainant_phone:
            return self.send_json({"error": "กรุณาระบุเบอร์โทรศัพท์ติดต่อกลับ"}, 400)
        if not complainant_address:
            return self.send_json({"error": "กรุณาระบุที่อยู่ปัจจุบันของผู้ร้องเรียน"}, 400)
        if not signoff_name:
            return self.send_json({"error": "กรุณาลงชื่อยืนยันสำนวนคำร้อง"}, 400)

        conn = db.get_conn()
        op_row = None
        if is_licensed and operator_id:
            op_row = conn.execute("SELECT * FROM operators WHERE id = ?", (int(operator_id),)).fetchone()
            if not op_row:
                conn.close()
                return self.send_json({"error": "ไม่พบชื่อบริษัทที่เลือกในทะเบียน สศค."}, 400)

        if is_licensed and not op_row:
            conn.close()
            return self.send_json({"error": "กรุณาเลือกบริษัทพิโกไฟแนนซ์ หรือกดปุ่ม \"ไม่พบชื่อบริษัท / กู้นอกระบบ\""}, 400)

        is_in_province = True if not is_licensed else (op_row["province_id"] == borrow_province_id)
        lic_type = op_row["license_type"] if op_row else "pico"

        triage = db.analyze_triage(
            is_licensed=is_licensed,
            is_in_province=is_in_province,
            user_selected_codes=user_codes,
            narrative=narrative,
            license_type=lic_type,
            loan_amount=loan_amount,
            has_evidence=len(files_in) > 0,
        )

        # Active codes combine user codes + AI-detected codes (always force U01 if unlicensed, R01 if out-of-province)
        active_codes = list(triage["user_selected_codes"])
        if accept_ai_codes:
            for ac in triage["ai_detected_additional_codes"]:
                if ac not in active_codes:
                    active_codes.append(ac)
        if not is_licensed and "U01" not in active_codes:
            active_codes.insert(0, "U01")
        if is_licensed and not is_in_province and "R01" not in active_codes:
            active_codes.insert(0, "R01")
        if not active_codes:
            active_codes = ["G01"]

        ev_req = db.get_evidence_requirement(active_codes)
        # Citizen-facing friendly Soft Requirement: never block citizens from submitting;
        # tag cases without attached files as "รอขอหลักฐานเพิ่มเติม" internally for officers.
        if ev_req == "MIN_1_FILE" and len(files_in) == 0 and body.get("strict_evidence"):
            conn.close()
            return self.send_json({
                "error": "กรุณาแนบเอกสารประกอบอย่างน้อย 1 ไฟล์",
                "evidence_requirement": "MIN_1_FILE",
            }, 400)

        # Mask citizen ID for display/privacy in prototype
        if len(complainant_id_raw) == 13:
            id_masked = f"{complainant_id_raw[0]}-{complainant_id_raw[1:5]}-xxxxx-{complainant_id_raw[10:12]}-{complainant_id_raw[12]}"
        elif complainant_id_raw:
            id_masked = f"{complainant_id_raw[:3]}xxxx"
        else:
            id_masked = "ไม่ได้ระบุ"

        ev_tag = "หลักฐานเบื้องต้นครบ" if len(files_in) > 0 else "รอขอหลักฐานเพิ่มเติม"
        triage["evidence_sufficiency"] = "SUFFICIENT" if len(files_in) > 0 else "NEEDS_MORE_INFO"

        now = db.now_dt()
        now_s = db.iso_str(now)
        signoff_ts = db.thai_display_str(now)
        tracking_id = db.generate_tracking_id(conn)
        agencies = db.get_recommended_agencies(active_codes)

        cur = conn.cursor()
        cur.execute("""
            INSERT INTO complaints (
                tracking_id, is_licensed, operator_id, operator_name, license_no,
                authorized_province_id, authorized_province_name,
                borrow_province_id, borrow_province_name, is_in_province,
                loan_amount, lender_contact, lender_bank_account,
                user_selected_codes, ai_detected_codes, active_codes,
                narrative, triage_json, ai_suggested_level, final_level,
                applicable_interest_cap, evidence_requirement, evidence_tag,
                recommended_agencies, escalation_flags, officer_override, officer_status,
                complainant_name, complainant_phone, complainant_id_masked, complainant_address, complainant_work_address, structured_details,
                pdpa_consent, signoff_name, signoff_timestamp, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            tracking_id,
            1 if is_licensed else 0,
            op_row["id"] if op_row else None,
            op_row["name"] if op_row else (lender_contact or "ผู้ปล่อยกู้นอกระบบ / ไม่พบชื่อในทะเบียน"),
            op_row["license_no"] if op_row else "ไม่มีใบอนุญาต",
            op_row["province_id"] if op_row else None,
            op_row["province_name"] if op_row else "ไม่อยู่ในทะเบียน สศค.",
            borrow_province_id or None,
            borrow_province_name,
            1 if is_in_province else 0,
            loan_amount,
            lender_contact,
            lender_bank,
            json.dumps(triage["user_selected_codes"], ensure_ascii=False),
            json.dumps(triage["ai_detected_additional_codes"], ensure_ascii=False),
            json.dumps(active_codes, ensure_ascii=False),
            narrative,
            json.dumps(triage, ensure_ascii=False),
            triage["final_suggested_level"],
            triage["final_suggested_level"],
            triage["applicable_interest_cap"],
            ev_req,
            ev_tag,
            json.dumps(agencies, ensure_ascii=False),
            "[]",
            0,
            "NEW",
            complainant_name,
            complainant_phone,
            id_masked,
            complainant_address,
            complainant_work_address,
            json.dumps(structured_details, ensure_ascii=False),
            1,
            signoff_name,
            signoff_ts,
            now_s,
            now_s,
        ))
        cid = cur.lastrowid

        # Persist uploaded base64 files safely
        os.makedirs(db.UPLOADS_DIR, exist_ok=True)
        saved_files = []
        for idx, fobj in enumerate(files_in[:8]):
            orig_name = _safe_filename(fobj.get("name") or f"evidence_{idx+1}.bin")
            stored_name = f"{tracking_id}_{idx+1}_{secrets.token_hex(4)}_{orig_name}"
            mime_type = fobj.get("type") or "application/octet-stream"
            b64_data = fobj.get("data") or ""
            if "," in b64_data:
                b64_data = b64_data.split(",", 1)[1]
            try:
                raw_bytes = base64.b64decode(b64_data) if b64_data else b"evidence"
            except Exception:
                raw_bytes = b"evidence"
            # Limit single file size to 5MB in prototype
            raw_bytes = raw_bytes[:5 * 1024 * 1024]
            fpath = os.path.join(db.UPLOADS_DIR, stored_name)
            with open(fpath, "wb") as wf:
                wf.write(raw_bytes)
            cur.execute("""
                INSERT INTO evidence_files (complaint_id, original_name, stored_name, mime_type, size_bytes, uploaded_at)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (cid, orig_name, stored_name, mime_type, len(raw_bytes), now_s))
            saved_files.append({"original_name": orig_name, "url": f"/uploads/{stored_name}", "size_bytes": len(raw_bytes)})

        for ag in agencies:
            cur.execute("""
                INSERT OR IGNORE INTO dispatch_records (complaint_id, agency_name, status)
                VALUES (?, ?, 'PENDING')
            """, (cid, ag))

        cur.execute("""
            INSERT INTO audit_logs (complaint_id, action_type, actor_name, old_level, new_level, reason, created_at)
            VALUES (?, 'CITIZEN_SUBMIT', ?, NULL, ?, ?, ?)
        """, (cid, signoff_name, triage["final_suggested_level"], f"ยื่นคำร้องพร้อมลงนามยืนยันและยินยอม PDPA · {triage['reason']}", now_s))

        # Run Auto-Escalation Layer 2 immediately after submission!
        triggered_esc = []
        if is_licensed and op_row:
            triggered_esc = db.run_auto_escalation_for_operator(conn, op_row["id"], trigger_complaint_id=cid)

        conn.commit()
        row = conn.execute("SELECT * FROM complaints WHERE id = ?", (cid,)).fetchone()
        complaint_out = _row_to_complaint_dict(row, include_details=True, conn=conn)
        conn.close()

        # Build strictly citizen-safe receipt (zero internal color levels, Rxx/Yxx/Gxx codes, or AI results)
        plain_issue_labels = [db.INTERNAL_TO_CITIZEN_LABEL.get(c, "ข้อร้องเรียนบริการสินเชื่อพิโกไฟแนนซ์") for c in (triage["user_selected_codes"] or active_codes)]
        seen_lbl = set()
        plain_unique = []
        for lbl in plain_issue_labels:
            if lbl not in seen_lbl:
                seen_lbl.add(lbl)
                plain_unique.append(lbl)

        citizen_receipt = {
            "tracking_id": tracking_id,
            "operator_name": complaint_out["operator_name"],
            "license_no": complaint_out["license_no"],
            "borrow_province_name": complaint_out["borrow_province_name"],
            "issue_labels": plain_unique,
            "signoff_name": complaint_out["signoff_name"],
            "signoff_timestamp": complaint_out["signoff_timestamp"],
            "file_count": len(saved_files),
            "evidence_note": "ได้รับไฟล์แนบประกอบเรียบร้อยแล้ว" if saved_files else "ยังไม่ได้แนบเอกสาร (สามารถแนบเพิ่มเติมได้ภายหลังผ่านหน้าติดตามสถานะเคส)",
            "status_th": "รับเรื่องเรียบร้อยแล้ว — อยู่ระหว่างเจ้าหน้าที่ สศค. ตรวจสอบ",
            "facil_15d_due_display": complaint_out["sla"]["facil_15d_due_display"],
        }

        self.send_json({
            "ok": True,
            "tracking_id": tracking_id,
            "receipt": citizen_receipt,
        }, 201)

    def handle_tracking(self, tid):
        if not tid:
            return self.send_json({"error": "กรุณาระบุเลขรับเรื่อง (Tracking ID)"}, 400)
        conn = db.get_conn()
        row = conn.execute("SELECT * FROM complaints WHERE UPPER(tracking_id) = UPPER(?)", (tid,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": f"ไม่พบเลขรับเรื่อง {tid} ในระบบ"}, 404)
        full = _row_to_complaint_dict(row, include_details=True, conn=conn)
        conn.close()

        # Strictly citizen-safe tracking response: hide Rxx/Yxx/Gxx, color levels, AI screening, ESC internal tags
        status_map = {
            "NEW": ("รับเรื่องเรียบร้อยแล้ว", 1),
            "REVIEWED": ("เจ้าหน้าที่ สศค. รับเรื่องและกำลังตรวจสอบ", 2),
            "DISPATCHED": ("อยู่ระหว่างประสานงานและดำเนินการตามขั้นตอน", 3),
        }
        status_label, step_num = status_map.get(full.get("officer_status"), ("อยู่ระหว่างเจ้าหน้าที่ตรวจสอบ", 2))

        citizen_timeline = []
        for al in reversed(full.get("audit_logs") or []):
            act = al.get("action_type")
            if act in ("CITIZEN_SUBMIT", "SYSTEM_INTAKE"):
                citizen_timeline.append({
                    "id": al["id"],
                    "title": "ยื่นเรื่องร้องเรียนเข้าระบบ",
                    "actor": "ผู้ร้องเรียน",
                    "message": "ระบบได้รับคำร้องและออกเลขรับเรื่องเรียบร้อยแล้ว อยู่ระหว่างเจ้าหน้าที่ สศค. ตรวจสอบข้อมูล",
                    "created_at": al["created_at"],
                })
            elif act == "OFFICER_REPLY":
                msg = (al.get("reason") or "").replace("ตอบกลับผู้ร้องเรียน:", "").strip()
                citizen_timeline.append({
                    "id": al["id"],
                    "title": "ข้อความจากเจ้าหน้าที่ สศค.",
                    "actor": "เจ้าหน้าที่ สศค.",
                    "message": msg,
                    "created_at": al["created_at"],
                })
            elif act == "CITIZEN_UPLOAD":
                citizen_timeline.append({
                    "id": al["id"],
                    "title": "แนบเอกสารเพิ่มเติม",
                    "actor": "ผู้ร้องเรียน",
                    "message": al.get("reason") or "แนบหลักฐานเพิ่มเติมเรียบร้อยแล้ว",
                    "created_at": al["created_at"],
                })
        citizen_timeline.reverse()

        plain_issues = []
        for c in (full.get("user_selected_codes") or full.get("active_codes") or []):
            lbl = db.INTERNAL_TO_CITIZEN_LABEL.get(c, "ข้อร้องเรียนสินเชื่อพิโกไฟแนนซ์")
            if lbl not in plain_issues:
                plain_issues.append(lbl)

        self.send_json({
            "ok": True,
            "case": {
                "tracking_id": full["tracking_id"],
                "operator_name": full["operator_name"],
                "license_no": full["license_no"],
                "borrow_province_name": full["borrow_province_name"],
                "issue_labels": plain_issues,
                "status_label": status_label,
                "step": step_num,
                "evidence_note": "ได้รับไฟล์แนบแล้ว" if full.get("files") else "สามารถแนบหลักฐานเพิ่มเติมได้ด้านล่าง",
                "files": [{"id": f["id"], "original_name": f["original_name"], "size_bytes": f["size_bytes"], "uploaded_at": f["uploaded_at"], "url": f["url"]} for f in (full.get("files") or [])],
                "timeline": citizen_timeline,
                "signoff_timestamp": full.get("signoff_timestamp"),
                "facil_15d_due_display": full["sla"]["facil_15d_due_display"],
                "created_at": full.get("created_at"),
            }
        })

    def handle_tracking_upload(self, tid):
        """Allow citizens to upload additional evidence files onto their case from the Tracking page."""
        body = self.read_json_body()
        files_in = body.get("files") or []
        note = (body.get("note") or "").strip()
        if not files_in and not note:
            return self.send_json({"error": "กรุณาเลือกไฟล์หลักฐานหรือกรอกข้อความเพิ่มเติม"}, 400)

        conn = db.get_conn()
        row = conn.execute("SELECT id, tracking_id, final_level FROM complaints WHERE UPPER(tracking_id) = UPPER(?)", (tid,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": f"ไม่พบเลขรับเรื่อง {tid}"}, 404)

        now_s = db.iso_str()
        os.makedirs(db.UPLOADS_DIR, exist_ok=True)
        names = []
        cur = conn.cursor()
        for idx, fobj in enumerate(files_in[:5]):
            orig_name = _safe_filename(fobj.get("name") or f"extra_{idx+1}.bin")
            stored_name = f"{row['tracking_id']}_ext_{secrets.token_hex(4)}_{orig_name}"
            mime_type = fobj.get("type") or "application/octet-stream"
            b64_data = fobj.get("data") or ""
            if "," in b64_data:
                b64_data = b64_data.split(",", 1)[1]
            try:
                raw_bytes = base64.b64decode(b64_data) if b64_data else b"evidence"
            except Exception:
                raw_bytes = b"evidence"
            raw_bytes = raw_bytes[:5 * 1024 * 1024]
            with open(os.path.join(db.UPLOADS_DIR, stored_name), "wb") as wf:
                wf.write(raw_bytes)
            cur.execute("""
                INSERT INTO evidence_files (complaint_id, original_name, stored_name, mime_type, size_bytes, uploaded_at)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (row["id"], orig_name, stored_name, mime_type, len(raw_bytes), now_s))
            names.append(orig_name)

        if names:
            cur.execute("UPDATE complaints SET evidence_tag = 'หลักฐานเบื้องต้นครบ', updated_at = ? WHERE id = ?", (now_s, row["id"]))
        log_msg = (f"แนบไฟล์เพิ่มเติม: {', '.join(names)}" if names else "") + (f" · ข้อความ: {note}" if note else "")
        cur.execute("""
            INSERT INTO audit_logs (complaint_id, action_type, actor_name, old_level, new_level, reason, created_at)
            VALUES (?, 'CITIZEN_UPLOAD', 'ผู้ร้องเรียน', ?, ?, ?, ?)
        """, (row["id"], row["final_level"], row["final_level"], log_msg.strip(" ·"), now_s))
        conn.commit()
        conn.close()
        self.send_json({"ok": True, "uploaded": names, "message": "บันทึกหลักฐานเพิ่มเติมเรียบร้อยแล้ว"})

    def handle_officer_login(self):
        body = self.read_json_body()
        if body.get("demo"):
            token = secrets.token_hex(16)
            OFFICER_TOKENS[token] = "นายธนากร ศรีคลัง (เจ้าหน้าที่ สศค.)"
            return self.send_json({"ok": True, "token": token, "name": OFFICER_TOKENS[token]})
        u = (body.get("username") or "").strip()
        p = (body.get("password") or "").strip()
        if (u == "officer" and p == "fpo1359") or (u == "admin" and p == "1359"):
            token = secrets.token_hex(16)
            name = "นายธนากร ศรีคลัง (นักวิชาการคลัง สศค.)" if u == "officer" else "ผู้ดูแลระบบ สศค."
            OFFICER_TOKENS[token] = name
            return self.send_json({"ok": True, "token": token, "name": name})
        return self.send_json({"error": "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง (ทดสอบใช้ officer / fpo1359)"}, 401)

    def handle_officer_dashboard(self, qs):
        level_filter = (qs.get("level") or [""])[0].strip().upper()
        q = (qs.get("q") or [""])[0].strip().lower()

        conn = db.get_conn()
        rows = conn.execute("SELECT * FROM complaints ORDER BY created_at DESC").fetchall()
        ops = [dict(r) for r in conn.execute("SELECT * FROM operators ORDER BY id ASC").fetchall()]
        warnings = [dict(w) for w in conn.execute("SELECT * FROM prior_warnings ORDER BY issued_at DESC").fetchall()]

        items = [_row_to_complaint_dict(r, include_details=False, conn=conn) for r in rows]
        conn.close()

        summary = {"BLACK": 0, "RED": 0, "YELLOW": 0, "GREEN": 0, "total": len(items), "escalated": 0, "needs_evidence": 0, "new_cases": 0}
        for it in items:
            lvl = it["final_level"]
            if lvl in summary:
                summary[lvl] += 1
            if it["escalation_flags"]:
                summary["escalated"] += 1
            if it["evidence_tag"] == "รอขอหลักฐานเพิ่มเติม":
                summary["needs_evidence"] += 1
            if it["officer_status"] == "NEW":
                summary["new_cases"] += 1

        # Urgent-first sorting: BLACK > RED > YELLOW > GREEN, escalated first, oldest/shortest SLA first
        def sort_key(x):
            lvl_rank = {"BLACK": 0, "RED": 1, "YELLOW": 2, "GREEN": 3}.get(x["final_level"], 9)
            esc_rank = 0 if x["escalation_flags"] else 1
            new_rank = 0 if x["officer_status"] == "NEW" else 1
            return (lvl_rank, esc_rank, new_rank, x["sla"]["red_24h_remaining_sec"])

        items.sort(key=sort_key)

        filtered = []
        for it in items:
            if level_filter and level_filter != "ALL":
                if level_filter == "ESCALATED":
                    if not it["escalation_flags"]:
                        continue
                elif it["final_level"] != level_filter:
                    continue
            if q:
                blob = f"{it['tracking_id']} {it['operator_name']} {it['borrow_province_name']} {it['complainant_name']} {' '.join(it['active_codes'])}".lower()
                if q not in blob:
                    continue
            filtered.append(it)

        warn_by_op = {}
        for w in warnings:
            warn_by_op.setdefault(w["operator_id"], []).append(w)
        sev_ord = {"BLACK": 4, "RED": 3, "YELLOW": 2, "GREEN": 1, "NONE": 0}
        for op in ops:
            op["prior_warnings"] = warn_by_op.get(op["id"], [])
            op_cases = [x for x in items if x.get("operator_id") == op["id"]]
            op["case_count"] = len(op_cases)
            op["escalated_count"] = sum(1 for x in op_cases if x.get("escalation_flags"))
            op["new_count"] = sum(1 for x in op_cases if x.get("officer_status") == "NEW")
            best_lvl = "NONE"
            for x in op_cases:
                if sev_ord.get(x["final_level"], 0) > sev_ord.get(best_lvl, 0):
                    best_lvl = x["final_level"]
            op["highest_level"] = best_lvl
            op["annual_review"] = db.compute_annual_review(op.get("open_date"))

        self.send_json({
            "summary": summary,
            "nationwide_total_operators": 1201,
            "complaints": filtered,
            "operators": ops,
            "agencies": db.AGENCIES,
            "behavior_codes": db.BEHAVIOR_CODES,
            "level_meta": db.LEVEL_META,
            "visit_stats": db.compute_visit_stats(),
        })

    def handle_officer_complaint_detail(self, cid):
        conn = db.get_conn()
        row = conn.execute("SELECT * FROM complaints WHERE id = ?", (cid,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": "ไม่พบคำร้อง"}, 404)
        data = _row_to_complaint_dict(row, include_details=True, conn=conn)
        conn.close()
        self.send_json({"ok": True, "complaint": data})

    def handle_officer_review(self, cid):
        body = self.read_json_body()
        mode = (body.get("mode") or "CONFIRM").upper()  # CONFIRM or OVERRIDE
        new_level = (body.get("new_level") or "").upper()
        reason = (body.get("reason") or "").strip()
        actor_name = (body.get("actor_name") or "เจ้าหน้าที่ สศค.").strip()
        y06_flagged = body.get("y06_flagged")

        conn = db.get_conn()
        row = conn.execute("SELECT * FROM complaints WHERE id = ?", (cid,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": "ไม่พบคำร้อง"}, 404)

        old_level = row["final_level"]
        if mode == "OVERRIDE":
            if new_level not in ("BLACK", "RED", "YELLOW", "GREEN"):
                conn.close()
                return self.send_json({"error": "ระดับสีที่ปรับไม่ถูกต้อง"}, 400)
            if not reason:
                conn.close()
                return self.send_json({"error": "กรุณาระบุเหตุผลประกอบการปรับระดับสี (บังคับสำหรับ Audit Log)"}, 400)
            target_level = new_level
            override_flag = 1
            action_type = "HUMAN_OVERRIDE"
            log_reason = f"เจ้าหน้าที่ปรับระดับสีจาก {old_level} → {target_level}: {reason}"
        else:
            target_level = old_level
            override_flag = row["officer_override"]
            action_type = "HUMAN_CONFIRM"
            log_reason = f"เจ้าหน้าที่ยืนยันระดับสี {target_level}" + (f" · หมายเหตุ: {reason}" if reason else "")

        active_codes = json.loads(row["active_codes"] or "[]")
        y06_val = row["y06_flagged"]
        if y06_flagged is not None:
            y06_val = 1 if y06_flagged else 0
            if y06_val and "Y06" not in active_codes:
                active_codes.append("Y06")
                log_reason += " · เพิ่มแท็ก Y06 (ไม่ส่งสัญญาชี้แจง/ไม่แจ้งเปลี่ยนข้อมูล)"

        now_s = db.iso_str()
        conn.execute("""
            UPDATE complaints
            SET final_level = ?, officer_override = ?, officer_status = 'REVIEWED',
                active_codes = ?, y06_flagged = ?, updated_at = ?
            WHERE id = ?
        """, (target_level, override_flag, json.dumps(active_codes, ensure_ascii=False), y06_val, now_s, cid))
        conn.execute("""
            INSERT INTO audit_logs (complaint_id, action_type, actor_name, old_level, new_level, reason, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (cid, action_type, actor_name, old_level, target_level, log_reason, now_s))
        conn.commit()
        updated = _row_to_complaint_dict(conn.execute("SELECT * FROM complaints WHERE id = ?", (cid,)).fetchone(), include_details=True, conn=conn)
        conn.close()
        self.send_json({"ok": True, "complaint": updated})

    def handle_officer_dispatch(self, cid):
        body = self.read_json_body()
        agency_name = (body.get("agency_name") or "").strip()
        letter_ref = (body.get("letter_ref") or f"กค 1004/{cid:03d}/2570").strip()
        dispatched_by = (body.get("actor_name") or "เจ้าหน้าที่ สศค.").strip()
        status = (body.get("status") or "DISPATCHED").upper()

        if not agency_name:
            return self.send_json({"error": "กรุณาระบุหน่วยงานปลายทาง"}, 400)

        conn = db.get_conn()
        row = conn.execute("SELECT * FROM complaints WHERE id = ?", (cid,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": "ไม่พบคำร้อง"}, 404)

        now_s = db.iso_str()
        conn.execute("""
            INSERT INTO dispatch_records (complaint_id, agency_name, status, letter_ref, dispatched_by, dispatched_at)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(complaint_id, agency_name) DO UPDATE SET
                status = excluded.status,
                letter_ref = excluded.letter_ref,
                dispatched_by = excluded.dispatched_by,
                dispatched_at = excluded.dispatched_at
        """, (cid, agency_name, status, letter_ref, dispatched_by, now_s))

        conn.execute("""
            INSERT INTO audit_logs (complaint_id, action_type, actor_name, old_level, new_level, reason, created_at)
            VALUES (?, 'MANUAL_DISPATCH', ?, ?, ?, ?, ?)
        """, (cid, dispatched_by, row["final_level"], row["final_level"], f"Phase 1 Manual Dispatch: จัดทำหนังสือส่งต่อ {agency_name} (เลขที่ {letter_ref})", now_s))
        conn.execute("UPDATE complaints SET officer_status = 'DISPATCHED', updated_at = ? WHERE id = ?", (now_s, cid))
        conn.commit()
        updated = _row_to_complaint_dict(conn.execute("SELECT * FROM complaints WHERE id = ?", (cid,)).fetchone(), include_details=True, conn=conn)
        conn.close()
        self.send_json({"ok": True, "complaint": updated})

    def handle_officer_reply(self, cid):
        body = self.read_json_body()
        msg = (body.get("message") or "").strip()
        actor = (body.get("actor_name") or "เจ้าหน้าที่ สศค.").strip()
        if not msg:
            return self.send_json({"error": "กรุณากรอกข้อความตอบกลับผู้ร้องเรียน"}, 400)
        conn = db.get_conn()
        row = conn.execute("SELECT * FROM complaints WHERE id = ?", (cid,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": "ไม่พบคำร้อง"}, 404)
        now_s = db.iso_str()
        conn.execute("""
            INSERT INTO audit_logs (complaint_id, action_type, actor_name, old_level, new_level, reason, created_at)
            VALUES (?, 'OFFICER_REPLY', ?, ?, ?, ?, ?)
        """, (cid, actor, row["final_level"], row["final_level"], f"ตอบกลับผู้ร้องเรียน: {msg}", now_s))
        conn.execute("UPDATE complaints SET updated_at = ? WHERE id = ?", (now_s, cid))
        conn.commit()
        updated = _row_to_complaint_dict(conn.execute("SELECT * FROM complaints WHERE id = ?", (cid,)).fetchone(), include_details=True, conn=conn)
        conn.close()
        self.send_json({"ok": True, "complaint": updated})

    def handle_simulate_escalation(self):
        """Interactive Layer 2 Auto-Escalation Simulator for ESC-01, ESC-02, ESC-03, ESC-05."""
        body = self.read_json_body()
        rule = (body.get("rule") or "").upper()
        operator_id = body.get("operator_id")
        complaint_id = body.get("complaint_id")
        channel = (body.get("notice_channel") or "A_ENOTICE").upper()
        actor = "จำลองระบบ Auto-Escalation (ทดสอบ)"

        conn = db.get_conn()
        cur = conn.cursor()
        now = db.now_dt()
        now_s = db.iso_str(now)

        # Pick default operator suitable for the rule if not supplied
        if not operator_id:
            if rule == "ESC-02":
                op = cur.execute("SELECT * FROM operators WHERE code = 'PICO-50-004'").fetchone()
            else:
                op = cur.execute("SELECT * FROM operators WHERE code = 'PICO-80-001'").fetchone()
        else:
            op = cur.execute("SELECT * FROM operators WHERE id = ?", (int(operator_id),)).fetchone()

        if not op:
            conn.close()
            return self.send_json({"error": "ไม่พบผู้ประกอบการสำหรับจำลองกฎ"}, 404)

        message = ""
        triggered = []

        if rule == "ESC-01":
            # Ensure at least 3 Y01 complaints inside 30 days for this operator
            existing_y01 = cur.execute(
                "SELECT COUNT(*) FROM complaints WHERE operator_id = ? AND active_codes LIKE '%Y01%' AND created_at >= ?",
                (op["id"], db.iso_str(now - datetime.timedelta(days=30)))
            ).fetchone()[0]
            needed = max(1, 3 - existing_y01)
            for i in range(needed):
                tid = db.generate_tracking_id(conn)
                triage = db.analyze_triage(True, True, ["Y01"], "จำลองเคสร้องซ้ำ: ไม่ส่งมอบคู่ฉบับสัญญาเงินกู้ (ESC-01)", op["license_type"])
                cur.execute("""
                    INSERT INTO complaints (
                        tracking_id, is_licensed, operator_id, operator_name, license_no,
                        authorized_province_id, authorized_province_name,
                        borrow_province_id, borrow_province_name, is_in_province,
                        loan_amount, user_selected_codes, ai_detected_codes, active_codes,
                        narrative, triage_json, ai_suggested_level, final_level,
                        applicable_interest_cap, evidence_requirement, evidence_tag,
                        recommended_agencies, escalation_flags, officer_override, officer_status,
                        complainant_name, complainant_phone, complainant_id_masked, complainant_address,
                        pdpa_consent, signoff_name, signoff_timestamp, created_at, updated_at
                    ) VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, 1, 20000, '["Y01"]', '[]', '["Y01"]', ?, ?, 'YELLOW', 'YELLOW', '36%_PICO', 'MIN_1_FILE', 'หลักฐานเบื้องต้นครบ', '["สคบ.", "สศค."]', '[]', 0, 'NEW', ?, '080-000-0000', '1-8001-xxxxx-00-0', ?, 1, ?, ?, ?, ?)
                """, (
                    tid, op["id"], op["name"], op["license_no"],
                    op["province_id"], op["province_name"], op["province_id"], op["province_name"],
                    f"เคสจำลอง ESC-01 รายที่ {existing_y01 + i + 1}: ขอคู่ฉบับสัญญาแล้วไม่ได้รับ",
                    json.dumps(triage, ensure_ascii=False),
                    f"ผู้ร้องจำลอง (ESC-01 #{i+1})", op["province_name"],
                    f"ผู้ร้องจำลอง (ESC-01 #{i+1})", db.thai_display_str(now), now_s, now_s
                ))
                cid_new = cur.lastrowid
                cur.execute("INSERT OR IGNORE INTO dispatch_records (complaint_id, agency_name, status) VALUES (?, 'สคบ.', 'PENDING')", (cid_new,))
                cur.execute("INSERT OR IGNORE INTO dispatch_records (complaint_id, agency_name, status) VALUES (?, 'สศค.', 'PENDING')", (cid_new,))
            triggered = db.run_auto_escalation_for_operator(conn, op["id"], actor_name=actor)
            message = f"จำลอง ESC-01 สำเร็จ: เพิ่มเคสร้องซ้ำ Y01 ของ {op['name']} ครบเกณฑ์ ≥3 ราย/30 วัน และยกระดับจาก 🟡 เป็น 🔴 แล้ว"

        elif rule == "ESC-02":
            # Ensure prior warning exists in 12 months for Y03 (or active Y code)
            target_code = "Y03"
            has_warn = cur.execute(
                "SELECT 1 FROM prior_warnings WHERE operator_id = ? AND behavior_code = ?",
                (op["id"], target_code)
            ).fetchone()
            if not has_warn:
                cur.execute("""
                    INSERT INTO prior_warnings (operator_id, behavior_code, warning_note, issued_at)
                    VALUES (?, ?, 'หนังสือแจ้งเตือนจำลอง สศค. ที่ กค 1004/2569', ?)
                """, (op["id"], target_code, db.iso_str(now - datetime.timedelta(days=90))))
            # Find or create a Y03 complaint
            c_row = cur.execute(
                "SELECT id FROM complaints WHERE operator_id = ? AND active_codes LIKE '%Y03%' ORDER BY id DESC LIMIT 1",
                (op["id"],)
            ).fetchone()
            if not c_row:
                tid = db.generate_tracking_id(conn)
                triage = db.analyze_triage(True, True, ["Y03"], "จำลองเคส ESC-02: ไม่ออกใบเสร็จซ้ำหลังเคยได้รับหนังสือเตือน", op["license_type"])
                cur.execute("""
                    INSERT INTO complaints (
                        tracking_id, is_licensed, operator_id, operator_name, license_no,
                        authorized_province_id, authorized_province_name,
                        borrow_province_id, borrow_province_name, is_in_province,
                        loan_amount, user_selected_codes, ai_detected_codes, active_codes,
                        narrative, triage_json, ai_suggested_level, final_level,
                        applicable_interest_cap, evidence_requirement, evidence_tag,
                        recommended_agencies, escalation_flags, officer_override, officer_status,
                        complainant_name, complainant_phone, complainant_id_masked, complainant_address,
                        pdpa_consent, signoff_name, signoff_timestamp, created_at, updated_at
                    ) VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, 1, 15000, '["Y03"]', '[]', '["Y03"]', ?, ?, 'YELLOW', 'YELLOW', '36%_PICO', 'MIN_1_FILE', 'หลักฐานเบื้องต้นครบ', '["สศค."]', '[]', 0, 'NEW', 'ผู้ร้องจำลอง (ESC-02)', '080-000-0002', '1-5001-xxxxx-00-2', ?, 1, 'ผู้ร้องจำลอง (ESC-02)', ?, ?, ?)
                """, (
                    tid, op["id"], op["name"], op["license_no"],
                    op["province_id"], op["province_name"], op["province_id"], op["province_name"],
                    "จำลองเคส ESC-02: ไม่ออกใบเสร็จรับเงินซ้ำหลังเคยได้รับแจ้งเตือนในรอบ 12 เดือน",
                    json.dumps(triage, ensure_ascii=False),
                    op["province_name"], db.thai_display_str(now), now_s, now_s
                ))
                cid_target = cur.lastrowid
                cur.execute("INSERT OR IGNORE INTO dispatch_records (complaint_id, agency_name, status) VALUES (?, 'สศค.', 'PENDING')", (cid_target,))
            else:
                cid_target = c_row["id"]
            triggered = db.run_auto_escalation_for_operator(conn, op["id"], trigger_complaint_id=cid_target, actor_name=actor)
            message = f"จำลอง ESC-02 สำเร็จ: {op['name']} เคยถูกแจ้งเตือน {target_code} ใน 12 เดือนและทำผิดซ้ำ ยกระดับ 🟡 → 🔴 แล้ว"

        elif rule == "ESC-03":
            # Administrative non-response 2 rounds (linked to Y06) — prefer licensed YELLOW case
            c_row = None
            if complaint_id:
                cand = cur.execute("SELECT * FROM complaints WHERE id = ?", (int(complaint_id),)).fetchone()
                if cand and cand["is_licensed"] and cand["final_level"] == "YELLOW":
                    c_row = cand
            if not c_row:
                c_row = cur.execute("SELECT * FROM complaints WHERE operator_id = ? AND is_licensed = 1 AND final_level = 'YELLOW' ORDER BY id DESC LIMIT 1", (op["id"],)).fetchone()
            if not c_row:
                c_row = cur.execute("SELECT * FROM complaints WHERE is_licensed = 1 AND final_level = 'YELLOW' ORDER BY id DESC LIMIT 1").fetchone()
            if not c_row:
                c_row = cur.execute("SELECT * FROM complaints WHERE operator_id = ? AND is_licensed = 1 ORDER BY id DESC LIMIT 1", (op["id"],)).fetchone()
            if not c_row:
                conn.close()
                return self.send_json({"error": "ไม่พบเคสระดับเหลืองสำหรับจำลอง ESC-03"}, 404)

            if channel == "B_POST":
                ch_label = "ทางเลือก B (ไปรษณีย์): รอบ 1 = 10 วันปฏิทิน / รอบ 2 = 5 วันปฏิทิน (แจ้งความคืบหน้าประชาชนวันที่ 12–13)"
                r1_sent = now - datetime.timedelta(days=16)
                r2_sent = now - datetime.timedelta(days=6)
            else:
                ch_label = "ทางเลือก A (e-Notice — จบใน 15 วัน): รอบ 1 = 7 วันปฏิทิน / รอบ 2 = 3 วันทำการ"
                r1_sent = now - datetime.timedelta(days=12)
                r2_sent = now - datetime.timedelta(days=5)

            esc_list = json.loads(c_row["escalation_flags"] or "[]")
            esc_obj = {
                "rule": "ESC-03",
                "badge": "ยกระดับ: ไม่ชี้แจงครบ 2 ครั้งตามขั้นตอนทางปกครอง",
                "reason": f"{ch_label} (เชื่อม Y06: ไม่ส่งสัญญาชี้แจง/เอกสาร)",
                "triggered_at": now_s,
            }
            if not any(e.get("rule") == "ESC-03" for e in esc_list):
                esc_list.append(esc_obj)
            codes = json.loads(c_row["active_codes"] or "[]")
            if "Y06" not in codes:
                codes.append("Y06")
            new_lvl = "RED" if c_row["final_level"] in ("GREEN", "YELLOW") else c_row["final_level"]
            cur.execute("""
                UPDATE complaints
                SET final_level = ?, escalation_flags = ?, active_codes = ?, y06_flagged = 1,
                    notice_channel = ?, notice_round1_sent_at = ?, notice_round2_sent_at = ?, updated_at = ?
                WHERE id = ?
            """, (
                new_lvl, json.dumps(esc_list, ensure_ascii=False), json.dumps(codes, ensure_ascii=False),
                channel, db.iso_str(r1_sent), db.iso_str(r2_sent), now_s, c_row["id"]
            ))
            cur.execute("""
                INSERT INTO audit_logs (complaint_id, action_type, actor_name, old_level, new_level, reason, created_at)
                VALUES (?, 'AUTO_ESCALATE', ?, ?, ?, ?, ?)
            """, (c_row["id"], actor, c_row["final_level"], new_lvl, f"[ESC-03] {ch_label}", now_s))
            triggered = [esc_obj]
            message = f"จำลอง ESC-03 สำเร็จ ({'e-Notice 7+3 วัน' if channel == 'A_ENOTICE' else 'ไปรษณีย์ 10+5 วัน'}): ยกระดับเคส {c_row['tracking_id']} จาก 🟡 → 🔴 พร้อมติดแท็ก Y06"

        elif rule == "ESC-05":
            # Ensure >= 3 distinct Y codes within 60 days on same operator
            sample_ys = [
                ("Y02", "แสดงอัตราดอกเบี้ยและค่าธรรมเนียมในใบสมัครไม่ชัดเจน"),
                ("Y04", "ยื่นเรื่องร้องเรียนกับบริษัทแล้วไม่ได้รับคำตอบภายใน 15 วัน"),
                ("Y05", "โฆษณาในเพจไม่ระบุเงื่อนไขค่าธรรมเนียมให้ชัดเจน"),
            ]
            for ycode, ytext in sample_ys:
                exists = cur.execute(
                    "SELECT 1 FROM complaints WHERE operator_id = ? AND active_codes LIKE ? AND created_at >= ?",
                    (op["id"], f"%{ycode}%", db.iso_str(now - datetime.timedelta(days=60)))
                ).fetchone()
                if not exists:
                    tid = db.generate_tracking_id(conn)
                    triage = db.analyze_triage(True, True, [ycode], f"จำลองเคส ESC-05: {ytext}", op["license_type"])
                    cur.execute("""
                        INSERT INTO complaints (
                            tracking_id, is_licensed, operator_id, operator_name, license_no,
                            authorized_province_id, authorized_province_name,
                            borrow_province_id, borrow_province_name, is_in_province,
                            loan_amount, user_selected_codes, ai_detected_codes, active_codes,
                            narrative, triage_json, ai_suggested_level, final_level,
                            applicable_interest_cap, evidence_requirement, evidence_tag,
                            recommended_agencies, escalation_flags, officer_override, officer_status,
                            complainant_name, complainant_phone, complainant_id_masked, complainant_address,
                            pdpa_consent, signoff_name, signoff_timestamp, created_at, updated_at
                        ) VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, 1, 20000, ?, '[]', ?, ?, ?, 'YELLOW', 'YELLOW', '36%_PICO', 'MIN_1_FILE', 'หลักฐานเบื้องต้นครบ', '["สศค.", "สคบ."]', '[]', 0, 'NEW', ?, '080-000-0005', '1-8001-xxxxx-05-0', ?, 1, ?, ?, ?, ?)
                    """, (
                        tid, op["id"], op["name"], op["license_no"],
                        op["province_id"], op["province_name"], op["province_id"], op["province_name"],
                        json.dumps([ycode]), json.dumps([ycode]),
                        f"จำลองเคส ESC-05 ({ycode}): {ytext}",
                        json.dumps(triage, ensure_ascii=False),
                        f"ผู้ร้องจำลอง (ESC-05 {ycode})", op["province_name"],
                        f"ผู้ร้องจำลอง (ESC-05 {ycode})", db.thai_display_str(now), now_s, now_s
                    ))
                    cid_new = cur.lastrowid
                    cur.execute("INSERT OR IGNORE INTO dispatch_records (complaint_id, agency_name, status) VALUES (?, 'สศค.', 'PENDING')", (cid_new,))
            triggered = db.run_auto_escalation_for_operator(conn, op["id"], actor_name=actor)
            message = f"จำลอง ESC-05 สำเร็จ: {op['name']} มีเคสระดับ Y หลายรหัส (≥3 รหัส/60 วัน) ระบบยกระดับเป็น 🔴 เชิงระบบแล้ว"
        else:
            conn.close()
            return self.send_json({"error": "กรุณาระบุกฎ ESC-01, ESC-02, ESC-03 หรือ ESC-05"}, 400)

        conn.commit()
        conn.close()
        self.send_json({"ok": True, "rule": rule, "message": message, "triggered": triggered})

    def handle_case_json(self, cid):
        conn = db.get_conn()
        row = conn.execute("SELECT * FROM complaints WHERE id = ?", (cid,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": "ไม่พบคำร้อง"}, 404)
        data = _row_to_complaint_dict(row, include_details=True, conn=conn)
        conn.close()
        raw = json.dumps(data, ensure_ascii=False, indent=2).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Disposition", f'attachment; filename="CasePack_{data["tracking_id"]}.json"')
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def handle_case_pack(self, cid):
        """Official print-ready PDF Case Pack (สรุปสำนวน + หลักกฎหมาย + หลักฐาน + Audit Log)."""
        conn = db.get_conn()
        row = conn.execute("SELECT * FROM complaints WHERE id = ?", (cid,)).fetchone()
        if not row:
            conn.close()
            return self.send_html("<h1>ไม่พบข้อมูลสำนวนคดี</h1>", 404)
        c = _row_to_complaint_dict(row, include_details=True, conn=conn)
        conn.close()

        lvl_colors = {
            "BLACK": ("#0F172A", "#F8FAFC", "⚫ นอกระบบ / พิโกเถื่อน (U01)"),
            "RED": ("#B91C1C", "#FEF2F2", "🔴 ความเสี่ยงสูง (แดง)"),
            "YELLOW": ("#B45309", "#FFFBEB", "🟡 ความเสี่ยงปานกลาง (เหลือง)"),
            "GREEN": ("#047857", "#ECFDF5", "🟢 ความเสี่ยงต่ำ (เขียว)"),
        }
        fg, bg, lvl_title = lvl_colors.get(c["final_level"], lvl_colors["GREEN"])
        cap_map = {
            "15%_CCC": "15% ต่อปี (ตาม ป.พ.พ. / ความเห็นอัยการ L008)",
            "36%_PICO": "36% ต่อปี (พิโกไฟแนนซ์ ไม่เกิน 50,000 บาท)",
            "28%_PICO_PLUS": "28% ต่อปี (พิโกพลัส ส่วนเกิน 50,000–100,000 บาท)",
            "N/A": "ไม่ระบุ",
        }
        triage = c.get("triage") or {}
        ff = triage.get("five_factor_assessment") or {}

        code_rows_html = ""
        for code in c["active_codes"]:
            info = db.BEHAVIOR_CODES.get(code, {})
            src = "ผู้ใช้ติ๊กเลือก" if code in c["user_selected_codes"] else "AI Safety Net / Auto-Escalation"
            code_rows_html += f"""
            <tr>
              <td><strong>{html.escape(code)}</strong></td>
              <td>{html.escape(info.get('title', code))}</td>
              <td>{html.escape(src)}</td>
              <td>{html.escape(info.get('law_layer1', '-'))}</td>
              <td>{html.escape(info.get('law_layer2', '-'))}</td>
            </tr>"""

        esc_html = ""
        if c["escalation_flags"]:
            items = "".join(f"<li><strong>{html.escape(e.get('rule',''))}</strong> — {html.escape(e.get('badge',''))} ({html.escape(e.get('reason',''))})</li>" for e in c["escalation_flags"])
            esc_html = f"""
            <div style="border:1.5px solid #DC2626; background:#FEF2F2; padding:10px 14px; border-radius:8px; margin-top:12px;">
              <strong style="color:#991B1B;">⚠️ ประวัติการยกระดับสีอัตโนมัติ (Auto-Escalation ชั้นที่ 2)</strong>
              <ul style="margin:6px 0 0 18px; padding:0;">{items}</ul>
            </div>"""

        file_rows_html = ""
        if c["files"]:
            for idx, f in enumerate(c["files"], start=1):
                file_rows_html += f"<tr><td>{idx}</td><td>{html.escape(f['original_name'])}</td><td>{html.escape(f.get('mime_type') or '-')}</td><td>{f.get('size_bytes', 0):,} bytes</td><td>{html.escape(f.get('uploaded_at') or '-')}</td></tr>"
        else:
            file_rows_html = f'<tr><td colspan="5" style="text-align:center; color:#B45309;"><strong>ไม่มีไฟล์แนบ</strong> — ติดแท็ก: {html.escape(c["evidence_tag"])} (Soft Requirement)</td></tr>'

        dispatch_rows_html = ""
        for dr in c["dispatch_records"]:
            ag = db.AGENCIES.get(dr["agency_name"], {})
            status_th = "จัดทำหนังสือแล้ว" if dr["status"] == "DISPATCHED" else "รอจัดทำหนังสือส่งต่อ"
            dispatch_rows_html += f"""
            <tr>
              <td><strong>{html.escape(ag.get('name', dr['agency_name']))}</strong></td>
              <td>{html.escape(ag.get('role', '-'))}</td>
              <td>{html.escape(ag.get('channel', '-'))}</td>
              <td>{html.escape(status_th)}</td>
              <td>{html.escape(dr.get('letter_ref') or '-')}</td>
            </tr>"""

        audit_rows_html = ""
        for al in c["audit_logs"]:
            lvl_chg = f"{al.get('old_level') or '-'} → {al.get('new_level') or '-'}"
            audit_rows_html += f"""
            <tr>
              <td style="white-space:nowrap;">{html.escape(al.get('created_at') or '-')}</td>
              <td>{html.escape(al.get('action_type') or '-')}</td>
              <td>{html.escape(al.get('actor_name') or '-')}</td>
              <td>{html.escape(lvl_chg)}</td>
              <td>{html.escape(al.get('reason') or '-')}</td>
            </tr>"""

        doc_html = f"""<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <title>Case Pack {html.escape(c['tracking_id'])} · สศค.</title>
  <link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    body {{ font-family: 'Sarabun', sans-serif; margin: 24px auto; max-width: 920px; color: #0F172A; font-size: 14px; line-height: 1.55; padding: 0 18px; }}
    .no-print {{ text-align: right; margin-bottom: 14px; display: flex; justify-content: flex-end; gap: 10px; }}
    .btn {{ background: #02449B; color: #fff; border: none; padding: 10px 18px; border-radius: 8px; cursor: pointer; font-weight: 700; font-family: inherit; font-size: 14px; }}
    .btn-sec {{ background: #F1F5F9; color: #0F172A; border: 1px solid #CBD5E1; }}
    .header {{ display: flex; align-items: center; gap: 16px; border-bottom: 3px solid #02449B; padding-bottom: 12px; margin-bottom: 16px; }}
    .header img {{ width: 64px; height: 64px; }}
    h1 {{ margin: 0; font-size: 20px; color: #0D1730; }}
    h2 {{ font-size: 15px; margin: 18px 0 8px; color: #02449B; border-left: 4px solid #02449B; padding-left: 8px; }}
    .badge {{ display: inline-block; padding: 4px 12px; border-radius: 999px; font-weight: 800; color: {fg}; background: {bg}; border: 1.5px solid {fg}; }}
    table {{ width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 13px; }}
    th, td {{ border: 1px solid #CBD5E1; padding: 6px 8px; text-align: left; vertical-align: top; }}
    th {{ background: #F1F6FD; font-weight: 700; color: #0D1730; }}
    .grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 10px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 12px; }}
    @media print {{ .no-print {{ display: none !important; }} body {{ margin: 0; max-width: none; }} }}
  </style>
</head>
<body>
  <div class="no-print">
    <button class="btn btn-sec" onclick="window.close()">ปิดหน้าต่าง</button>
    <button class="btn" onclick="window.print()">พิมพ์ / บันทึกเป็น PDF (Case Pack)</button>
  </div>

  <div class="header">
    <img src="/mof-seal.svg" alt="ตราประจำกระทรวงการคลัง" />
    <div style="flex:1;">
      <h1>ชุดเอกสารสรุปสำนวนเรื่องร้องเรียน (Official Case Pack)</h1>
      <div style="color:#475569; font-size:13px;">ศูนย์แจ้งการเงินนอกระบบ 1359 · สำนักงานเศรษฐกิจการคลัง (สศค.) กระทรวงการคลัง (ต้นแบบ นปร. รุ่นที่ 18)</div>
    </div>
    <div style="text-align:right;">
      <div style="font-size:16px; font-weight:800; color:#02449B;">{html.escape(c['tracking_id'])}</div>
      <div class="badge">{lvl_title}</div>
    </div>
  </div>

  <div class="grid">
    <div><strong>ชื่อบริษัท / ผู้ปล่อยกู้:</strong> {html.escape(c['operator_name'])}</div>
    <div><strong>เลขใบอนุญาต / สถานะ:</strong> {html.escape(c['license_no'] or '-')} ({'อยู่ในทะเบียน สศค.' if c['is_licensed'] else 'ไม่มีใบอนุญาต / นอกระบบ'})</div>
    <div><strong>จังหวัดที่ได้รับอนุญาต:</strong> {html.escape(c['authorized_province_name'] or '-')}</div>
    <div><strong>จังหวัดที่ผู้กู้ทำสัญญา:</strong> {html.escape(c['borrow_province_name'] or '-')} ({'ในเขต' if c['is_in_province'] else 'นอกเขต R01!'})</div>
    <div><strong>เพดานดอกเบี้ยอ้างอิง:</strong> {html.escape(cap_map.get(c['applicable_interest_cap'], c['applicable_interest_cap']))}</div>
    <div><strong>สถานะหลักฐาน:</strong> {html.escape(c['evidence_tag'])} ({html.escape(c['evidence_requirement'])})</div>
    <div><strong>ผู้ร้องเรียน:</strong> {html.escape(c['complainant_name'])} ({html.escape(c['complainant_id_masked'] or '-')})</div>
    <div><strong>โทร / ที่อยู่:</strong> {html.escape(c['complainant_phone'] or '-')} · {html.escape(c['complainant_address'] or '-')}</div>
    <div><strong>วันที่รับเรื่อง / SLA 15 วัน:</strong> {html.escape(c['created_at'])} (ครบ {html.escape(c['sla']['facil_15d_due_display'])})</div>
    <div><strong>การลงนาม (PDPA Sign-off):</strong> {html.escape(c['signoff_name'] or '-')} ({html.escape(c['signoff_timestamp'] or '-')})</div>
  </div>

  {esc_html}

  <h2>1. ข้อเท็จจริงและการประเมินความเสี่ยง 5 ปัจจัย (Hybrid AI Safety Net)</h2>
  <p style="margin:4px 0;"><strong>คำเล่าเหตุการณ์จากผู้ร้องเรียน:</strong> {html.escape(c['narrative'] or '-')}</p>
  <p style="margin:4px 0;"><strong>สรุปข้อเท็จจริงสำนวน:</strong> {html.escape(triage.get('summary') or '-')}</p>
  <p style="margin:4px 0;"><strong>เหตุผลประกอบการจัดสี:</strong> {html.escape(triage.get('reason') or '-')}</p>
  <table>
    <tr>
      <th>ผลกระทบ (Impact)</th>
      <th>ภัยคุกคามความปลอดภัย (Safety Threat)</th>
      <th>ขอบเขตความเสียหาย (Scope)</th>
      <th>ลักษณะพฤติการณ์ (Conduct)</th>
    </tr>
    <tr>
      <td>{html.escape(str(ff.get('impact','-')))}</td>
      <td>{html.escape(str(ff.get('safety_threat','-')))}</td>
      <td>{html.escape(str(ff.get('scope','-')))}</td>
      <td>{html.escape(str(ff.get('conduct','-')))}</td>
    </tr>
  </table>

  <h2>2. ฐานรหัสพฤติการณ์และกฎหมายที่เกี่ยวข้อง (Legal Triage Matrix)</h2>
  <table>
    <tr>
      <th style="width:60px;">รหัส</th>
      <th>พฤติการณ์ร้องเรียน</th>
      <th style="width:120px;">ที่มาของรหัส</th>
      <th>กฎหมายชั้นที่ 1 (กค./สศค.)</th>
      <th>กฎหมายชั้นที่ 2 (พ.ร.บ. หน่วยงานอื่น)</th>
    </tr>
    {code_rows_html}
  </table>

  <h2>3. รายการไฟล์หลักฐานประกอบสำนวน</h2>
  <table>
    <tr>
      <th style="width:40px;">#</th>
      <th>ชื่อไฟล์</th>
      <th>ประเภท</th>
      <th>ขนาด</th>
      <th>เวลาอัปโหลด</th>
    </tr>
    {file_rows_html}
  </table>

  <h2>4. รายชื่อหน่วยงานปลายทางสำหรับจัดทำหนังสือส่งต่อ (Phase 1 Manual Dispatch)</h2>
  <table>
    <tr>
      <th>หน่วยงานปลายทาง</th>
      <th>อำนาจหน้าที่/ขอบเขต</th>
      <th>ช่องทางประสานงาน</th>
      <th>สถานะส่งต่อ</th>
      <th>เลขที่หนังสืออ้างอิง</th>
    </tr>
    {dispatch_rows_html}
  </table>

  <h2>5. ประวัติการตรวจสอบและปรับแก้โดยเจ้าหน้าที่ (Audit Log)</h2>
  <table>
    <tr>
      <th>วันเวลา</th>
      <th>การดำเนินการ</th>
      <th>ผู้ดำเนินการ</th>
      <th>เปลี่ยนระดับสี</th>
      <th>รายละเอียด/เหตุผล</th>
    </tr>
    {audit_rows_html}
  </table>

  <div style="margin-top:26px; display:flex; justify-content:space-between; font-size:13px; color:#334155;">
    <div>ลงชื่อผู้ยื่นคำร้อง (อิเล็กทรอนิกส์): <strong>{html.escape(c['signoff_name'] or '-')}</strong><br/>วันเวลาลงนาม: {html.escape(c['signoff_timestamp'] or '-')}</div>
    <div style="text-align:right;">ลงชื่อเจ้าหน้าที่ผู้ตรวจสอบ สศค.: ___________________________<br/>พิมพ์เมื่อ: {html.escape(db.thai_display_str())}</div>
  </div>
</body>
</html>"""
        self.send_html(doc_html, download_name=f"CasePack_{c['tracking_id']}.html")

    def handle_petition_document(self, cid):
        """Render the EXACT signed Citizen Complaint Text Document (เอกสารคำร้องฉบับที่ผู้ร้องลงนามส่งมา)."""
        conn = db.get_conn()
        row = conn.execute("SELECT * FROM complaints WHERE id = ?", (cid,)).fetchone()
        if not row:
            conn.close()
            return self.send_html("<h1>ไม่พบเอกสารคำร้อง</h1>", 404)
        c = _row_to_complaint_dict(row, include_details=True, conn=conn)
        conn.close()

        sd = c.get("structured_details") or {}
        plain_issues = []
        for code in (c.get("user_selected_codes") or c.get("active_codes") or []):
            lbl = db.INTERNAL_TO_CITIZEN_LABEL.get(code, "ข้อร้องเรียนสินเชื่อพิโกไฟแนนซ์")
            if lbl not in plain_issues:
                plain_issues.append(lbl)

        req_actions = sd.get("requested_actions") or [
            "ตรวจสอบพฤติกรรมและการปฏิบัติตามกฎหมายของผู้ประกอบการและแอปพลิเคชัน",
            "ประสานงานและชี้แจงแนวทางการชำระคืนเฉพาะเงินต้นที่ได้รับจริงพร้อมดอกเบี้ยตามที่กฎหมายกำหนด",
        ]
        req_html = "".join(f"<li>{html.escape(str(r))}</li>" for r in req_actions)

        actual_amt = sd.get("actual_received") or (f"{c['loan_amount']:,.2f}" if c.get("loan_amount") else "")
        amt_display = f"{actual_amt} บาท" if actual_amt else "ไม่ระบุ"
        files_text = ", ".join(f["original_name"] for f in (c.get("files") or [])) if c.get("files") else "ยังไม่ได้แนบไฟล์ในขั้นตอนนี้ (สามารถแนบเพิ่มเติมได้ภายใน 7 วันทำการ)"
        work_addr_part = f" ที่อยู่ที่ทำงาน {html.escape(c['complainant_work_address'])}" if c.get("complainant_work_address") else ""
        app_or_op = sd.get("app_name") or c.get("operator_name") or "ผู้ให้กู้"
        lic_clause = f" (ระบุว่าให้บริการโดย {html.escape(c['operator_name'])} ใบอนุญาต {html.escape(c['license_no'] or '-')})" if c.get("is_licensed") else ""

        sec2_extra = ""
        if sd.get("invoice_ref"):
            sec2_extra += f"<li>หมายเลขอ้างอิงสัญญา / ใบแจ้งหนี้: <strong>{html.escape(str(sd['invoice_ref']))}</strong></li>"
        if sd.get("billed_total"):
            due_part = f" (กำหนดชำระ: {html.escape(str(sd['due_date_text']))})" if sd.get("due_date_text") else ""
            sec2_extra += f"<li>ยอดเรียกเก็บชำระรวมทั้งสิ้น: <strong>{html.escape(str(sd['billed_total']))}</strong>{due_part}</li>"
        if sd.get("hidden_fee_desc"):
            sec2_extra += f"<li>ค่าบริการแฝง / ขายพ่วงที่ถูกเรียกเก็บ: <strong>{html.escape(str(sd['hidden_fee_desc']))}</strong></li>"

        sec3_extra = ""
        if sd.get("app_name"):
            sec3_extra += f"<li>ชื่อแอปพลิเคชัน: <strong>{html.escape(str(sd['app_name']))}</strong></li>"
        if sd.get("app_website"):
            sec3_extra += f"<li>เว็บไซต์ทางการ: <strong>{html.escape(str(sd['app_website']))}</strong></li>"
        if sd.get("app_email"):
            sec3_extra += f"<li>อีเมลติดต่อ: <strong>{html.escape(str(sd['app_email']))}</strong></li>"

        doc_html = f"""<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <title>เอกสารคำร้อง {html.escape(c['tracking_id'])} · ศูนย์แจ้งการเงินนอกระบบ 1359</title>
  <link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <style>
    body {{ font-family: 'Sarabun', sans-serif; margin: 28px auto; max-width: 820px; color: #0F172A; font-size: 15px; line-height: 1.7; padding: 0 22px; }}
    .no-print {{ display: flex; justify-content: flex-end; gap: 10px; margin-bottom: 18px; }}
    .btn {{ background: #02449B; color: #fff; border: none; padding: 10px 18px; border-radius: 8px; cursor: pointer; font-weight: 700; font-family: inherit; font-size: 14px; }}
    .btn-sec {{ background: #F1F5F9; color: #0F172A; border: 1px solid #CBD5E1; }}
    .paper {{ border: 1.5px solid #CBD5E1; border-radius: 12px; padding: 32px 36px; background: #fff; }}
    .doc-head {{ display: flex; align-items: center; justify-content: space-between; gap: 16px; border-bottom: 2.5px solid #02449B; padding-bottom: 14px; margin-bottom: 18px; }}
    .doc-head img {{ width: 58px; height: 58px; }}
    h1 {{ margin: 0; font-size: 18px; color: #0D1730; }}
    h2 {{ font-size: 15px; margin: 16px 0 6px; color: #0D1730; }}
    ul {{ margin: 4px 0 8px 20px; padding: 0; }}
    li {{ margin-bottom: 3px; }}
    .sign-box {{ margin-top: 28px; display: flex; justify-content: flex-end; }}
    .sign-inner {{ text-align: center; min-width: 280px; border-top: 1px dashed #94A3B8; padding-top: 10px; font-size: 14px; }}
    @media print {{ .no-print {{ display: none !important; }} .paper {{ border: none; padding: 0; }} body {{ margin: 0; max-width: none; }} }}
  </style>
</head>
<body>
  <div class="no-print">
    <button class="btn btn-sec" onclick="window.close()">ปิดหน้าต่าง</button>
    <button class="btn" onclick="window.print()">พิมพ์ / บันทึกเอกสารคำร้อง (PDF)</button>
  </div>

  <div class="paper">
    <div class="doc-head">
      <div style="display:flex; align-items:center; gap:14px;">
        <img src="/mof-seal.svg" alt="ตรากระทรวงการคลัง" />
        <div>
          <h1>หนังสือร้องเรียนและขอให้ตรวจสอบพฤติกรรมผู้ประกอบธุรกิจสินเชื่อพิโกไฟแนนซ์</h1>
          <div style="font-size:13px; color:#475569;">ศูนย์แจ้งการเงินนอกระบบ (1359) · สำนักงานเศรษฐกิจการคลัง กระทรวงการคลัง</div>
        </div>
      </div>
      <div style="text-align:right; font-size:13px;">
        <div><strong>เลขรับเรื่อง:</strong> {html.escape(c['tracking_id'])}</div>
        <div style="color:#475569;">วันที่ยื่น: {html.escape(c['signoff_timestamp'] or c['created_at'])}</div>
      </div>
    </div>

    <p><strong>เรียน</strong> ผู้อำนวยการสำนักงานเศรษฐกิจการคลัง / ศูนย์รับแจ้งการเงินนอกระบบ (1359)</p>

    <p style="text-indent: 2em;">
      ข้าพเจ้า <strong>{html.escape(c['complainant_name'] or '-')}</strong>
      เลขประจำตัวประชาชน <strong>{html.escape(c['complainant_id_masked'] or '-')}</strong>
      ที่อยู่ปัจจุบัน <strong>{html.escape(c['complainant_address'] or '-')}</strong>{work_addr_part}
      โทรศัพท์ <strong>{html.escape(c['complainant_phone'] or '-')}</strong>
      ขอยื่นเรื่องร้องเรียนและขอให้ทางสำนักงานเศรษฐกิจการคลัง (สศค.) ตรวจสอบพฤติกรรมการให้บริการของ
      <strong>{html.escape(str(app_or_op))}</strong>{lic_clause} โดยมีรายละเอียดดังนี้
    </p>

    <h2>1. ข้อมูลการรับเงินกู้</h2>
    <ul>
      <li>วันที่และเวลาที่ได้รับเงินโอน: <strong>{html.escape(str(sd.get('transfer_datetime') or 'ไม่ระบุ'))}</strong></li>
      <li>บัญชีธนาคารผู้รับโอน (ผู้กู้): <strong>{html.escape(str(sd.get('receiver_bank') or 'ไม่ระบุ'))}</strong></li>
      <li>จำนวนเงินที่ได้รับจริง: <strong>{html.escape(amt_display)}</strong></li>
      <li>บัญชีต้นทางผู้โอน (ผู้ให้กู้): <strong>{html.escape(str(sd.get('sender_bank') or c.get('lender_bank_account') or 'ไม่ระบุ'))}</strong></li>
    </ul>

    <h2>2. พฤติกรรมที่เข้าข่ายผิดกฎหมายและเอาเปรียบผู้บริโภค</h2>
    <ul>
      {sec2_extra}
      <li>ประเด็นที่ร้องเรียน: <strong>{html.escape(' · '.join(plain_issues) or 'ตามรายละเอียดเหตุการณ์')}</strong></li>
      <li>รายละเอียดเพิ่มเติม: {html.escape(c['narrative'] or '-')}</li>
    </ul>

    <h2>3. ข้อมูลบริษัทจากหน้าแอปพลิเคชัน / ช่องทางติดต่อ</h2>
    <ul>
      <li>ชื่อบริษัท / ผู้ให้กู้: <strong>{html.escape(c['operator_name'] or '-')}</strong></li>
      {sec3_extra}
      <li>ที่อยู่บริษัท / จังหวัดที่ทำสัญญา: <strong>{html.escape(str(sd.get('app_address') or f"จังหวัด{c['borrow_province_name']}"))}</strong></li>
    </ul>

    <h2>4. สิ่งที่ขอให้ สศค. ดำเนินการ</h2>
    <ul>
      {req_html}
    </ul>

    <p style="margin-top:16px;">
      <strong>ทั้งนี้ ข้าพเจ้าได้แนบหลักฐานประกอบการพิจารณา:</strong> {html.escape(files_text)}
    </p>

    <div class="sign-box">
      <div class="sign-inner">
        <div>ขอแสดงความนับถือ</div>
        <div style="margin:10px 0 4px; font-weight:800; font-size:16px; color:#02449B;">({html.escape(c['signoff_name'] or c['complainant_name'] or '-')})</div>
        <div style="font-size:12px; color:#475569;">ผู้ร้องเรียน (ลงนามยืนยันทางอิเล็กทรอนิกส์ พร้อมยินยอม PDPA)</div>
        <div style="font-size:12px; color:#475569;">ประทับเวลา: {html.escape(c['signoff_timestamp'] or c['created_at'])}</div>
      </div>
    </div>
  </div>
</body>
</html>"""
        self.send_html(doc_html, download_name=f"Petition_{c['tracking_id']}.html")


def run_server():
    db.init_db()
    server = ThreadingHTTPServer(("0.0.0.0", PORT), PicoConnectHandler)
    print(f"Pico Connect Risk-Based Legal Triage server running at http://127.0.0.1:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server.")
        server.server_close()


if __name__ == "__main__":
    run_server()
