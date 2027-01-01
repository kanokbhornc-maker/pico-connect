import os
import io
import re
import json
import hmac
import hashlib
import base64
import uuid
import zipfile
import mimetypes
import urllib.parse
import difflib
from xml.sax.saxutils import escape as xml_escape
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler

import database as db

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
UPLOADS_DIR = db.UPLOADS_DIR

PORT = int(os.environ.get("PORT", "8085"))

# Officer demo credentials & active session store (Prototype Auth)
OFFICER_ACCOUNTS = {
    "officer": {"password": "fpo1359", "name": "นายธนากร ศรีคลัง (นักวิชาการคลัง สศค.)", "role": "เจ้าหน้าที่กำกับดูแลพิโกไฟแนนซ์"},
    "admin": {"password": "1359", "name": "ผู้บริหาร กพช. สศค.", "role": "ผู้อำนวยการกองฯ"},
}
OFFICER_SECRET = os.environ.get("OFFICER_SECRET", "pico-connect-fpo-1359-prototype-secret").encode("utf-8")
REVOKED_TOKENS = set()


def _sign_officer_token(payload_dict):
    raw = json.dumps(payload_dict, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    b64 = base64.urlsafe_b64encode(raw).decode("ascii")
    sig = hmac.new(OFFICER_SECRET, b64.encode("ascii"), hashlib.sha256).hexdigest()
    return f"{b64}.{sig}"


def _verify_officer_token(token):
    if not token or "." not in token or token in REVOKED_TOKENS:
        return None
    try:
        b64, sig = token.split(".", 1)
        expected = hmac.new(OFFICER_SECRET, b64.encode("ascii"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        return json.loads(base64.urlsafe_b64decode(b64.encode("ascii")).decode("utf-8"))
    except Exception:
        return None


def sanitize_filename(name):
    base = os.path.basename(name or "file")
    base = re.sub(r"[^\w\.\-\u0E00-\u0E7F ]+", "_", base)
    return base[:120] or "evidence_file"


class PicoConnectHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        print(f"[PicoConnect] {self.address_string()} - {fmt % args}")

    def send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def send_html(self, html_str, status=200):
        body = html_str.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def serve_file(self, filepath):
        if not os.path.isfile(filepath):
            self.send_error(404, "File not found")
            return
        ctype, _ = mimetypes.guess_type(filepath)
        if filepath.endswith(".svg"):
            ctype = "image/svg+xml"
        elif not ctype:
            ctype = "application/octet-stream"
        with open(filepath, "rb") as f:
            data = f.read()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        qs = urllib.parse.parse_qs(parsed.query)

        # API routes
        if path == "/api/meta":
            return self.handle_meta()
        if path == "/api/ai-screen":
            return self.handle_ai_screen(qs)
        if path == "/api/public/operators":
            return self.handle_public_operators(qs)
        if path == "/api/public/cases":
            return self.handle_public_cases(qs)
        if path.startswith("/api/cases/"):
            case_code = urllib.parse.unquote(path[len("/api/cases/"):]).strip("/")
            return self.handle_get_case(case_code)
        if path == "/api/officer/me":
            return self.handle_officer_me(qs)
        if path == "/api/officer/dashboard":
            if not self._require_officer(qs):
                return
            return self.handle_officer_dashboard(qs)
        if path.startswith("/api/officer/companies/"):
            if not self._require_officer(qs):
                return
            rest = path[len("/api/officer/companies/"):].strip("/")
            parts = rest.split("/")
            if len(parts) == 1 and parts[0].isdigit():
                return self.handle_officer_company_detail(int(parts[0]))
            if len(parts) == 2 and parts[0].isdigit() and parts[1] == "bundle":
                return self.handle_officer_company_bundle(int(parts[0]))
            if len(parts) == 2 and parts[0].isdigit() and parts[1] == "export-excel":
                return self.handle_officer_company_excel(int(parts[0]))

        # Uploaded evidence files
        if path.startswith("/uploads/"):
            fname = os.path.basename(urllib.parse.unquote(path[len("/uploads/"):]))
            return self.serve_file(os.path.join(UPLOADS_DIR, fname))

        # Static frontend assets
        if path == "/" or path in ("/complaint", "/officer", "/tracking") or path.startswith("/case/") or path.startswith("/officer/"):
            return self.serve_file(os.path.join(STATIC_DIR, "index.html"))

        rel = path.lstrip("/")
        safe_path = os.path.normpath(os.path.join(STATIC_DIR, rel))
        if safe_path.startswith(STATIC_DIR) and os.path.isfile(safe_path):
            return self.serve_file(safe_path)

        return self.send_error(404, "Not found")

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        try:
            if path == "/api/officer/login":
                return self.handle_officer_login()
            if path == "/api/officer/logout":
                return self.handle_officer_logout()
            if path == "/api/thaid/verify":
                return self.handle_thaid_verify()
            if path == "/api/traffy/sync":
                return self.handle_traffy_sync()
            if path == "/api/complaints":
                return self.handle_create_complaint()
            if path.startswith("/api/cases/") and path.endswith("/comment"):
                case_code = urllib.parse.unquote(path[len("/api/cases/"):-len("/comment")]).strip("/")
                return self.handle_case_comment(case_code)
            if path.startswith("/api/cases/") and path.endswith("/rate"):
                case_code = urllib.parse.unquote(path[len("/api/cases/"):-len("/rate")]).strip("/")
                return self.handle_case_rate(case_code)
            if path.startswith("/api/cases/") and path.endswith("/notify"):
                case_code = urllib.parse.unquote(path[len("/api/cases/"):-len("/notify")]).strip("/")
                return self.handle_case_notify(case_code)
            if path.startswith("/api/cases/") and path.endswith("/forward"):
                case_code = urllib.parse.unquote(path[len("/api/cases/"):-len("/forward")]).strip("/")
                return self.handle_forward_case(case_code)
            if path.startswith("/api/officer/complaints/") and path.endswith("/update"):
                if not self._require_officer({}):
                    return
                cid = path[len("/api/officer/complaints/"):-len("/update")].strip("/")
                if cid.isdigit():
                    return self.handle_officer_update_complaint(int(cid))
            if path.startswith("/api/officer/complaints/") and path.endswith("/reply"):
                sess = self._require_officer({})
                if not sess:
                    return
                cid = path[len("/api/officer/complaints/"):-len("/reply")].strip("/")
                if cid.isdigit():
                    return self.handle_officer_reply_complaint(int(cid), sess)
            if path.startswith("/api/officer/companies/") and path.endswith("/action"):
                if not self._require_officer({}):
                    return
                oid = path[len("/api/officer/companies/"):-len("/action")].strip("/")
                if oid.isdigit():
                    return self.handle_officer_company_action(int(oid))
            return self.send_json({"error": "Endpoint not found"}, 404)
        except Exception as e:
            return self.send_json({"error": str(e)}, 500)

    # --- Officer Auth Helpers ---

    def _get_officer_session(self, qs):
        token = (self.headers.get("X-Officer-Token") or (qs.get("token") or [""])[0] or "").strip()
        return _verify_officer_token(token)

    def _require_officer(self, qs):
        sess = self._get_officer_session(qs)
        if not sess:
            self.send_json({"error": "กรุณาเข้าสู่ระบบเจ้าหน้าที่ สศค. ก่อนเข้าถึงข้อมูล"}, 401)
            return None
        return sess

    def handle_officer_login(self):
        body = self.read_json_body()
        username = (body.get("username") or "").strip().lower()
        password = (body.get("password") or "").strip()
        acc = OFFICER_ACCOUNTS.get(username)
        if not acc or acc["password"] != password:
            return self.send_json({"error": "ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง (ทดสอบ: officer / fpo1359)"}, 401)
        sess = {"username": username, "name": acc["name"], "role": acc["role"], "login_at": db.now_thai_str()}
        token = _sign_officer_token(sess)
        self.send_json({"ok": True, "token": token, **sess})

    def handle_officer_logout(self):
        token = (self.headers.get("X-Officer-Token") or "").strip()
        if token:
            REVOKED_TOKENS.add(token)
        self.send_json({"ok": True})

    def handle_officer_me(self, qs):
        sess = self._get_officer_session(qs)
        if not sess:
            return self.send_json({"authenticated": False}, 200)
        self.send_json({"authenticated": True, **sess})

    # --- Handlers ---

    def handle_meta(self):
        conn = db.get_conn()
        rows = conn.execute("""
            SELECT province_id, COUNT(*) as total,
                   SUM(CASE WHEN license_status='active' THEN 1 ELSE 0 END) as active_count
            FROM operators GROUP BY province_id
        """).fetchall()
        counts = {r["province_id"]: {"total": r["total"], "active": r["active_count"]} for r in rows}
        provinces = []
        for p in db.PROVINCES_77:
            item = dict(p)
            c = counts.get(p["id"], {"total": 0, "active": 0})
            item["operator_count"] = c["active"]
            item["total_count"] = c["total"]
            provinces.append(item)

        status_counts = conn.execute("""
            SELECT license_status, COUNT(*) as cnt FROM operators GROUP BY license_status
        """).fetchall()
        status_map = {r["license_status"]: r["cnt"] for r in status_counts}
        conn.close()

        self.send_json({
            "provinces": provinces,
            "issues": list(db.ISSUE_CATALOG.values()),
            "case_steps": db.CASE_STEPS,
            "license_status_counts": status_map,
            "last_updated": db.now_thai_str(),
        })

    def handle_ai_screen(self, qs):
        """AI-assisted screening of company/app names against the authorized Pico Finance registry."""
        raw_q = (qs.get("q") or [""])[0].strip()
        if not raw_q:
            return self.send_json({"error": "กรุณากรอกชื่อบริษัทหรือชื่อแอปพลิเคชันปล่อยสินเชื่อ"}, 400)

        def normalize(s):
            s = (s or "").lower()
            # Remove common Thai/English legal & app prefixes/suffixes for smart matching
            tokens_rm = [
                "บริษัท", "จำกัด (มหาชน)", "จำกัด", "บจก.", "บจก", "หจก.", "หจก",
                "แอปพลิเคชัน", "แอปพลิเคชั่น", "แอปฯ", "แอป", "application", "app",
                "co., ltd.", "co.,ltd.", "ltd.", "inc.", "(ระงับชั่วคราว)", "(เลิกกิจการ)"
            ]
            for t in tokens_rm:
                s = s.replace(t, " ")
            s = re.sub(r"[\s\.\,\-\(\)\/\'\"]+", "", s)
            return s

        q_norm = normalize(raw_q)
        if len(q_norm) < 2:
            q_norm = re.sub(r"\s+", "", raw_q.lower())

        conn = db.get_conn()
        ops = conn.execute("""
            SELECT id, code, name, license_type, license_no, province_id, province_name,
                   district, phone, license_status, status_note
            FROM operators
            ORDER BY CASE WHEN license_status='active' THEN 0 ELSE 1 END, id ASC
        """).fetchall()
        conn.close()

        scored = []
        for op in ops:
            name_norm = normalize(op["name"])
            lic_norm = re.sub(r"[\s\.\/\-]+", "", (op["license_no"] or "").lower())
            q_compact = re.sub(r"[\s\.\/\-]+", "", raw_q.lower())

            score = 0.0
            reason = ""
            if q_compact and lic_norm and q_compact == lic_norm:
                score = 1.0
                reason = "ตรงกับเลขที่ใบอนุญาตโดยตรง"
            elif q_norm and name_norm and q_norm == name_norm:
                score = 1.0
                reason = "ชื่อตรงกับบัญชีรายชื่อพิโกไฟแนนซ์ที่ได้รับอนุญาต"
            elif q_norm and name_norm and (q_norm in name_norm or (len(name_norm) >= 4 and name_norm in q_norm)):
                ratio = min(len(q_norm), len(name_norm)) / max(len(q_norm), len(name_norm))
                score = max(0.82, 0.72 + 0.28 * ratio)
                reason = "ชื่อใกล้เคียงและพบในบัญชีรายชื่อพิโกไฟแนนซ์"
            else:
                seq = difflib.SequenceMatcher(None, q_norm, name_norm).ratio()
                if seq >= 0.62:
                    score = seq
                    reason = "ตรวจพบชื่อใกล้เคียงกับผู้ประกอบการในทะเบียน"

            if score >= 0.62:
                scored.append({
                    **dict(op),
                    "match_score": round(score * 100),
                    "match_reason": reason,
                })

        scored.sort(key=lambda x: (0 if x["license_status"] == "active" else 1, -x["match_score"]))
        top_matches = scored[:5]

        if top_matches:
            best = top_matches[0]
            status_txt = "เปิดดำเนินการ (ได้รับอนุญาต)" if best["license_status"] == "active" else (
                "ถูกสั่งพัก/ระงับชั่วคราว" if best["license_status"] == "suspended" else (
                    "ถูกเพิกถอนใบอนุญาต" if best["license_status"] == "revoked" else "เลิกกิจการแล้ว"
                )
            )
            return self.send_json({
                "matched": True,
                "query": raw_q,
                "confidence": best["match_score"],
                "matches": top_matches,
                "top_match": best,
                "ai_summary": f"ระบบคัดกรองพบชื่อตรงกับบัญชีรายชื่อสินเชื่อพิโกไฟแนนซ์ (สินเชื่อรายย่อยระดับจังหวัดภายใต้การกำกับ): {best['name']} ({best['license_no']} · {status_txt})",
            })

        return self.send_json({
            "matched": False,
            "query": raw_q,
            "confidence": 0,
            "matches": [],
            "top_match": None,
            "ai_summary": f"ไม่พบชื่อ \"{raw_q}\" ในบัญชีรายชื่อผู้ประกอบธุรกิจสินเชื่อพิโกไฟแนนซ์ (สินเชื่อรายย่อยระดับจังหวัดภายใต้การกำกับ) ที่ได้รับอนุญาตจากกระทรวงการคลัง กรุณาโทรสายด่วน 1359 เพื่อตรวจสอบและขอความช่วยเหลือ",
        })

    def handle_public_operators(self, qs):
        province_id = (qs.get("province_id") or [""])[0].strip()
        status = (qs.get("status") or ["active"])[0].strip()
        q = (qs.get("q") or [""])[0].strip()

        conn = db.get_conn()
        sql = """
            SELECT id, code, name, license_type, license_no, juristic_id,
                   province_id, province_name, region, district, address,
                   phone, open_date, license_status, status_note, lat, lng
            FROM operators WHERE 1=1
        """
        params = []
        if province_id and province_id != "all":
            sql += " AND province_id = ?"
            params.append(province_id)
        if status and status != "all":
            sql += " AND license_status = ?"
            params.append(status)
        if q:
            sql += " AND (name LIKE ? OR province_name LIKE ? OR district LIKE ? OR license_no LIKE ?)"
            like = f"%{q}%"
            params.extend([like, like, like, like])
        sql += " ORDER BY province_name, id ASC"

        rows = [dict(r) for r in conn.execute(sql, params).fetchall()]
        conn.close()
        # NOTE: Per Slide 10 Governance Decision #1, public endpoint NEVER returns internal risk colors or scores.
        self.send_json({"operators": rows, "total": len(rows)})

    def handle_thaid_verify(self):
        body = self.read_json_body()
        national_id = re.sub(r"\D", "", str(body.get("national_id") or ""))
        provider = (body.get("provider") or "thaid").strip().lower()
        provider_map = {
            "paotang": ("PAOTANG", "เป๋าตัง (Paotang)"),
            "thangrat": ("THANGRAT", "ทางรัฐ (DGA)"),
            "thaid": ("THAID", "ThaiD (กรมการปกครอง)"),
        }
        prefix, provider_label = provider_map.get(provider, ("THAID", "ThaiD (กรมการปกครอง)"))
        full_name = (body.get("full_name") or f"ผู้ใช้งานยืนยันตัวตน {provider_label}").strip()
        if len(national_id) != 13:
            return self.send_json({"error": f"กรุณากรอกเลขประจำตัวประชาชน 13 หลัก ({provider_label})"}, 400)
        ref = f"{prefix}-69-{uuid.uuid4().hex[:6].upper()}"
        formatted_nid = f"{national_id[0]}-{national_id[1:5]}-{national_id[5:10]}-{national_id[10:12]}-{national_id[12]}"
        self.send_json({
            "verified": True,
            "provider": provider if provider in provider_map else "thaid",
            "provider_label": provider_label,
            "thaid_ref": ref,
            "full_name": full_name,
            "national_id": formatted_nid,
            "masked_id": f"{national_id[0]}-xxxx-xxxxx-{national_id[-3:-1]}-{national_id[-1]}",
            "verified_at": db.now_thai_str(),
        })

    def handle_create_complaint(self):
        body = self.read_json_body()
        raw_issue_types = body.get("issue_types")
        if isinstance(raw_issue_types, list) and len(raw_issue_types) > 0:
            issue_types = [str(x).strip() for x in raw_issue_types if str(x).strip() in db.ISSUE_CATALOG]
        else:
            single = (body.get("issue_type") or "").strip()
            issue_types = [single] if single in db.ISSUE_CATALOG else []

        if not issue_types:
            return self.send_json({"error": "กรุณาเลือกประเด็นที่ร้องเรียนอย่างน้อย 1 ประเด็น"}, 400)

        # Primary issue_type = highest severity among selected issues
        issue_type = max(issue_types, key=lambda k: db.ISSUE_CATALOG[k]["severity"])
        issue_types_json = json.dumps(issue_types, ensure_ascii=False)

        issue_custom = (body.get("issue_custom") or "").strip()
        if "other" in issue_types and not issue_custom:
            return self.send_json({"error": "กรุณาระบุหัวข้อเรื่องร้องเรียนเพิ่มเติม"}, 400)

        files = body.get("files") or []
        if len(files) < 1:
            return self.send_json({"error": "กรุณาแนบหลักฐานประกอบอย่างน้อย 1 ไฟล์ (ข้อ 2)"}, 400)

        thaid_verified = bool(body.get("thaid_verified"))
        kyc_provider = (body.get("kyc_provider") or ("thaid" if thaid_verified else "manual")).strip().lower()
        circumstance = (body.get("circumstance") or "").strip()
        raw_prior = body.get("prior_agencies")
        if isinstance(raw_prior, list):
            prior_agencies = ", ".join(str(x).strip() for x in raw_prior if str(x).strip())
        else:
            prior_agencies = str(raw_prior or "").strip()
        prior_stage = (body.get("prior_stage") or "").strip()
        pdpa_consent = 1 if body.get("pdpa_consent") else 0
        signoff_name = (body.get("signoff_name") or "").strip()
        signoff_timestamp = (body.get("signoff_timestamp") or db.now_thai_str()).strip()

        if not pdpa_consent:
            return self.send_json({"error": "กรุณากดยินยอมนโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA) ก่อนส่งคำร้อง"}, 400)
        if not signoff_name:
            return self.send_json({"error": "กรุณาลงลายมือชื่ออิเล็กทรอนิกส์ (Sign-off) ยืนยันคำร้องก่อนส่ง"}, 400)

        complainant_name = (body.get("complainant_name") or "").strip()
        complainant_national_id = (body.get("complainant_national_id") or "").strip()
        nid_digits = re.sub(r"\D", "", complainant_national_id)
        complainant_phone = (body.get("complainant_phone") or "").strip()
        complainant_address = (body.get("complainant_address") or "").strip()
        complainant_work_address = (body.get("complainant_work_address") or "").strip()

        if not thaid_verified:
            if not complainant_name or len(nid_digits) != 13 or not complainant_phone or not complainant_address:
                return self.send_json({
                    "error": "กรุณายืนยันตัวตนผ่าน e-KYC (เป๋าตัง/ทางรัฐ/ThaiD) หรือกรอก ชื่อ-นามสกุล เลขบัตรประชาชน 13 หลัก เบอร์โทร และที่อยู่ตามทะเบียนบ้านให้ครบถ้วน"
                }, 400)
            complainant_national_id = f"{nid_digits[0]}-{nid_digits[1:5]}-{nid_digits[5:10]}-{nid_digits[10:12]}-{nid_digits[12]}"

        operator_id = body.get("operator_id")
        operator_name_input = (body.get("operator_name") or "").strip()
        province_name = (body.get("province_name") or "นครศรีธรรมราช").strip()
        description = (body.get("description") or "").strip()
        thaid_ref = (body.get("thaid_ref") or (f"MANUAL-{uuid.uuid4().hex[:6].upper()}" if not thaid_verified else f"KYC-69-{uuid.uuid4().hex[:6].upper()}")).strip()

        conn = db.get_conn()
        if operator_id:
            op = conn.execute("SELECT id, name, province_name FROM operators WHERE id = ?", (operator_id,)).fetchone()
            if op:
                operator_name_input = op["name"]
                province_name = op["province_name"]
            else:
                operator_id = None

        case_code = db.generate_case_code(conn)
        now_str = db.now_thai_str()

        # Auto-assign initial evidence grade based on attachments (officer can re-grade later)
        if len(files) >= 2:
            initial_grade = "A"
        elif len(files) == 1:
            initial_grade = "B"
        else:
            initial_grade = "C"

        issue_info = db.ISSUE_CATALOG[issue_type]
        selected_labels = [
            (f"อื่นๆ: {issue_custom}" if k == "other" and issue_custom else db.ISSUE_CATALOG[k]["label"])
            for k in issue_types
        ]
        display_issue = ", ".join(selected_labels)
        default_advice = (
            f"ระบบได้รับเรื่องร้องเรียนประเด็น '{display_issue}' เรียบร้อยแล้ว "
            f"เจ้าหน้าที่ สศค. จะตรวจสอบหลักฐานภายใน 3 วันทำการ · {issue_info['legal_note']}"
        )

        kyc_labels = {"paotang": "เป๋าตัง", "thangrat": "ทางรัฐ", "thaid": "ThaiD", "manual": "กรอกข้อมูลด้วยตนเอง"}
        kyc_lbl = kyc_labels.get(kyc_provider, "กรอกข้อมูลด้วยตนเอง")
        cur = conn.cursor()
        cur.execute("""
            INSERT INTO complaints (
                case_code, operator_id, operator_name_input, province_name, issue_type, issue_custom, issue_types_json,
                circumstance, prior_agencies, prior_stage,
                description, complainant_name, complainant_national_id, complainant_phone, complainant_address, complainant_work_address,
                kyc_provider, thaid_verified, thaid_ref,
                evidence_grade, verified_by_officer, step, officer_advice,
                pdpa_consent, signoff_name, signoff_timestamp,
                created_at, updated_at
            ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        """, (
            case_code, operator_id, operator_name_input or "ไม่ระบุผู้ประกอบการ / แอบอ้าง",
            province_name, issue_type, issue_custom, issue_types_json,
            circumstance, prior_agencies, prior_stage, description,
            complainant_name or f"ผู้ร้องเรียนผ่าน {kyc_lbl}", complainant_national_id, complainant_phone,
            complainant_address or f"จ.{province_name}", complainant_work_address,
            kyc_provider, 1 if thaid_verified else 0, thaid_ref, initial_grade, 0, 1, default_advice,
            pdpa_consent, signoff_name, signoff_timestamp, now_str, now_str
        ))
        complaint_id = cur.lastrowid

        cur.execute("""
            INSERT INTO case_timeline (complaint_id, actor_type, actor_name, status_badge, message, created_at)
            VALUES (?, 'citizen', ?, 'รับเรื่องแล้ว', ?, ?)
        """, (
            complaint_id,
            complainant_name or "ผู้ร้องเรียน",
            f"ยื่นคำร้องประเด็น '{display_issue}' พร้อมแนบไฟล์หลักฐาน {len(files)} ไฟล์ (ยืนยันตัวตน: {kyc_lbl} · ลงนามอิเล็กทรอนิกส์: {signoff_name} เวลา {signoff_timestamp})",
            now_str
        ))

        # Save uploaded files (base64 dataUrl)
        saved_files = []
        os.makedirs(UPLOADS_DIR, exist_ok=True)
        for fobj in files[:10]:
            orig_name = sanitize_filename(fobj.get("name") or "evidence")
            checklist_item = (fobj.get("checklist_item") or "หลักฐานประกอบ").strip()
            mime = (fobj.get("type") or "application/octet-stream").strip()
            data_b64 = fobj.get("data_base64") or ""
            if "," in data_b64:
                data_b64 = data_b64.split(",", 1)[1]
            try:
                raw_bytes = base64.b64decode(data_b64) if data_b64 else b""
            except Exception:
                raw_bytes = b""
            if len(raw_bytes) > 8 * 1024 * 1024:
                continue  # skip >8MB
            ext = os.path.splitext(orig_name)[1] or ".bin"
            stored_name = f"{case_code}_{uuid.uuid4().hex[:8]}{ext}"
            with open(os.path.join(UPLOADS_DIR, stored_name), "wb") as fp:
                fp.write(raw_bytes)
            cur.execute("""
                INSERT INTO evidence_files (complaint_id, checklist_item, original_name, stored_name, mime_type, file_size, uploaded_at)
                VALUES (?,?,?,?,?,?,?)
            """, (complaint_id, checklist_item, orig_name, stored_name, mime, len(raw_bytes), now_str))
            saved_files.append({
                "checklist_item": checklist_item,
                "original_name": orig_name,
                "url": f"/uploads/{stored_name}",
            })

        conn.commit()
        conn.close()
        self.send_json({
            "ok": True,
            "case_code": case_code,
            "complaint_id": complaint_id,
            "evidence_grade": initial_grade,
            "files_saved": len(saved_files),
        }, 201)

    def handle_get_case(self, case_code):
        conn = db.get_conn()
        row = conn.execute("""
            SELECT c.*, o.name as linked_operator_name, o.license_no, o.license_type, o.license_status
            FROM complaints c
            LEFT JOIN operators o ON c.operator_id = o.id
            WHERE UPPER(c.case_code) = UPPER(?)
        """, (case_code,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": f"ไม่พบเลขเคส {case_code} ในระบบ"}, 404)

        files = [dict(r) for r in conn.execute(
            "SELECT id, checklist_item, original_name, stored_name, mime_type, file_size, uploaded_at FROM evidence_files WHERE complaint_id = ?",
            (row["id"],)
        ).fetchall()]
        timeline = [dict(t) for t in conn.execute(
            "SELECT id, actor_type, actor_name, status_badge, message, created_at FROM case_timeline WHERE complaint_id = ? ORDER BY id ASC",
            (row["id"],)
        ).fetchall()]
        conn.close()

        data = dict(row)
        issue_info = db.ISSUE_CATALOG.get(data["issue_type"], {"label": data["issue_type"], "legal_note": ""})
        parsed_types = []
        if data.get("issue_types_json"):
            try:
                parsed_types = json.loads(data["issue_types_json"])
            except Exception:
                parsed_types = []
        if not parsed_types:
            parsed_types = [data["issue_type"]]
        issue_labels = [
            (f"อื่นๆ: {data['issue_custom']}" if k == "other" and data.get("issue_custom") else db.ISSUE_CATALOG.get(k, {}).get("label", k))
            for k in parsed_types
        ]
        data["issue_types"] = parsed_types
        data["issue_labels"] = issue_labels
        data["issue_label"] = ", ".join(issue_labels)
        data["legal_note"] = issue_info.get("legal_note", "")
        data["files"] = [
            {**f, "url": f"/uploads/{f['stored_name']}"} for f in files
        ]
        data["timeline"] = timeline
        self.send_json(data)

    def handle_case_comment(self, case_code):
        body = self.read_json_body()
        msg = (body.get("message") or "").strip()
        files = body.get("files") or []
        if not msg and not files:
            return self.send_json({"error": "กรุณากรอกข้อความเพิ่มเติมหรือแนบไฟล์หลักฐาน"}, 400)
        conn = db.get_conn()
        row = conn.execute("SELECT id, case_code, complainant_name FROM complaints WHERE UPPER(case_code) = UPPER(?)", (case_code,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": "ไม่พบเลขเคส"}, 404)
        now_str = db.now_thai_str()

        saved_names = []
        if files:
            os.makedirs(UPLOADS_DIR, exist_ok=True)
            for fobj in files[:5]:
                orig_name = sanitize_filename(fobj.get("name") or "additional_evidence")
                checklist_item = (fobj.get("checklist_item") or "หลักฐานเพิ่มเติมจากหน้าติดตามเคส").strip()
                mime = (fobj.get("type") or "application/octet-stream").strip()
                data_b64 = fobj.get("data_base64") or ""
                if "," in data_b64:
                    data_b64 = data_b64.split(",", 1)[1]
                try:
                    raw_bytes = base64.b64decode(data_b64) if data_b64 else b""
                except Exception:
                    raw_bytes = b""
                if len(raw_bytes) > 8 * 1024 * 1024:
                    continue
                ext = os.path.splitext(orig_name)[1] or ".bin"
                stored_name = f"{row['case_code']}_add_{uuid.uuid4().hex[:8]}{ext}"
                with open(os.path.join(UPLOADS_DIR, stored_name), "wb") as fp:
                    fp.write(raw_bytes)
                conn.execute("""
                    INSERT INTO evidence_files (complaint_id, checklist_item, original_name, stored_name, mime_type, file_size, uploaded_at)
                    VALUES (?,?,?,?,?,?,?)
                """, (row["id"], checklist_item, orig_name, stored_name, mime, len(raw_bytes), now_str))
                saved_names.append(orig_name)

        timeline_msg = msg
        if saved_names:
            att_text = f"แนบไฟล์เพิ่มเติม ({len(saved_names)} ไฟล์): " + ", ".join(saved_names)
            timeline_msg = f"{msg} · {att_text}" if msg else att_text

        conn.execute("""
            INSERT INTO case_timeline (complaint_id, actor_type, actor_name, status_badge, message, created_at)
            VALUES (?, 'citizen', ?, ?, ?, ?)
        """, (row["id"], row["complainant_name"] or "ผู้ร้องเรียน", "แนบหลักฐานเพิ่มเติม" if saved_names and not msg else "ข้อมูลเพิ่มเติม", timeline_msg, now_str))
        conn.execute("UPDATE complaints SET updated_at = ? WHERE id = ?", (now_str, row["id"]))
        conn.commit()
        conn.close()
        self.send_json({"ok": True, "created_at": now_str, "files_saved": len(saved_names)})

    def handle_case_rate(self, case_code):
        body = self.read_json_body()
        rating = int(body.get("rating") or 0)
        feedback = (body.get("feedback") or "").strip()
        if rating < 1 or rating > 5:
            return self.send_json({"error": "กรุณาให้คะแนนความพึงพอใจ 1–5 ดาว"}, 400)
        conn = db.get_conn()
        row = conn.execute("SELECT id, complainant_name FROM complaints WHERE UPPER(case_code) = UPPER(?)", (case_code,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": "ไม่พบเลขเคส"}, 404)
        now_str = db.now_thai_str()
        conn.execute(
            "UPDATE complaints SET citizen_rating = ?, citizen_feedback = ?, updated_at = ? WHERE id = ?",
            (rating, feedback, now_str, row["id"])
        )
        conn.execute("""
            INSERT INTO case_timeline (complaint_id, actor_type, actor_name, status_badge, message, created_at)
            VALUES (?, 'citizen', ?, 'ประเมินความพึงพอใจ', ?, ?)
        """, (row["id"], row["complainant_name"] or "ผู้ร้องเรียน", f"ให้คะแนนความพึงพอใจ {rating}/5 ดาว" + (f" · \"{feedback}\"" if feedback else ""), now_str))
        conn.commit()
        conn.close()
        self.send_json({"ok": True, "rating": rating, "feedback": feedback})

    def handle_case_notify(self, case_code):
        body = self.read_json_body()
        enabled = 1 if body.get("enabled") else 0
        conn = db.get_conn()
        row = conn.execute("SELECT id FROM complaints WHERE UPPER(case_code) = UPPER(?)", (case_code,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": "ไม่พบเลขเคส"}, 404)
        conn.execute("UPDATE complaints SET notify_line = ? WHERE id = ?", (enabled, row["id"]))
        conn.commit()
        conn.close()
        self.send_json({"ok": True, "notify_line": enabled})

    def handle_public_cases(self, qs):
        """Public anonymized case feed for bangkok.traffy.in.th-style Tracking & Statistics view (no PII)."""
        status_filter = (qs.get("status") or ["all"])[0].strip()
        province_filter = (qs.get("province") or ["all"])[0].strip()
        q = (qs.get("q") or [""])[0].strip().lower()

        conn = db.get_conn()
        rows = conn.execute("""
            SELECT c.id, c.case_code, c.province_name, c.issue_type, c.issue_custom,
                   c.description, c.step, c.officer_advice, c.forwarded_agency,
                   c.citizen_rating, c.citizen_feedback, c.created_at, c.updated_at,
                   o.name as linked_operator_name, o.lat, o.lng
            FROM complaints c
            LEFT JOIN operators o ON c.operator_id = o.id
            ORDER BY c.id DESC
        """).fetchall()
        conn.close()

        counts = {"pending": 0, "in_progress": 0, "forwarded": 0, "done": 0, "satisfied": 0, "unsatisfied": 0, "total": len(rows)}
        rating_sum = 0
        rating_cnt = 0
        items = []

        for r in rows:
            if r["step"] >= 5:
                st = "done"
            elif r["step"] == 4 or r["forwarded_agency"]:
                st = "forwarded"
            elif r["step"] >= 2:
                st = "in_progress"
            else:
                st = "pending"
            counts[st] += 1

            if r["citizen_rating"]:
                rating_sum += r["citizen_rating"]
                rating_cnt += 1
                if r["citizen_rating"] >= 4:
                    counts["satisfied"] += 1
                else:
                    counts["unsatisfied"] += 1

            issue_info = db.ISSUE_CATALOG.get(r["issue_type"], {"label": r["issue_type"], "short_label": r["issue_type"]})
            issue_label = f"อื่นๆ: {r['issue_custom']}" if r["issue_type"] == "other" and r["issue_custom"] else issue_info["label"]
            item = {
                "case_code": r["case_code"],
                "province_name": r["province_name"],
                "issue_type": r["issue_type"],
                "issue_label": issue_label,
                "short_label": issue_info.get("short_label", issue_label),
                "description": (r["description"] or "")[:140],
                "step": r["step"],
                "status_bucket": st,
                "officer_advice": (r["officer_advice"] or "")[:120],
                "citizen_rating": r["citizen_rating"],
                "citizen_feedback": r["citizen_feedback"],
                "created_at": r["created_at"],
                "updated_at": r["updated_at"],
                "lat": r["lat"],
                "lng": r["lng"],
            }
            items.append(item)

        filtered = items
        if status_filter == "satisfied":
            filtered = [x for x in filtered if (x["citizen_rating"] or 0) >= 4]
        elif status_filter == "unsatisfied":
            filtered = [x for x in filtered if x["citizen_rating"] and x["citizen_rating"] < 4]
        elif status_filter != "all":
            filtered = [x for x in filtered if x["status_bucket"] == status_filter]
        if province_filter and province_filter != "all":
            filtered = [x for x in filtered if x["province_name"] == province_filter]
        if q:
            filtered = [x for x in filtered if q in x["case_code"].lower() or q in x["issue_label"].lower() or q in x["province_name"].lower() or q in x["description"].lower()]

        avg_rating = round(rating_sum / rating_cnt, 2) if rating_cnt else 4.6
        sat_pct = round((counts["satisfied"] / rating_cnt) * 100) if rating_cnt else 88

        self.send_json({
            "counts": counts,
            "avg_rating": avg_rating,
            "rating_count": rating_cnt,
            "satisfaction_pct": sat_pct,
            "cases": filtered,
        })

    def handle_traffy_sync(self):
        """Simulate a live bidirectional webhook/API sync between Pico Connect and Traffy Fondue API."""
        body = self.read_json_body()
        case_code = (body.get("case_code") or "PC-2569-000123").strip()
        conn = db.get_conn()
        row = conn.execute("SELECT id, case_code, province_name, issue_type, step FROM complaints WHERE UPPER(case_code) = UPPER(?)", (case_code,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": f"ไม่พบเลขเคส {case_code}"}, 404)

        now_str = db.now_thai_str()
        traffy_ticket_id = f"TF-{row['case_code'].replace('PC-', '')}"
        sync_msg = f"[Traffy Fondue API Sync] ซิงก์สถานะอัตโนมัติกับ Traffy Ticket #{traffy_ticket_id} (จ.{row['province_name']}) และส่งแจ้งเตือนสถานะกลับไปยัง LINE @traffyfondue ของผู้ร้องแล้ว"
        conn.execute("""
            INSERT INTO case_timeline (complaint_id, actor_type, actor_name, status_badge, message, created_at)
            VALUES (?, 'officer', 'Traffy Fondue Open API (Webhook)', 'ซิงก์ API สำเร็จ', ?, ?)
        """, (row["id"], sync_msg, now_str))
        conn.execute("UPDATE complaints SET notify_line = 1, updated_at = ? WHERE id = ?", (now_str, row["id"]))
        conn.commit()
        conn.close()

        self.send_json({
            "ok": True,
            "traffy_ticket_id": traffy_ticket_id,
            "synced_at": now_str,
            "webhook_payload": {
                "event": "ticket.status_synced",
                "source": "pico-connect.1359.go.th",
                "target": "https://publicapi.traffy.in.th/team/ticket",
                "pico_case_code": row["case_code"],
                "traffy_ticket_id": traffy_ticket_id,
                "province": row["province_name"],
                "step": row["step"],
                "line_notify_sent": True,
                "timestamp": now_str,
            }
        })

    def handle_forward_case(self, case_code):
        body = self.read_json_body()
        agency = (body.get("agency") or "").strip()
        consent = bool(body.get("pdpa_consent"))
        if not agency or not consent:
            return self.send_json({"error": "กรุณาเลือกหน่วยงานและกดยินยอมการส่งต่อข้อมูลตามหลัก PDPA"}, 400)

        conn = db.get_conn()
        row = conn.execute("SELECT id, step FROM complaints WHERE UPPER(case_code) = UPPER(?)", (case_code,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": "ไม่พบเลขเคส"}, 404)

        now_str = db.now_thai_str()
        new_step = max(row["step"], 4)
        conn.execute("""
            UPDATE complaints
            SET forwarded_agency = ?, forwarded_at = ?, pdpa_consent = 1, step = ?, updated_at = ?
            WHERE id = ?
        """, (agency, now_str, new_step, now_str, row["id"]))
        conn.commit()
        conn.close()
        self.send_json({"ok": True, "case_code": case_code, "forwarded_agency": agency, "step": new_step, "forwarded_at": now_str})

    def handle_officer_dashboard(self, qs):
        q = (qs.get("q") or [""])[0].strip()
        province_id = (qs.get("province_id") or [""])[0].strip()
        risk_filter = (qs.get("risk_level") or [""])[0].strip()
        issue_filter = (qs.get("issue_type") or [""])[0].strip()

        conn = db.get_conn()
        ops = conn.execute("SELECT * FROM operators ORDER BY id ASC").fetchall()
        all_complaints = conn.execute("SELECT * FROM complaints ORDER BY created_at DESC").fetchall()
        officer_handled_ids = {
            r[0] for r in conn.execute(
                "SELECT DISTINCT complaint_id FROM case_timeline WHERE actor_type = 'officer'"
            ).fetchall()
        }
        conn.close()

        by_op = {}
        for c in all_complaints:
            if c["operator_id"]:
                by_op.setdefault(c["operator_id"], []).append(c)

        enriched = []
        summary = {"red": 0, "yellow": 0, "green": 0, "total_tracked": len(ops), "total_complaints": len(all_complaints), "new_alert_companies": 0, "review_due_soon_count": 0}

        for op in ops:
            op_complaints = by_op.get(op["id"], [])
            risk = db.compute_operator_risk(op, op_complaints)
            summary[risk["risk_level"]] += 1

            # NEW only for truly new complaints that no officer has handled/verified yet
            new_case_count = sum(
                1 for c in op_complaints
                if (not c["verified_by_officer"]) and (c["step"] <= 1) and (c["id"] not in officer_handled_ids)
            )
            has_new_case = new_case_count > 0
            if has_new_case:
                summary["new_alert_companies"] += 1

            review_info = db.compute_annual_review(op["open_date"])
            if review_info["review_due_soon"] and op["license_status"] == "active":
                summary["review_due_soon_count"] += 1

            issue_types = list({c["issue_type"] for c in op_complaints})
            item = {
                "id": op["id"],
                "code": op["code"],
                "name": op["name"],
                "license_type": op["license_type"],
                "license_no": op["license_no"],
                "province_id": op["province_id"],
                "province_name": op["province_name"],
                "district": op["district"],
                "open_date": op["open_date"],
                "license_status": op["license_status"],
                "no_show_count": op["no_show_count"],
                "issue_types": issue_types,
                "new_case_count": new_case_count,
                "has_new_case": has_new_case,
                **review_info,
                **risk
            }
            enriched.append(item)

        # Sort: Red first, then Yellow, then Green; NEW cases prioritized within same tier
        rank = {"red": 0, "yellow": 1, "green": 2}
        enriched.sort(key=lambda x: (rank.get(x["risk_level"], 9), 0 if x["has_new_case"] else 1, -x["total_score"], -x["case_count_90d"]))

        red_headline = [x for x in enriched if x["risk_level"] == "red"][:6]

        # Apply UI filters
        filtered = enriched
        if q:
            ql = q.lower()
            filtered = [x for x in filtered if ql in x["name"].lower() or ql in x["province_name"].lower() or ql in x["license_no"].lower()]
        if province_id and province_id != "all":
            filtered = [x for x in filtered if x["province_id"] == province_id]
        if risk_filter and risk_filter != "all":
            filtered = [x for x in filtered if x["risk_level"] == risk_filter]
        if issue_filter and issue_filter != "all":
            filtered = [x for x in filtered if issue_filter in x["issue_types"]]

        # Also include unassigned / impersonation complaints
        unassigned = [
            {
                "id": c["id"],
                "case_code": c["case_code"],
                "operator_name_input": c["operator_name_input"],
                "province_name": c["province_name"],
                "issue_type": c["issue_type"],
                "issue_label": db.ISSUE_CATALOG.get(c["issue_type"], {}).get("label", c["issue_type"]),
                "evidence_grade": c["evidence_grade"],
                "step": c["step"],
                "created_at": c["created_at"],
            }
            for c in all_complaints if not c["operator_id"]
        ]

        self.send_json({
            "summary": summary,
            "red_headline": red_headline,
            "operators": filtered,
            "unassigned_complaints": unassigned,
        })

    def handle_officer_company_detail(self, operator_id):
        conn = db.get_conn()
        op = conn.execute("SELECT * FROM operators WHERE id = ?", (operator_id,)).fetchone()
        if not op:
            conn.close()
            return self.send_json({"error": "ไม่พบข้อมูลผู้ประกอบการ"}, 404)

        complaints = conn.execute(
            "SELECT * FROM complaints WHERE operator_id = ? ORDER BY created_at DESC",
            (operator_id,)
        ).fetchall()

        comp_list = []
        for c in complaints:
            files = [dict(f) for f in conn.execute(
                "SELECT * FROM evidence_files WHERE complaint_id = ?", (c["id"],)
            ).fetchall()]
            cdict = dict(c)
            cdict["issue_label"] = db.ISSUE_CATALOG.get(c["issue_type"], {}).get("label", c["issue_type"])
            cdict["files"] = [{**f, "url": f"/uploads/{f['stored_name']}"} for f in files]
            logs = [dict(t) for t in conn.execute(
                "SELECT id, actor_type, actor_name, status_badge, message, created_at FROM case_timeline WHERE complaint_id = ? ORDER BY id DESC",
                (c["id"],)
            ).fetchall()]
            cdict["timeline"] = logs
            cdict["reply_logs"] = [t for t in logs if t["actor_type"] == "officer"]
            cdict["is_new"] = bool((not c["verified_by_officer"]) and (c["step"] <= 1) and (len(cdict["reply_logs"]) == 0))
            comp_list.append(cdict)

        actions = [dict(a) for a in conn.execute(
            "SELECT * FROM officer_actions WHERE operator_id = ? ORDER BY id DESC",
            (operator_id,)
        ).fetchall()]
        conn.close()

        risk = db.compute_operator_risk(op, complaints)
        self.send_json({
            "operator": dict(op),
            "risk": risk,
            "complaints": comp_list,
            "actions": actions,
        })

    def handle_officer_update_complaint(self, complaint_id):
        body = self.read_json_body()
        conn = db.get_conn()
        row = conn.execute("SELECT * FROM complaints WHERE id = ?", (complaint_id,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": "ไม่พบคำร้อง"}, 404)

        sess = self._get_officer_session({}) or {}
        officer_name = (body.get("reply_officer_name") or sess.get("name") or "เจ้าหน้าที่ สศค.").strip()
        reply_message = (body.get("reply_message") or "").strip()

        grade = (body.get("evidence_grade") or row["evidence_grade"]).upper()
        if grade not in ("A", "B", "C"):
            grade = row["evidence_grade"]
        step = int(body.get("step") or row["step"])
        step = max(1, min(5, step))
        advice = body.get("officer_advice") if body.get("officer_advice") is not None else row["officer_advice"]
        verified = 1 if body.get("verified_by_officer", row["verified_by_officer"]) else 0

        now_str = db.now_thai_str()
        step_lbl = next((s["label"] for s in db.CASE_STEPS if s["step"] == step), f"ขั้นที่ {step}")
        conn.execute("""
            UPDATE complaints
            SET evidence_grade = ?, step = ?, officer_advice = ?, verified_by_officer = ?, updated_at = ?
            WHERE id = ?
        """, (grade, step, advice, verified, now_str, complaint_id))
        if reply_message:
            conn.execute("""
                INSERT INTO case_timeline (complaint_id, actor_type, actor_name, status_badge, message, created_at)
                VALUES (?, 'officer', ?, ?, ?, ?)
            """, (complaint_id, officer_name, f"ตอบกลับเคส · {step_lbl}", reply_message, now_str))
        else:
            conn.execute("""
                INSERT INTO case_timeline (complaint_id, actor_type, actor_name, status_badge, message, created_at)
                VALUES (?, 'officer', ?, ?, ?, ?)
            """, (complaint_id, officer_name, step_lbl, f"อัปเดตสถานะเป็น '{step_lbl}' (เกรดหลักฐาน {grade})" + (f" · {advice}" if advice else ""), now_str))
        conn.commit()
        conn.close()
        self.send_json({"ok": True, "id": complaint_id, "evidence_grade": grade, "step": step, "updated_at": now_str})

    def handle_officer_reply_complaint(self, complaint_id, sess):
        body = self.read_json_body()
        reply_message = (body.get("reply_message") or "").strip()
        if not reply_message:
            return self.send_json({"error": "กรุณากรอกรายละเอียดการตอบกลับเคสร้องเรียน"}, 400)
        officer_name = (body.get("reply_officer_name") or sess.get("name") or "เจ้าหน้าที่ สศค.").strip()

        conn = db.get_conn()
        row = conn.execute("SELECT id, step FROM complaints WHERE id = ?", (complaint_id,)).fetchone()
        if not row:
            conn.close()
            return self.send_json({"error": "ไม่พบคำร้อง"}, 404)
        now_str = db.now_thai_str()
        conn.execute("""
            INSERT INTO case_timeline (complaint_id, actor_type, actor_name, status_badge, message, created_at)
            VALUES (?, 'officer', ?, 'ตอบกลับผู้ร้องเรียนแล้ว', ?, ?)
        """, (complaint_id, officer_name, reply_message, now_str))
        conn.execute("UPDATE complaints SET updated_at = ?, verified_by_officer = 1 WHERE id = ?", (now_str, complaint_id))
        conn.commit()
        conn.close()
        self.send_json({"ok": True, "id": complaint_id, "officer_name": officer_name, "created_at": now_str})

    def handle_officer_company_action(self, operator_id):
        body = self.read_json_body()
        action_type = (body.get("action_type") or "").strip()
        note = (body.get("note") or "").strip()
        officer_name = (body.get("officer_name") or "เจ้าหน้าที่ สศค.").strip()

        conn = db.get_conn()
        op = conn.execute("SELECT * FROM operators WHERE id = ?", (operator_id,)).fetchone()
        if not op:
            conn.close()
            return self.send_json({"error": "ไม่พบผู้ประกอบการ"}, 404)

        now_str = db.now_thai_str()
        if action_type == "record_no_show":
            new_no_show = (op["no_show_count"] or 0) + 1
            new_fpo_resp = min(20, (op["fpo_response_score"] or 0) + 10)
            conn.execute(
                "UPDATE operators SET no_show_count = ?, fpo_response_score = ? WHERE id = ?",
                (new_no_show, new_fpo_resp, operator_id)
            )
            if not note:
                note = f"บันทึกไม่มาชี้แจง/ไม่ส่งเอกสาร ครั้งที่ {new_no_show}"
        elif action_type == "request_docs":
            if not note:
                note = "ส่งหนังสือขอเอกสารชี้แจงจากบริษัท (กำหนดเส้นตายภายใน 7 วันทำการ)"
        elif action_type == "forward_legal":
            if not note:
                note = "จัดส่งสำนวนและแฟ้มหลักฐานรวมไปยังตำรวจ / อัยการเพื่อดำเนินการทางกฎหมาย"
        elif action_type == "record_measure":
            if not note:
                note = "บันทึกมาตรการกำกับดูแล / สั่งแก้ไขการประกอบธุรกิจ"
        elif action_type == "license_review_alert":
            review_info = db.compute_annual_review(op["open_date"])
            if not note:
                note = f"แจ้งเตือนมาตรการทบทวนใบอนุญาตประจำปี (ครบกำหนดทบทวนวันที่ {review_info['annual_review_due_date']} · เหลืออีก {review_info['days_until_review']} วัน) — ส่งหนังสือแจ้งผู้ประกอบการเตรียมเอกสารตรวจสอบคุณสมบัติแล้ว"
        else:
            conn.close()
            return self.send_json({"error": "ไม่รองรับประเภทการดำเนินการนี้"}, 400)

        conn.execute("""
            INSERT INTO officer_actions (operator_id, action_type, note, officer_name, created_at)
            VALUES (?,?,?,?,?)
        """, (operator_id, action_type, note, officer_name, now_str))
        conn.commit()
        conn.close()
        self.send_json({"ok": True, "action_type": action_type, "note": note, "created_at": now_str})

    def handle_officer_company_bundle(self, operator_id):
        """Render a clean print-ready official FPO Evidence Bundle (Save as PDF via browser print)."""
        conn = db.get_conn()
        op = conn.execute("SELECT * FROM operators WHERE id = ?", (operator_id,)).fetchone()
        if not op:
            conn.close()
            return self.send_error(404, "Company not found")
        complaints = conn.execute(
            "SELECT * FROM complaints WHERE operator_id = ? ORDER BY created_at DESC",
            (operator_id,)
        ).fetchall()
        files_map = {}
        for c in complaints:
            files_map[c["id"]] = conn.execute(
                "SELECT * FROM evidence_files WHERE complaint_id = ?", (c["id"],)
            ).fetchall()
        actions = conn.execute(
            "SELECT * FROM officer_actions WHERE operator_id = ? ORDER BY id DESC", (operator_id,)
        ).fetchall()
        conn.close()

        risk = db.compute_operator_risk(op, complaints)
        comp_rows_html = ""
        for c in complaints:
            flist = ", ".join(f["original_name"] for f in files_map.get(c["id"], [])) or "ไม่มีไฟล์แนบ"
            label = db.ISSUE_CATALOG.get(c["issue_type"], {}).get("label", c["issue_type"])
            comp_rows_html += f"""
            <tr>
              <td><b>{c['case_code']}</b><br><small>{c['created_at']}</small></td>
              <td>{label}</td>
              <td><b>เกรด {c['evidence_grade']}</b></td>
              <td>{c['description'] or '-'}</td>
              <td>{flist}</td>
            </tr>"""

        act_html = "".join(
            f"<li><b>[{a['created_at']}]</b> {a['note']} <i>({a['officer_name']})</i></li>"
            for a in actions
        ) or "<li>ยังไม่มีบันทึกการดำเนินการ</li>"

        html = f"""<!DOCTYPE html>
<html lang="th">
<head>
<meta charset="utf-8">
<title>แฟ้มหลักฐานรวม - {op['name']} | Pico Connect สศค.</title>
<style>
  body {{ font-family: 'Sarabun', 'Prompt', -apple-system, sans-serif; color: #0f172a; max-width: 900px; margin: 24px auto; padding: 0 20px; line-height: 1.5; }}
  .header {{ border-bottom: 3px solid #02449B; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; }}
  .badge {{ display: inline-block; padding: 4px 12px; border-radius: 999px; color: #fff; font-weight: bold; font-size: 14px; background: {'#B42318' if risk['risk_level']=='red' else ('#D97706' if risk['risk_level']=='yellow' else '#16A34A')}; }}
  table {{ width: 100%; border-collapse: collapse; margin: 14px 0 22px; font-size: 14px; }}
  th, td {{ border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }}
  th {{ background: #02449B; color: #fff; }}
  .grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 14px; background: #EDF4FF; padding: 14px; border-radius: 8px; border: 1px solid #C8D6EA; margin-bottom: 18px; }}
  .print-btn {{ background: #02449B; color: #fff; border: none; padding: 10px 18px; border-radius: 6px; cursor: pointer; font-size: 14px; }}
  @media print {{ .no-print {{ display: none; }} }}
</style>
</head>
<body>
  <div class="no-print" style="text-align:right; margin-bottom:12px;">
    <button class="print-btn" onclick="window.print()">🖨️ พิมพ์ / บันทึกเป็น PDF</button>
  </div>
  <div class="header">
    <div>
      <div style="font-size:13px; color:#475569;">กองนโยบายพัฒนาระบบการเงินภาคประชาชน · สำนักงานเศรษฐกิจการคลัง (สศค.)</div>
      <h1 style="margin:4px 0 0; color:#0E4D5C; font-size:22px;">แฟ้มหลักฐานรวมเพื่อประกอบการพิจารณา (เอกสารใช้ภายใน สศค.)</h1>
    </div>
    <div style="text-align:right;">
      <span class="badge">สถานะ: {risk['risk_label']} ({risk['total_score']}/100)</span>
      <div style="font-size:12px; color:#64748b; margin-top:4px;">พิมพ์เมื่อ: {db.now_thai_str()}</div>
    </div>
  </div>

  <div class="grid">
    <div>
      <b>นิติบุคคล:</b> {op['name']}<br>
      <b>เลขที่ใบอนุญาต:</b> {op['license_no']} ({op['license_type']})<br>
      <b>จังหวัด:</b> {op['province_name']} ({op['district']})<br>
      <b>ที่อยู่:</b> {op['address']}
    </div>
    <div>
      <b>คะแนนความเสี่ยงรวม:</b> {risk['total_score']} / 100<br>
      <b>เคสทั้งหมดในรอบ 90 วัน:</b> {risk['case_count_90d']} เคส<br>
      <b>ไม่มาชี้แจง/ไม่ส่งเอกสาร:</b> {op['no_show_count']} ครั้ง<br>
      <b>Hard Trigger:</b> {', '.join(risk['hard_triggers']) if risk['hard_triggers'] else 'ไม่มี'}
    </div>
  </div>

  <h2 style="color:#0E4D5C; font-size:17px;">1. รายการคำร้องเรียนจากประชาชน ({len(complaints)} เคส)</h2>
  <table>
    <thead>
      <tr><th>เลขเคส / วันที่</th><th>ประเด็น</th><th>เกรดหลักฐาน</th><th>รายละเอียด</th><th>ไฟล์หลักฐาน</th></tr>
    </thead>
    <tbody>
      {comp_rows_html or '<tr><td colspan="5" style="text-align:center;">ยังไม่มีคำร้องเรียน</td></tr>'}
    </tbody>
  </table>

  <h2 style="color:#0E4D5C; font-size:17px;">2. บันทึกการดำเนินการของเจ้าหน้าที่ สศค.</h2>
  <ul>{act_html}</ul>

  <div style="margin-top:28px; font-size:12px; color:#64748b; border-top:1px solid #cbd5e1; padding-top:10px;">
    หมายเหตุ: เอกสารฉบับนี้สร้างจากระบบ Pico Connect Prototype (picoconnect.1359.go.th) สำหรับใช้ภายใน สศค. หรือส่งต่อพนักงานสอบสวน/อัยการตามคำร้องขอและหลักการ PDPA
  </div>
</body>
</html>"""
        self.send_html(html)

    def handle_officer_company_excel(self, operator_id):
        """Export company complaints dossier as a native Microsoft Excel (.xlsx) workbook."""
        conn = db.get_conn()
        op = conn.execute("SELECT * FROM operators WHERE id = ?", (operator_id,)).fetchone()
        if not op:
            conn.close()
            return self.send_error(404, "Company not found")

        complaints = conn.execute(
            "SELECT * FROM complaints WHERE operator_id = ? ORDER BY created_at DESC",
            (operator_id,)
        ).fetchall()

        step_labels = {s["step"]: s["label"] for s in db.CASE_STEPS}
        rows = []
        for idx, c in enumerate(complaints, start=1):
            fcount = conn.execute(
                "SELECT COUNT(*) FROM evidence_files WHERE complaint_id = ?", (c["id"],)
            ).fetchone()[0]
            issue_lbl = db.ISSUE_CATALOG.get(c["issue_type"], {}).get("label", c["issue_type"])
            step_str = f"ขั้นที่ {c['step']}: {step_labels.get(c['step'], '-')}"
            rows.append([
                str(idx),
                c["case_code"],
                c["created_at"],
                op["name"],
                f"{op['license_no']} ({op['license_type']})",
                op["province_name"],
                c["complainant_name"] or "-",
                c["complainant_national_id"] or "-",
                c["complainant_phone"] or "-",
                c["complainant_address"] or "-",
                c["complainant_work_address"] or "-",
                issue_lbl,
                c["description"] or "-",
                f"เกรด {c['evidence_grade']}",
                step_str,
                str(fcount),
                c["officer_advice"] or "-",
            ])
        conn.close()

        headers = [
            "ลำดับ",
            "เลขเคส",
            "วันที่รับเรื่อง",
            "ชื่อผู้ประกอบการ",
            "เลขที่ใบอนุญาต",
            "จังหวัดผู้ประกอบการ",
            "ชื่อ-นามสกุลผู้ร้องเรียน",
            "เลขบัตรประจำตัวประชาชน",
            "เบอร์โทรศัพท์",
            "ที่อยู่ผู้ร้องเรียน",
            "ที่อยู่ที่ทำงาน",
            "ประเด็นที่ร้องเรียน",
            "รายละเอียดเหตุการณ์",
            "เกรดหลักฐาน",
            "สถานะเรื่องร้องเรียน",
            "จำนวนไฟล์หลักฐาน",
            "ข้อเสนอแนะเจ้าหน้าที่ สศค.",
        ]
        col_widths = [8, 18, 20, 28, 22, 18, 24, 22, 16, 40, 34, 24, 42, 13, 24, 16, 42]
        title = f"รายงานข้อมูลเรื่องร้องเรียนรายบริษัท: {op['name']} ({op['license_no']} · จ.{op['province_name']}) · ส่งออกเมื่อ {db.now_thai_str()}"
        xlsx_bytes = _build_xlsx_bytes(title, headers, rows, col_widths)

        safe_code = re.sub(r"[^A-Za-z0-9_\-]", "_", op["code"] or f"company_{operator_id}")
        filename = f"PicoConnect_{safe_code}_Complaints.xlsx"
        self.send_response(200)
        self.send_header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
        self.send_header("Content-Disposition", f'attachment; filename="{filename}"')
        self.send_header("Content-Length", str(len(xlsx_bytes)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(xlsx_bytes)


def _col_letter(idx_1based):
    res = ""
    n = idx_1based
    while n > 0:
        n, rem = divmod(n - 1, 26)
        res = chr(65 + rem) + res
    return res


def _build_xlsx_bytes(title, headers, rows, col_widths):
    """Build a minimal, 100% standards-compliant OpenXML .xlsx file using Python stdlib only."""
    cols_xml = "".join(
        f'<col min="{i}" max="{i}" width="{w}" customWidth="1"/>'
        for i, w in enumerate(col_widths, start=1)
    )

    def make_row(row_num, values, style_idx=0):
        cells = []
        for c_idx, val in enumerate(values, start=1):
            ref = f"{_col_letter(c_idx)}{row_num}"
            txt = xml_escape(str(val if val is not None else ""))
            cells.append(f'<c r="{ref}" t="inlineStr" s="{style_idx}"><is><t>{txt}</t></is></c>')
        return f'<row r="{row_num}">{"".join(cells)}</row>'

    sheet_rows = [
        make_row(1, [title], style_idx=2),
        make_row(2, headers, style_idx=1),
    ]
    if rows:
        for r_i, r_vals in enumerate(rows, start=3):
            sheet_rows.append(make_row(r_i, r_vals, style_idx=3))
    else:
        sheet_rows.append(make_row(3, ["ยังไม่มีคำร้องเรียนสำหรับผู้ประกอบการรายนี้"], style_idx=3))

    last_col = _col_letter(len(headers))
    sheet_xml = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>{cols_xml}</cols>
  <sheetData>{''.join(sheet_rows)}</sheetData>
  <mergeCells count="1"><mergeCell ref="A1:{last_col}1"/></mergeCells>
</worksheet>"""

    styles_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><sz val="11"/><name val="Sarabun"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Prompt"/></font>
    <font><b/><sz val="12"/><color rgb="FF02449B"/><name val="Prompt"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF02449B"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE8EEF7"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD5DFEE"/></left>
      <right style="thin"><color rgb="FFD5DFEE"/></right>
      <top style="thin"><color rgb="FFD5DFEE"/></top>
      <bottom style="thin"><color rgb="FFD5DFEE"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
  </cellXfs>
</styleSheet>"""

    content_types = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>"""

    rels_root = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>"""

    workbook_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
          xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="คำร้องเรียนรายบริษัท" sheetId="1" r:id="rId1"/></sheets>
</workbook>"""

    workbook_rels = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>"""

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", content_types)
        zf.writestr("_rels/.rels", rels_root)
        zf.writestr("xl/workbook.xml", workbook_xml)
        zf.writestr("xl/_rels/workbook.xml.rels", workbook_rels)
        zf.writestr("xl/styles.xml", styles_xml)
        zf.writestr("xl/worksheets/sheet1.xml", sheet_xml)
    return buf.getvalue()


def run():
    db.init_db()
    server = ThreadingHTTPServer(("127.0.0.1", PORT), PicoConnectHandler)
    print(f"Pico Connect Prototype running at http://127.0.0.1:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Pico Connect server.")
        server.server_close()


if __name__ == "__main__":
    run()
