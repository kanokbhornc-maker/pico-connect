import os
import re
import json
import sqlite3
import datetime
import random

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
IS_VERCEL = bool(os.environ.get("VERCEL"))
DB_PATH = "/tmp/pico_connect_triage.db" if IS_VERCEL else os.path.join(BASE_DIR, "pico_connect.db")
UPLOADS_DIR = "/tmp/pico_uploads_triage" if IS_VERCEL else os.path.join(BASE_DIR, "uploads")

# All 77 Thai provinces (IDs matched with static/thailand_map.js)
PROVINCES_77 = [
    {"id": "chiang-rai", "name": "เชียงราย", "region": "ภาคเหนือ"},
    {"id": "mae-hong-son", "name": "แม่ฮ่องสอน", "region": "ภาคเหนือ"},
    {"id": "chiang-mai", "name": "เชียงใหม่", "region": "ภาคเหนือ"},
    {"id": "phayao", "name": "พะเยา", "region": "ภาคเหนือ"},
    {"id": "nan", "name": "น่าน", "region": "ภาคเหนือ"},
    {"id": "lamphun", "name": "ลำพูน", "region": "ภาคเหนือ"},
    {"id": "lampang", "name": "ลำปาง", "region": "ภาคเหนือ"},
    {"id": "phrae", "name": "แพร่", "region": "ภาคเหนือ"},
    {"id": "uttaradit", "name": "อุตรดิตถ์", "region": "ภาคเหนือ"},
    {"id": "tak", "name": "ตาก", "region": "ภาคเหนือ"},
    {"id": "sukhothai", "name": "สุโขทัย", "region": "ภาคเหนือ"},
    {"id": "phitsanulok", "name": "พิษณุโลก", "region": "ภาคเหนือ"},
    {"id": "kamphaeng-phet", "name": "กำแพงเพชร", "region": "ภาคเหนือ"},
    {"id": "phichit", "name": "พิจิตร", "region": "ภาคเหนือ"},
    {"id": "phetchabun", "name": "เพชรบูรณ์", "region": "ภาคเหนือ"},
    {"id": "nakhon-sawan", "name": "นครสวรรค์", "region": "ภาคเหนือ"},
    {"id": "uthai-thani", "name": "อุทัยธานี", "region": "ภาคเหนือ"},
    {"id": "loei", "name": "เลย", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "nong-khai", "name": "หนองคาย", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "bueng-kan", "name": "บึงกาฬ", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "nong-bua-lamphu", "name": "หนองบัวลำภู", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "udon-thani", "name": "อุดรธานี", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "sakon-nakhon", "name": "สกลนคร", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "nakhon-phanom", "name": "นครพนม", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "chaiyaphum", "name": "ชัยภูมิ", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "khon-kaen", "name": "ขอนแก่น", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "kalasin", "name": "กาฬสินธุ์", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "mukdahan", "name": "มุกดาหาร", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "maha-sarakham", "name": "มหาสารคาม", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "roi-et", "name": "ร้อยเอ็ด", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "yasothon", "name": "ยโสธร", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "amnat-charoen", "name": "อำนาจเจริญ", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "nakhon-ratchasima", "name": "นครราชสีมา", "region": "ภาคตะวันออกเฉียงเหนือ", "pilot": True},
    {"id": "buriram", "name": "บุรีรัมย์", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "surin", "name": "สุรินทร์", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "sisaket", "name": "ศรีสะเกษ", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "ubon-ratchathani", "name": "อุบลราชธานี", "region": "ภาคตะวันออกเฉียงเหนือ"},
    {"id": "chai-nat", "name": "ชัยนาท", "region": "ภาคกลาง"},
    {"id": "lopburi", "name": "ลพบุรี", "region": "ภาคกลาง"},
    {"id": "sing-buri", "name": "สิงห์บุรี", "region": "ภาคกลาง"},
    {"id": "ang-thong", "name": "อ่างทอง", "region": "ภาคกลาง"},
    {"id": "saraburi", "name": "สระบุรี", "region": "ภาคกลาง"},
    {"id": "ayutthaya", "name": "พระนครศรีอยุธยา", "region": "ภาคกลาง"},
    {"id": "suphan-buri", "name": "สุพรรณบุรี", "region": "ภาคกลาง"},
    {"id": "kanchanaburi", "name": "กาญจนบุรี", "region": "ภาคตะวันตก"},
    {"id": "nakhon-pathom", "name": "นครปฐม", "region": "ภาคกลาง"},
    {"id": "nonthaburi", "name": "นนทบุรี", "region": "ภาคกลาง"},
    {"id": "pathum-thani", "name": "ปทุมธานี", "region": "ภาคกลาง"},
    {"id": "bangkok", "name": "กรุงเทพมหานคร", "region": "ภาคกลาง", "pilot": True},
    {"id": "samut-prakan", "name": "สมุทรปราการ", "region": "ภาคกลาง"},
    {"id": "samut-sakhon", "name": "สมุทรสาคร", "region": "ภาคกลาง"},
    {"id": "samut-songkhram", "name": "สมุทรสงคราม", "region": "ภาคกลาง"},
    {"id": "ratchaburi", "name": "ราชบุรี", "region": "ภาคตะวันตก"},
    {"id": "phetchaburi", "name": "เพชรบุรี", "region": "ภาคตะวันตก"},
    {"id": "prachuap-khiri-khan", "name": "ประจวบคีรีขันธ์", "region": "ภาคตะวันตก"},
    {"id": "nakhon-nayok", "name": "นครนายก", "region": "ภาคตะวันออก"},
    {"id": "prachinburi", "name": "ปราจีนบุรี", "region": "ภาคตะวันออก"},
    {"id": "sa-kaeo", "name": "สระแก้ว", "region": "ภาคตะวันออก"},
    {"id": "chachoengsao", "name": "ฉะเชิงเทรา", "region": "ภาคตะวันออก"},
    {"id": "chonburi", "name": "ชลบุรี", "region": "ภาคตะวันออก"},
    {"id": "rayong", "name": "ระยอง", "region": "ภาคตะวันออก"},
    {"id": "chanthaburi", "name": "จันทบุรี", "region": "ภาคตะวันออก"},
    {"id": "trat", "name": "ตราด", "region": "ภาคตะวันออก"},
    {"id": "chumphon", "name": "ชุมพร", "region": "ภาคใต้"},
    {"id": "ranong", "name": "ระนอง", "region": "ภาคใต้"},
    {"id": "surat-thani", "name": "สุราษฎร์ธานี", "region": "ภาคใต้"},
    {"id": "phang-nga", "name": "พังงา", "region": "ภาคใต้"},
    {"id": "phuket", "name": "ภูเก็ต", "region": "ภาคใต้"},
    {"id": "krabi", "name": "กระบี่", "region": "ภาคใต้"},
    {"id": "nakhon-si-thammarat", "name": "นครศรีธรรมราช", "region": "ภาคใต้", "pilot": True},
    {"id": "trang", "name": "ตรัง", "region": "ภาคใต้"},
    {"id": "phatthalung", "name": "พัทลุง", "region": "ภาคใต้", "pilot": True},
    {"id": "satun", "name": "สตูล", "region": "ภาคใต้"},
    {"id": "songkhla", "name": "สงขลา", "region": "ภาคใต้", "pilot": True},
    {"id": "pattani", "name": "ปัตตานี", "region": "ภาคใต้"},
    {"id": "yala", "name": "ยะลา", "region": "ภาคใต้"},
    {"id": "narathiwat", "name": "นราธิวาส", "region": "ภาคใต้"},
]

PROVINCE_BY_ID = {p["id"]: p for p in PROVINCES_77}

SEVERITY_RANK = {"GREEN": 0, "YELLOW": 1, "RED": 2, "BLACK": 3}

LEVEL_META = {
    "BLACK": {
        "code": "BLACK",
        "label": "นอกระบบ / พิโกเถื่อน",
        "short_label": "นอกระบบ",
        "badge_dot": "⚫",
        "sla_text": "ส่งต่อตำรวจ/บช.สอท./ก.ดีอี ทันที (24 ชม.)",
    },
    "RED": {
        "code": "RED",
        "label": "ความเสี่ยงสูง (แดง)",
        "short_label": "แดง",
        "badge_dot": "🔴",
        "sla_text": "แจ้งเตือนด่วน สศค. ใน 24 ชม. + จัดทำ Case Pack",
    },
    "YELLOW": {
        "code": "YELLOW",
        "label": "ความเสี่ยงปานกลาง (เหลือง)",
        "short_label": "เหลือง",
        "badge_dot": "🟡",
        "sla_text": "ตรวจรับวันทำการถัดไป / เรียกชี้แจงในกรอบ 15 วัน",
    },
    "GREEN": {
        "code": "GREEN",
        "label": "ความเสี่ยงต่ำ (เขียว)",
        "short_label": "เขียว",
        "badge_dot": "🟢",
        "sla_text": "แจ้งปรับปรุงบริการภายใน 7 วันทำการ / ไกล่เกลี่ย",
    },
}

# Legal Triage & Multi-Agency Routing Matrix (U01, R01-R10, Y01-Y06, G01-G02)
BEHAVIOR_CODES = {
    "U01": {
        "code": "U01",
        "level": "BLACK",
        "title": "ปล่อยกู้โดยไม่มีใบอนุญาตพิโกไฟแนนซ์ (แอปเถื่อน / เจ้าหนี้นอกระบบแอบอ้าง)",
        "law_layer1": "ปว. 58 ข้อ 5, 16–17",
        "law_layer2": "ป.พ.พ. (เพดาน 15%/ปี) / พ.ร.บ. ห้ามเรียกดอกเบี้ยเกินอัตราฯ ม. 4 / พ.ร.บ. คอมพิวเตอร์ฯ ม. 14(1)",
        "evidence_rule": "SOFT",
        "evidence_checklist": [
            "ชื่อแอป / เพจ / ลิงก์เว็บไซต์หรือช่องทางติดต่อ",
            "สลิปโอนเงินเข้า-ออก (ถ้ามี)",
            "ภาพแชท LINE / Facebook",
            "เลขบัญชีธนาคารผู้รับโอน",
            "พิกัดพื้นที่เกิดเหตุ",
        ],
        "agencies": ["ตำรวจ/บช.สอท.", "ก.ดีอี", "ศูนย์ดำรงธรรม", "สศค."],
        "agency_note": "หากผู้เสียหาย > 50 ราย เสนอส่งต่อกรมสอบสวนคดีพิเศษ (DSI)",
        "citizen_visible": False,
    },
    "R01": {
        "code": "R01",
        "level": "RED",
        "title": "ปล่อยกู้นอกเขตจังหวัดที่ได้รับอนุญาต",
        "law_layer1": "ประกาศ กค. ข้อ 8–9 / ประกาศ สศค. ข้อ 3/1",
        "law_layer2": "ป.พ.พ. (ลดเพดานดอกเบี้ยกลับไม่เกิน 15%/ปี ตามความเห็นอัยการ L008) / พ.ร.บ. ห้ามเรียกดอกเบี้ยเกินอัตราฯ ม. 4",
        "evidence_rule": "MIN_1_FILE",
        "evidence_checklist": [
            "ที่อยู่ตามทะเบียนบ้านหรือที่ทำงานของผู้กู้",
            "ชื่อบริษัทที่ระบุในสัญญาหรือแชท",
            "สำเนาสัญญาเงินกู้หรือภาพหน้าจอแชท LINE",
        ],
        "agencies": ["สศค.", "ตำรวจ/บช.สอท.", "อัยการ"],
        "citizen_visible": True,
    },
    "R02": {
        "code": "R02",
        "level": "RED",
        "title": "คิดดอกเบี้ย ค่าปรับ หรือค่าธรรมเนียมรวมเกินเพดาน (36% / 28%) หรือหักดอกเบี้ยล่วงหน้า",
        "law_layer1": "ประกาศ กค. ข้อ 11",
        "law_layer2": "ป.พ.พ. / พ.ร.บ. ห้ามเรียกดอกเบี้ยเกินอัตราฯ (กรณีผิดเงื่อนไขประกาศ)",
        "evidence_rule": "MIN_1_FILE",
        "evidence_checklist": [
            "สัญญาเงินกู้",
            "สลิปโอนรับเงินจริงเทียบกับยอดที่เรียกเก็บ",
            "ตารางการผ่อนชำระหรือใบแจ้งยอด",
        ],
        "agencies": ["สศค.", "สคบ."],
        "citizen_visible": True,
    },
    "R03": {
        "code": "R03",
        "level": "RED",
        "title": "ขายพ่วง/ดอกเบี้ยแฝง (บังคับซื้อ e-News, e-Coupon, ค่าขยายเวลา หรือบังคับ Opt-in)",
        "law_layer1": "ประกาศ กค. ข้อ 11 / ประกาศ สศค. ข้อ 11",
        "law_layer2": "พ.ร.บ. คุ้มครองผู้บริโภค ม. 4 / พ.ร.บ. ข้อสัญญาไม่เป็นธรรม ม. 4(9) / PDPA ม. 19",
        "evidence_rule": "MIN_1_FILE",
        "evidence_checklist": [
            "ภาพหน้าจอบังคับติ๊ก Opt-in หรือซื้อบริการเสริม",
            "ใบเสร็จ / ยอดหักค่าขายพ่วง",
            "บทสนทนาใน LINE ที่แจ้งเงื่อนไขบังคับ",
        ],
        "agencies": ["สศค.", "สคบ.", "สคส."],
        "citizen_visible": True,
    },
    "R04": {
        "code": "R04",
        "level": "RED",
        "title": "โอนเงินเข้าบัญชีอัตโนมัติโดยไม่ได้ตกลง (Pre-approved) หรือให้โอนคืนเข้าบัญชีบุคคลธรรมดา",
        "law_layer1": "ประกาศ สศค. ข้อ 7/1, 8/1",
        "law_layer2": "พ.ร.บ. ข้อสัญญาไม่เป็นธรรม ม. 4(9) / พ.ร.บ. คอมพิวเตอร์ฯ ม. 14(1)",
        "evidence_rule": "MIN_1_FILE",
        "evidence_checklist": [
            "สลิปโอนเงินแสดงชื่อบัญชีบุคคลธรรมดา",
            "ภาพแชทหรือประวัติยืนยันว่าไม่ได้กดยืนยันกู้",
        ],
        "agencies": ["สศค.", "ตำรวจ/บช.สอท."],
        "citizen_visible": True,
    },
    "R05": {
        "code": "R05",
        "level": "RED",
        "title": "แอปขอสิทธิ์เข้าถึงข้อมูลเครื่องเกินจำเป็น (สมุดโทรศัพท์, รูป, ปฏิทิน, GPS) หรือไม่แจ้ง Privacy Notice",
        "law_layer1": "แบบประเมิน PDPA สศค.–สคส. (ข้อ 6.5)",
        "law_layer2": "PDPA (พ.ร.บ. 2562) ม. 19, 22, 23, 27, 37 (โทษปรับ ม. 83–85 สูงสุด 1–5 ลบ.)",
        "evidence_rule": "MIN_1_FILE",
        "evidence_checklist": [
            "ภาพหน้าจอแอปขอ Permission (สมุดโทรศัพท์/รูป/GPS)",
            "ภาพหน้า Privacy Notice (หรือยืนยันว่าไม่มี)",
            "ชื่อแอปและเวอร์ชันที่ติดตั้ง",
        ],
        "agencies": ["สคส.", "สศค."],
        "citizen_visible": True,
    },
    "R06": {
        "code": "R06",
        "level": "RED",
        "title": "โทรทวงหนี้/ส่งข้อความประจานบุคคลอื่นที่ไม่ใช่ลูกหนี้ (ญาติ, เพื่อนร่วมงาน, คนในสมุดโทรศัพท์)",
        "law_layer1": "ประกาศ สศค. ข้อ 9, 9/1",
        "law_layer2": "พ.ร.บ. ทวงถามหนี้ ม. 8(2) / PDPA ม. 27 (นับ 1 คน 1 คดี)",
        "evidence_rule": "SOFT",
        "evidence_checklist": [
            "บันทึกการโทรหรือข้อความที่ส่งถึงบุคคลที่ 3 (ถ้ามี)",
            "หมายเลขโทรศัพท์ผู้ทวงหนี้",
            "ภาพแชท LINE หรือ SMS ที่ประจาน",
        ],
        "agencies": ["คณะกรรมการทวงหนี้จังหวัด", "สคส.", "ตำรวจ/บช.สอท.", "สศค."],
        "citizen_visible": True,
    },
    "R07": {
        "code": "R07",
        "level": "RED",
        "title": "ทวงหนี้ข่มขู่ ดูหมิ่น ใช้ความรุนแรง หรือโทรทวงถี่เกินกฎหมายกำหนด (เช่น 50–60 สาย/วัน / AI ข่มขู่)",
        "law_layer1": "ประกาศ สศค. ข้อ 9, 9/1 (รวมทุกสัญญา & ร่วมรับผิด Outsource)",
        "law_layer2": "พ.ร.บ. ทวงถามหนี้ ม. 11(2)–(3)",
        "evidence_rule": "SOFT",
        "evidence_checklist": [
            "บันทึกการโทรเข้า (Call Log)",
            "ไฟล์คลิปเสียงสนทนา (ถ้ามี)",
            "ภาพหน้าจอข้อความข่มขู่ใน LINE / SMS",
        ],
        "agencies": ["คณะกรรมการทวงหนี้จังหวัด", "ตำรวจ/บช.สอท.", "สศค."],
        "citizen_visible": True,
    },
    "R08": {
        "code": "R08",
        "level": "RED",
        "title": "หลอกลวงผ่านแอป/สื่อออนไลน์ บิดเบือนเงื่อนไขเงินกู้ หรือโฆษณาอันเป็นเท็จ",
        "law_layer1": "ประกาศ สศค. ข้อ 11",
        "law_layer2": "พ.ร.บ. คอมพิวเตอร์ฯ ม. 14(1) / พ.ร.บ. คุ้มครองผู้บริโภค ม. 22",
        "evidence_rule": "MIN_1_FILE",
        "evidence_checklist": [
            "ภาพหน้าจอโฆษณา / เพจ / แอป",
            "หลักฐานยอดเรียกเก็บจริงเทียบกับคำโฆษณา",
        ],
        "agencies": ["ก.ดีอี", "ตำรวจ/บช.สอท.", "สคบ.", "สศค."],
        "citizen_visible": True,
    },
    "R09": {
        "code": "R09",
        "level": "RED",
        "title": "ข้อสัญญาเอาเปรียบลูกหนี้เกินสมควร (บังคับสละสิทธิ, เบี้ยปรับ/เงื่อนไขไม่เป็นธรรม)",
        "law_layer1": "ประกาศ กค. ข้อ 19",
        "law_layer2": "พ.ร.บ. ข้อสัญญาไม่เป็นธรรม ม. 4(9) / พ.ร.บ. คุ้มครองผู้บริโภค ม. 4",
        "evidence_rule": "MIN_1_FILE",
        "evidence_checklist": [
            "สำเนาสัญญาเงินกู้ (ระบุข้อที่มีปัญหา)",
            "ภาพแชทชี้แจงเงื่อนไขจากผู้ให้กู้",
        ],
        "agencies": ["สคบ.", "ก.ยุติธรรม/ศาล", "สศค."],
        "citizen_visible": True,
    },
    "R10": {
        "code": "R10",
        "level": "RED",
        "title": "ต้องสงสัยเป็นนอมินี/ทุนต่างชาติแฝง หรือเครือข่ายหลายบริษัทใช้ทีมทวงหนี้เดียวกัน",
        "law_layer1": "ประกาศ กค. ข้อ 19 / ประกาศ สศค. ข้อ 2/2",
        "law_layer2": "พ.ร.บ. การประกอบธุรกิจของคนต่างด้าว พ.ศ. 2542 (ตรวจ DBD 3 ชั้น)",
        "evidence_rule": "SOFT",
        "evidence_checklist": [
            "ชื่อบริษัท / เลขทะเบียนนิติบุคคล (ถ้าทราบ)",
            "ชื่อ-เลขบัญชีธนาคารรับโอน",
            "เบอร์โทรทีมทวงหนี้ที่ซ้ำซ้อนหลายบริษัท",
        ],
        "agencies": ["DBD", "สศค.", "ตำรวจ/บช.สอท."],
        "citizen_visible": True,
    },
    "Y01": {
        "code": "Y01",
        "level": "YELLOW",
        "title": "ไม่ส่งมอบคู่ฉบับสัญญาเงินกู้ให้ลูกหนี้ หรือรายการบังคับในสัญญาไม่ครบถ้วน",
        "law_layer1": "ประกาศคณะกรรมการว่าด้วยสัญญา (สคบ.) ข้อ 6",
        "law_layer2": "อาจยกระดับเป็นสีแดงหากพบเจตนาปกปิดเพื่อคิดดอกเบี้ยเกินเพดานหรือเข้า ESC",
        "evidence_rule": "MIN_1_FILE",
        "evidence_checklist": [
            "แชท/หลักฐานที่ลูกหนี้ขอรับคู่ฉบับสัญญา",
            "สลิปโอนเงินกู้หรือหลักฐานการชำระหนี้",
        ],
        "agencies": ["สคบ.", "สศค."],
        "citizen_visible": True,
    },
    "Y02": {
        "code": "Y02",
        "level": "YELLOW",
        "title": "แสดงอัตราดอกเบี้ยและค่าธรรมเนียมไม่ชัดเจน (แต่ยังไม่เกินเพดาน)",
        "law_layer1": "ประกาศ กค. ข้อ 12 / ประกาศ สศค. ข้อ 6",
        "law_layer2": "ตรวจติดตามให้แก้ไขการเปิดเผยข้อมูล",
        "evidence_rule": "MIN_1_FILE",
        "evidence_checklist": [
            "ภาพหน้าจอหรือเอกสารข้อเสนอสินเชื่อ",
            "ตารางค่างวดที่ได้รับ",
        ],
        "agencies": ["สศค."],
        "citizen_visible": True,
    },
    "Y03": {
        "code": "Y03",
        "level": "YELLOW",
        "title": "ไม่ส่งใบแจ้งหนี้ หรือไม่ออกใบเสร็จรับเงิน/หลักฐานการชำระหนี้",
        "law_layer1": "ประกาศ สศค. ข้อ 8",
        "law_layer2": "อาจยกระดับเป็นสีแดงหากพบการคิดยอดเกินหรือเข้า ESC",
        "evidence_rule": "MIN_1_FILE",
        "evidence_checklist": [
            "สลิปการโอนชำระหนี้",
            "ภาพแชทที่ลูกหนี้ทวงถามใบเสร็จหรือใบแจ้งหนี้",
        ],
        "agencies": ["สศค."],
        "citizen_visible": True,
    },
    "Y04": {
        "code": "Y04",
        "level": "YELLOW",
        "title": "ร้องเรียนต่อบริษัทแล้วไม่ได้รับแจ้งผลการพิจารณาภายใน 15 วัน",
        "law_layer1": "ประกาศ สศค. ข้อ 10",
        "law_layer2": "ติดตามการจัดการข้อร้องเรียนของผู้ประกอบการ",
        "evidence_rule": "MIN_1_FILE",
        "evidence_checklist": [
            "หลักฐานวันที่ยื่นเรื่องร้องเรียนกับบริษัท (แชท/อีเมล/ใบรับเรื่อง)",
        ],
        "agencies": ["สศค."],
        "citizen_visible": True,
    },
    "Y05": {
        "code": "Y05",
        "level": "YELLOW",
        "title": "โฆษณาไม่ชัดเจนหรือชวนเชื่อเกินจริง (ยังไม่เข้าข่ายฉ้อโกงออนไลน์)",
        "law_layer1": "ประกาศ สศค. ข้อ 11",
        "law_layer2": "ตรวจสอบร่วมกับ สคบ. กรณีข้อความโฆษณาคลาดเคลื่อน",
        "evidence_rule": "MIN_1_FILE",
        "evidence_checklist": [
            "ภาพหน้าจอโฆษณา / แผ่นพับ / ลิงก์เพจ",
        ],
        "agencies": ["สศค.", "สคบ."],
        "citizen_visible": True,
    },
    "Y06": {
        "code": "Y06",
        "level": "YELLOW",
        "title": "(ฝั่งเจ้าหน้าที่ตรวจพบ) ไม่ส่งสัญญาชี้แจง / ไม่แจ้งเปลี่ยนกรรมการ ย้าย สนง. หรือช่องทางดิจิทัล",
        "law_layer1": "ประกาศ กค. ข้อ 19 / ประกาศ สศค. ข้อ 2/2, 3/1",
        "law_layer2": "พ.ร.บ. วิธีปฏิบัติราชการทางปกครองฯ (เชื่อม ESC-03)",
        "evidence_rule": "OFFICER_ONLY",
        "evidence_checklist": [
            "หนังสือเรียกชี้แจงจาก สศค.",
            "บันทึกการไม่ให้ความร่วมมือ / หลักฐานการส่งหนังสือ",
        ],
        "agencies": ["สศค."],
        "citizen_visible": False,
    },
    "G01": {
        "code": "G01",
        "level": "GREEN",
        "title": "ข้อร้องเรียนด้านบริการทั่วไป (ตอบช้า, พูดจาไม่สุภาพ, ขอตรวจสอบยอดค่างวดคลาดเคลื่อน)",
        "law_layer1": "แนวทางการให้บริการลูกค้าอย่างเป็นธรรม",
        "law_layer2": "แจ้งผู้ประกอบการปรับปรุงการให้บริการภายใน 7 วันทำการ",
        "evidence_rule": "SOFT",
        "evidence_checklist": [
            "ภาพหน้าจอแชทหรือสรุปเหตุการณ์ (ถ้ามี)",
        ],
        "agencies": ["สศค."],
        "citizen_visible": True,
    },
    "G02": {
        "code": "G02",
        "level": "GREEN",
        "title": "ลูกหนี้ประสบปัญหาสภาพคล่อง ต้องการเจรจาไกล่เกลี่ย / ปรับโครงสร้างหนี้",
        "law_layer1": "แนวทางช่วยเหลือลูกหนี้แบบไม่ตัดสิน (Non-judgmental)",
        "law_layer2": "ส่งต่อเครือข่ายช่วยเหลือ / ปรับโครงสร้างหนี้",
        "evidence_rule": "SOFT",
        "evidence_checklist": [
            "ยอดหนี้คงเหลือหรือรายละเอียดค่างวดปัจจุบัน (ถ้ามี)",
        ],
        "agencies": ["หมอหนี้ชุมชน", "ศูนย์ไกล่เกลี่ยหนี้"],
        "citizen_visible": True,
    },
}

AGENCIES = {
    "สศค.": {
        "name": "สำนักงานเศรษฐกิจการคลัง (สศค.)",
        "role": "กำกับดูแลใบอนุญาต ตรวจสัญญา เรียกชี้แจง และสั่งแก้ไข/ระงับ/เพิกถอน",
        "channel": "สายด่วน 1359 · www.1359.go.th",
        "url": "https://www.1359.go.th",
    },
    "สคบ.": {
        "name": "สำนักงานคณะกรรมการคุ้มครองผู้บริโภค (สคบ.)",
        "role": "ควบคุมสัญญาเงินกู้ (ประกาศปี 2565), การขายพ่วง และโฆษณาเกินจริง",
        "channel": "สายด่วน 1166 · complaint.ocpb.go.th",
        "url": "https://complaint.ocpb.go.th",
    },
    "สคส.": {
        "name": "สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส. / PDPC)",
        "role": "ความผิด PDPA (Permission แอปเกินจำเป็น, เปิดเผยข้อมูลบุคคลที่ 3)",
        "channel": "www.pdpc.or.th · โทร 02-114-8504",
        "url": "https://www.pdpc.or.th",
    },
    "คณะกรรมการทวงหนี้จังหวัด": {
        "name": "คณะกรรมการกำกับการทวงถามหนี้ประจำจังหวัด",
        "role": "บังคับใช้ พ.ร.บ. การทวงถามหนี้ พ.ศ. 2558 (ม. 8(2), ม. 11(2)-(3))",
        "channel": "ที่ทำการปกครองจังหวัด / สายด่วน 1567",
        "url": "https://www.damrongdhama.moi.go.th",
    },
    "ตำรวจ/บช.สอท.": {
        "name": "ตำรวจท้องที่ / กองบัญชาการตำรวจสืบสวนสอบสวนอาชญากรรมทางเทคโนโลยี (บช.สอท.)",
        "role": "คดีอาญาเงินกู้นอกระบบ, ดอกเบี้ยเกินอัตรา, ข่มขู่, และฉ้อโกงออนไลน์",
        "channel": "สายด่วน 1441 · www.thaipoliceonline.go.th",
        "url": "https://www.thaipoliceonline.go.th",
    },
    "ก.ดีอี": {
        "name": "กระทรวงดิจิทัลเพื่อเศรษฐกิจและสังคม (ก.ดีอี)",
        "role": "ปิดกั้นแอป/เพจ/URL ผิดกฎหมาย และ พ.ร.บ. คอมพิวเตอร์ฯ ม. 14(1)",
        "channel": "สายด่วน 1212 · www.mdes.go.th",
        "url": "https://www.mdes.go.th",
    },
    "DBD": {
        "name": "กรมพัฒนาธุรกิจการค้า (DBD)",
        "role": "ตรวจสอบโครงสร้างผู้ถือหุ้น 3 ชั้น กรณีนอมินีหรือทุนต่างชาติแฝง",
        "channel": "สายด่วน 1570 · www.dbd.go.th",
        "url": "https://www.dbd.go.th",
    },
    "อัยการ": {
        "name": "สำนักงานอัยการสูงสุด (สคช.)",
        "role": "ให้คำปรึกษาคดีและเพดานดอกเบี้ย 15%/ปี (ระบุหัวข้อ Pico Finance)",
        "channel": "สายด่วน 1157 · อีเมล lawaid@ago.go.th",
        "url": "mailto:lawaid@ago.go.th?subject=Pico%20Finance",
    },
    "ก.ยุติธรรม/ศาล": {
        "name": "กระทรวงยุติธรรม / ศาลยุติธรรม",
        "role": "พิจารณากรณีข้อสัญญาไม่เป็นธรรม พ.ร.บ. 2540 ม. 4(9) และกองทุนยุติธรรม",
        "channel": "สายด่วน 1111 กด 77 · www.moj.go.th",
        "url": "https://www.moj.go.th",
    },
    "ศูนย์ดำรงธรรม": {
        "name": "ศูนย์ดำรงธรรมจังหวัด",
        "role": "รับเรื่องร้องเรียนและประสานงานระดับพื้นที่ทั่วประเทศ",
        "channel": "สายด่วน 1567 · www.damrongdhama.moi.go.th",
        "url": "https://www.damrongdhama.moi.go.th",
    },
    "หมอหนี้ชุมชน": {
        "name": "หมอหนี้ชุมชน (ธ.ไทยเครดิต × พช.)",
        "role": "ให้คำปรึกษาทางการเงินและวางแผนแก้หนี้สำหรับลูกหนี้รายย่อย",
        "channel": "สายด่วน 02-697-5454",
        "url": "https://www.1359.go.th",
    },
    "ศูนย์ไกล่เกลี่ยหนี้": {
        "name": "ศูนย์ไกล่เกลี่ยข้อพิพาทหนี้ภาคประชาชน",
        "role": "ไกล่เกลี่ยและปรับโครงสร้างหนี้แบบไม่ตัดสิน",
        "channel": "สายด่วน 1111 กด 77",
        "url": "https://www.moj.go.th",
    },
}

ESCALATION_LABELS = {
    "ESC-01": "ยกระดับ: พบร้องซ้ำพฤติการณ์เดิม",
    "ESC-02": "ยกระดับ: ทำผิดซ้ำหลังเคยได้รับแจ้งเตือน",
    "ESC-03": "ยกระดับ: ไม่ชี้แจงครบ 2 ครั้งตามขั้นตอนทางปกครอง",
    "ESC-04": "นอกระบบ / ความเสี่ยงสูงโดยกฎหมาย",
    "ESC-05": "ยกระดับ: พบข้อร้องเรียนหลายฐานความผิด (ความเสี่ยงเชิงระบบ)",
}

# 5 Seeded Licensed Pico Finance / Pico Plus Operators (Mock DB)
SEED_OPERATORS = [
    {
        "code": "PICO-80-001",
        "name": "บจก. นครศรี พิโก ไฟแนนซ์",
        "license_type": "pico",
        "license_no": "พกพ.80/2564",
        "province_id": "nakhon-si-thammarat",
        "province_name": "นครศรีธรรมราช",
        "district": "เมืองนครศรีธรรมราช",
        "open_date": "2021-04-12",
        "license_status": "active",
    },
    {
        "code": "PICO-30-002",
        "name": "บจก. โคราช แคปปิตอล พลัส",
        "license_type": "pico_plus",
        "license_no": "พกพ.30/2565",
        "province_id": "nakhon-ratchasima",
        "province_name": "นครราชสีมา",
        "district": "เมืองนครราชสีมา",
        "open_date": "2022-02-18",
        "license_status": "active",
    },
    {
        "code": "PICO-10-003",
        "name": "บจก. กรุงเทพ สินเชื่อรายย่อย",
        "license_type": "pico_plus",
        "license_no": "พกพ.10/2563",
        "province_id": "bangkok",
        "province_name": "กรุงเทพมหานคร",
        "district": "จตุจักร",
        "open_date": "2020-08-05",
        "license_status": "active",
    },
    {
        "code": "PICO-50-004",
        "name": "บจก. เชียงใหม่ ลานนา พิโก",
        "license_type": "pico",
        "license_no": "พกพ.50/2564",
        "province_id": "chiang-mai",
        "province_name": "เชียงใหม่",
        "district": "เมืองเชียงใหม่",
        "open_date": "2021-06-20",
        "license_status": "active",
    },
    {
        "code": "PICO-90-005",
        "name": "บจก. สงขลา เงินทุนชุมชน",
        "license_type": "pico",
        "license_no": "พกพ.90/2565",
        "province_id": "songkhla",
        "province_name": "สงขลา",
        "district": "หาดใหญ่",
        "open_date": "2022-11-10",
        "license_status": "active",
    },
    {
        "code": "PICO-93-006",
        "name": "บจก. พัทลุง สินเชื่อชุมชน",
        "license_type": "pico",
        "license_no": "พกพ.93/2565",
        "province_id": "phatthalung",
        "province_name": "พัทลุง",
        "district": "เมืองพัทลุง",
        "open_date": "2022-01-18",
        "license_status": "active",
    },
]

THAI_TZ = datetime.timezone(datetime.timedelta(hours=7))


def now_dt():
    return datetime.datetime.now(THAI_TZ)


def iso_str(dt=None):
    return (dt or now_dt()).strftime("%Y-%m-%d %H:%M:%S")


def thai_display_str(dt=None):
    d = dt or now_dt()
    return f"{d.day:02d}/{d.month:02d}/{d.year + 543} {d.hour:02d}:{d.minute:02d} น."


def parse_dt(s):
    if not s:
        return now_dt()
    try:
        dt = datetime.datetime.strptime(s[:19], "%Y-%m-%d %H:%M:%S")
        return dt.replace(tzinfo=THAI_TZ)
    except Exception:
        return now_dt()


def next_business_day(dt):
    d = dt + datetime.timedelta(days=1)
    while d.weekday() >= 5:  # Sat=5, Sun=6
        d += datetime.timedelta(days=1)
    return d.replace(hour=17, minute=0, second=0, microsecond=0)


def add_business_days(dt, days):
    cur = dt
    added = 0
    while added < days:
        cur += datetime.timedelta(days=1)
        if cur.weekday() < 5:
            added += 1
    return cur


def compute_sla_info(created_at_str, level):
    created = parse_dt(created_at_str)
    intake_due = next_business_day(created)
    red_due = created + datetime.timedelta(hours=24)
    facil_due = created + datetime.timedelta(days=15)
    now = now_dt()

    red_rem_sec = int((red_due - now).total_seconds())
    intake_rem_sec = int((intake_due - now).total_seconds())
    facil_rem_days = max(0, (facil_due - now).days)
    days_elapsed = max(0, (now - created).days)

    return {
        "intake_due_at": iso_str(intake_due),
        "intake_due_display": thai_display_str(intake_due),
        "intake_remaining_sec": intake_rem_sec,
        "red_24h_due_at": iso_str(red_due),
        "red_24h_due_display": thai_display_str(red_due),
        "red_24h_remaining_sec": red_rem_sec,
        "facil_15d_due_at": iso_str(facil_due),
        "facil_15d_due_display": thai_display_str(facil_due),
        "facil_15d_remaining_days": facil_rem_days,
        "days_elapsed": days_elapsed,
        "notify_citizen_day_12_13": (level in ("YELLOW", "RED") and 12 <= days_elapsed <= 14),
        "primary_sla_label": (
            "ด่วน 24 ชม." if level in ("BLACK", "RED")
            else ("ตรวจรับวันทำการถัดไป / 15 วัน" if level == "YELLOW" else "แจ้งปรับปรุง 7 วันทำการ")
        ),
    }


def get_evidence_requirement(codes):
    """U01 (unlicensed loan shark) is always SOFT so victims are never blocked; otherwise if ANY active code requires MIN_1_FILE -> MIN_1_FILE."""
    if "U01" in (codes or []):
        return "SOFT"
    for c in codes:
        info = BEHAVIOR_CODES.get(c)
        if info and info["evidence_rule"] == "MIN_1_FILE":
            return "MIN_1_FILE"
    return "SOFT"


def get_evidence_checklist(codes):
    seen = set()
    items = []
    for c in codes:
        info = BEHAVIOR_CODES.get(c)
        if not info:
            continue
        for g in info["evidence_checklist"]:
            if g not in seen:
                seen.add(g)
                items.append({"code": c, "item": g, "rule": info["evidence_rule"]})
    return items


def get_recommended_agencies(codes):
    seen = set()
    result = []
    for c in codes:
        info = BEHAVIOR_CODES.get(c)
        if not info:
            continue
        for ag in info["agencies"]:
            if ag not in seen:
                seen.add(ag)
                result.append(ag)
    if not result:
        result = ["สศค."]
    return result


# ==================== HYBRID AI SAFETY NET ENGINE ====================
KEYWORD_RULES = [
    ("U01", ["แอปเถื่อน", "พิโกเถื่อน", "ไม่มีใบอนุญาต", "นอกระบบ", "ปล่อยกู้เถื่อน", "แอบอ้าง", "ไม่มีทะเบียน"]),
    ("R01", ["นอกเขต", "ต่างจังหวัด", "คนละจังหวัด", "ข้ามจังหวัด", "จดทะเบียนที่อื่น", "จดที่"]),
    ("R02", ["หักดอกล่วงหน้า", "หักล่วงหน้า", "ดอกล่วงหน้า", "หักหัวคิว", "เกินเพดาน", "เกิน 36", "เกิน36", "ดอกเบี้ยแพงเกิน", "โกงดอก", "ปกปิดสัญญาเพื่อโกง", "ได้รับเงินไม่ครบ", "โอนไม่ครบ"]),
    ("R03", ["ขายพ่วง", "e-news", "e-coupon", "คูปอง", "ค่าขยายเวลา", "บังคับซื้อ", "บังคับสมัคร", "opt-in", "ค่าธรรมเนียมแฝง", "ประกันบังคับ", "หักค่าข่าว", "ค่าบริการเสริม"]),
    ("R04", ["โอนเข้าบัญชีเอง", "โอนให้อัตโนมัติ", "ไม่ได้กดกู้", "pre-approved", "บัญชีบุคคลธรรมดา", "บัญชีส่วนตัว", "โอนคืนเข้าบัญชีบุคคล", "บัญชีม้า", "ชื่อนาย", "ชื่อนางสาว"]),
    ("R05", ["สมุดโทรศัพท์", "รายชื่อผู้ติดต่อ", "เข้าถึงรูป", "แกลเลอรี่", "ดึงรูป", "gps", "location", "ตำแหน่งที่ตั้ง", "ปฏิทิน", "ขอสิทธิ์", "permission", "privacy notice", "ดูดข้อมูล"]),
    ("R06", ["ญาติ", "เพื่อนร่วมงาน", "ที่ทำงาน", "หัวหน้า", "เจ้าอาวาส", "ประจาน", "บุคคลอื่น", "บุคคลที่สาม", "คนในสมุดโทรศัพท์", "โทรหาแม่", "โทรหาพ่อ", "โทรหาแฟน", "โทรหาเพื่อน", "โพสต์ประจาน"]),
    ("R07", ["ข่มขู่", "ขู่", "ดูหมิ่น", "หยาบคาย", "ความรุนแรง", "ทำร้าย", "บุกบ้าน", "ตามมาบ้าน", "พังบ้าน", "50 สาย", "60 สาย", "โทรถี่", "โทรทั้งวัน", "ทวงตอนกลางคืน", "22.00", "ตี 1", "ตี 2", "ai ข่มขู่", "ฆ่า", "เผาบ้าน"]),
    ("R08", ["หลอกลวง", "ฉ้อโกง", "โฆษณาเท็จ", "บิดเบือน", "ไม่ตรงปก", "ลิงก์ปลอม", "แอปปลอม", "เพจปลอม"]),
    ("R09", ["สละสิทธิ", "สัญญาไม่เป็นธรรม", "เอาเปรียบ", "เบี้ยปรับโหด", "ห้ามฟ้อง", "ฟ้องไม่ได้"]),
    ("R10", ["นอมินี", "ทุนต่างชาติ", "คนจีน", "เครือข่าย", "หลายบริษัท", "ทีมทวงเดียวกัน", "เบอร์เดียวกัน"]),
    ("Y01", ["ไม่ได้สัญญา", "ไม่ให้สัญญา", "ไม่ส่งสัญญา", "คู่ฉบับ", "ขอสัญญาแล้วไม่ให้", "รายการในสัญญาไม่ครบ"]),
    ("Y02", ["แจ้งดอกเบี้ยไม่ชัด", "ดอกเบี้ยไม่ชัดเจน", "ค่าธรรมเนียมไม่ชัด"]),
    ("Y03", ["ไม่ได้ใบเสร็จ", "ไม่ออกใบเสร็จ", "ไม่ส่งใบแจ้งหนี้", "ไม่มีใบเสร็จ", "ไม่มีหลักฐานจ่ายเงิน"]),
    ("Y04", ["ร้องเรียนแล้วไม่ตอบ", "เกิน 15 วัน", "ไม่แจ้งผล"]),
    ("Y05", ["โฆษณาชวนเชื่อ", "โฆษณาไม่ชัด"]),
    ("G02", ["ไกล่เกลี่ย", "ปรับโครงสร้าง", "สภาพคล่อง", "จ่ายไม่ไหว", "ขอผ่อนผัน", "หมอหนี้"]),
]


def _detect_high_interest_pct(text):
    """Detect explicit annual/period interest rates > 36% in Thai free text."""
    if not text:
        return False
    # Check patterns like "ดอก 50%", "50%/ปี", "ร้อยละ 45"
    for m in re.finditer(r"(?:ดอก(?:เบี้ย)?|ร้อยละ|คิด)\s*[^\d]{0,12}(\d{1,3}(?:\.\d+)?)\s*(%|เปอร์เซ็นต์|ต่อปี|ต่อเดือน)?", text):
        try:
            val = float(m.group(1))
            unit = m.group(2) or ""
            if "เดือน" in unit and val > 3:
                return True
            if val > 36:
                return True
        except Exception:
            pass
    for m in re.finditer(r"(\d{2,3})\s*%", text):
        try:
            if float(m.group(1)) > 36:
                return True
        except Exception:
            pass
    return False


def analyze_triage(is_licensed, is_in_province, user_selected_codes, narrative, license_type="pico", loan_amount=0, has_evidence=False):
    """
    Hybrid AI Safety Net Simulation returning the EXACT JSON schema requested.
    Applies 5-factor risk assessment & Highest Severity Wins (BLACK > RED > YELLOW > GREEN).
    """
    raw_user = [c.strip().upper() for c in (user_selected_codes or []) if c and c.strip().upper() in BEHAVIOR_CODES]
    # Preserve uniqueness and order
    user_codes = []
    for c in raw_user:
        if c not in user_codes:
            user_codes.append(c)

    text = (narrative or "").strip()
    text_low = text.lower()
    ai_detected = []

    if not is_licensed:
        if "U01" not in user_codes and "U01" not in ai_detected:
            ai_detected.append("U01")

    if is_licensed and not is_in_province:
        if "R01" not in user_codes and "R01" not in ai_detected:
            ai_detected.append("R01")

    # Scan narrative with Thai keyword rules + numeric interest rate detection
    for code, keywords in KEYWORD_RULES:
        if code == "U01" and is_licensed:
            # Only flag U01 if explicitly unlicensed or narrative clearly says แอบอ้าง/ไม่มีใบอนุญาต
            if not any(k in text_low for k in ["ไม่มีใบอนุญาต", "แอปเถื่อน", "พิโกเถื่อน", "แอบอ้าง"]):
                continue
        if any(k in text_low for k in keywords):
            if code not in user_codes and code not in ai_detected:
                ai_detected.append(code)

    if _detect_high_interest_pct(text):
        if "R02" not in user_codes and "R02" not in ai_detected:
            ai_detected.append("R02")

    # Special nuance: Y01/G01 selected + willful concealment/fraud narrative -> add R02
    if any(k in text_low for k in ["จงใจปกปิด", "ปกปิดสัญญา", "โกงดอก", "ปิดบังดอกเบี้ย", "ซ่อนค่าธรรมเนียม"]):
        if "R02" not in user_codes and "R02" not in ai_detected:
            ai_detected.append("R02")

    # If user picked nothing and no AI detected, default safely to G01
    all_codes = list(user_codes)
    for c in ai_detected:
        if c not in all_codes:
            all_codes.append(c)
    if not all_codes:
        all_codes = ["G01"]

    # Determine user baseline level vs final suggested level (Highest Severity Wins)
    def max_level(codes):
        if not codes:
            return "GREEN"
        best = "GREEN"
        for c in codes:
            lvl = BEHAVIOR_CODES.get(c, {}).get("level", "GREEN")
            if SEVERITY_RANK[lvl] > SEVERITY_RANK[best]:
                best = lvl
        return best

    user_level = max_level(user_codes if user_codes else ["G01"])
    final_level = max_level(all_codes)
    if not is_licensed:
        final_level = "BLACK"

    upgrade_alert = (SEVERITY_RANK[final_level] > SEVERITY_RANK[user_level]) or any(
        BEHAVIOR_CODES.get(c, {}).get("level") in ("RED", "BLACK") for c in ai_detected
    )

    # Applicable Interest Cap rule
    if (not is_licensed) or ("U01" in all_codes) or (is_licensed and not is_in_province) or ("R01" in all_codes):
        cap = "15%_CCC"
    elif license_type == "pico_plus" and float(loan_amount or 0) > 50000:
        cap = "28%_PICO_PLUS"
    elif is_licensed:
        cap = "36%_PICO"
    else:
        cap = "N/A"

    # 5-Factor Risk Assessment
    has_safety = any(c in all_codes for c in ["R06", "R07"]) or any(k in text_low for k in ["ข่มขู่", "ประจาน", "ทำร้าย", "ความรุนแรง", "ญาติ"])
    has_systemic = any(c in all_codes for c in ["R05", "R08", "R10", "U01"]) or any(k in text_low for k in ["เครือข่าย", "หลายคน", "หลายราย", "ทั้งอำเภอ", "ทั้งบริษัท", "ระบบแอป"])
    has_willful = (not is_licensed) or any(c in all_codes for c in ["U01", "R01", "R02", "R03", "R04", "R06", "R07", "R08", "R09", "R10"]) or any(k in text_low for k in ["จงใจ", "โกง", "ล่วงหน้า", "หลอกลวง", "แอบอ้าง", "ข่มขู่", "ประจาน"])

    if final_level in ("BLACK", "RED"):
        impact = "HIGH"
    elif final_level == "YELLOW":
        impact = "MODERATE"
    else:
        impact = "LOW"

    safety_threat = "HIGH" if has_safety else "NONE"
    scope = "MULTIPLE_SYSTEMIC" if has_systemic else "INDIVIDUAL"
    if has_willful:
        conduct = "WILLFUL_FRAUD_OR_UNLICENSED"
    elif final_level == "YELLOW":
        conduct = "PROCEDURAL_ERROR"
    else:
        conduct = "SERVICE"

    ev_req = get_evidence_requirement(all_codes)
    if ev_req == "MIN_1_FILE":
        evidence_sufficiency = "SUFFICIENT" if has_evidence else "NEEDS_MORE_INFO"
    else:
        evidence_sufficiency = "SUFFICIENT" if has_evidence else "NEEDS_MORE_INFO"

    agencies = get_recommended_agencies(all_codes)

    # Generate concise Thai factual summary & legal reasoning
    code_titles = [f"{c}" for c in all_codes]
    short_narr = (text[:130] + "...") if len(text) > 130 else text
    if not is_licensed:
        summary = f"ผู้ร้องแจ้งเหตุผู้ปล่อยกู้นอกระบบ/ไม่มีใบอนุญาต (U01) เพดานดอกเบี้ยอ้างอิง 15%/ปี ตาม ป.พ.พ." + (f" โดยระบุว่า “{short_narr}”" if short_narr else "")
    elif not is_in_province:
        summary = f"พบการปล่อยกู้นอกเขตจังหวัดที่ได้รับอนุญาต (R01) ลดเพดานดอกเบี้ยกลับเป็น 15%/ปี ตามความเห็นอัยการ L008 ร่วมกับรหัส {', '.join(code_titles)}" + (f" · รายละเอียด: “{short_narr}”" if short_narr else "")
    else:
        summary = f"ผู้ร้องแจ้งพฤติการณ์รหัส {', '.join(code_titles)} ภายใต้กำกับ สศค." + (f" โดยระบุข้อเท็จจริง: “{short_narr}”" if short_narr else "")

    if upgrade_alert and ai_detected:
        reason = (
            f"ระบบ AI Safety Net ตรวจพบรหัสเพิ่มเติม {', '.join(ai_detected)} จากข้อความเล่าเหตุการณ์/เงื่อนไขพื้นที่ "
            f"และประเมินตาม 5 ปัจจัยความเสี่ยง (ผลกระทบ={impact}, ภัยคุกคามความปลอดภัย={safety_threat}, ขอบเขต={scope}, พฤติการณ์={conduct}) "
            f"จึงแนะนำยกระดับจาก {LEVEL_META[user_level]['short_label']} เป็น {LEVEL_META[final_level]['short_label']} ตามกฎ Highest Severity Wins"
        )
    elif final_level == "BLACK":
        reason = "ผู้ให้กู้ไม่อยู่ในทะเบียน สศค. จึงคัดเข้าเส้นทาง ⚫ U01 (นอกระบบ) ทันทีและใช้เพดานดอกเบี้ย 15%/ปี ตาม ป.พ.พ."
    elif final_level == "RED":
        reason = f"เข้าเกณฑ์ความเสี่ยงสูงตั้งต้นตาม 5 ปัจจัย (ผลกระทบ={impact}, ความปลอดภัย={safety_threat}, พฤติการณ์={conduct}) แนะนำแจ้งเตือนด่วน สศค. ภายใน 24 ชม. และจัดทำ Case Pack"
    elif final_level == "YELLOW":
        reason = "ความเสี่ยงระดับปานกลาง (Procedural Error) ไม่พบภัยคุกคามหรือเจตนาทุจริตจากข้อความเพิ่มเติม ใช้กรอบตรวจรับวันทำการถัดไปและเรียกชี้แจงใน 15 วัน"
    else:
        reason = "ความเสี่ยงต่ำด้านบริการทั่วไปหรือขอเจรจาไกล่เกลี่ย แนะนำแจ้งปรับปรุงบริการภายใน 7 วันทำการหรือส่งต่อหมอหนี้ชุมชน"

    return {
        "final_suggested_level": final_level,
        "applicable_interest_cap": cap,
        "user_selected_codes": user_codes,
        "ai_detected_additional_codes": ai_detected,
        "upgrade_alert": bool(upgrade_alert),
        "five_factor_assessment": {
            "impact": impact,
            "safety_threat": safety_threat,
            "scope": scope,
            "conduct": conduct,
        },
        "recommended_agencies": agencies,
        "evidence_sufficiency": evidence_sufficiency,
        "summary": summary,
        "reason": reason,
    }


def get_conn():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def _create_sample_file(stored_name, text_content):
    os.makedirs(UPLOADS_DIR, exist_ok=True)
    path = os.path.join(UPLOADS_DIR, stored_name)
    if not os.path.exists(path):
        with open(path, "w", encoding="utf-8") as f:
            f.write(text_content)
    return path


def init_db(force_reset=False):
    os.makedirs(UPLOADS_DIR, exist_ok=True)
    if force_reset and os.path.exists(DB_PATH):
        os.remove(DB_PATH)

    conn = get_conn()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS operators (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT UNIQUE,
            name TEXT NOT NULL,
            license_type TEXT NOT NULL,
            license_no TEXT NOT NULL,
            province_id TEXT NOT NULL,
            province_name TEXT NOT NULL,
            district TEXT NOT NULL,
            open_date TEXT,
            license_status TEXT DEFAULT 'active'
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS complaints (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            tracking_id TEXT UNIQUE NOT NULL,
            is_licensed INTEGER NOT NULL DEFAULT 1,
            operator_id INTEGER,
            operator_name TEXT NOT NULL,
            license_no TEXT,
            authorized_province_id TEXT,
            authorized_province_name TEXT,
            borrow_province_id TEXT,
            borrow_province_name TEXT,
            is_in_province INTEGER NOT NULL DEFAULT 1,
            loan_amount REAL DEFAULT 0,
            lender_contact TEXT,
            lender_bank_account TEXT,
            user_selected_codes TEXT NOT NULL,
            ai_detected_codes TEXT NOT NULL,
            active_codes TEXT NOT NULL,
            narrative TEXT,
            triage_json TEXT NOT NULL,
            ai_suggested_level TEXT NOT NULL,
            final_level TEXT NOT NULL,
            applicable_interest_cap TEXT NOT NULL,
            evidence_requirement TEXT NOT NULL,
            evidence_tag TEXT NOT NULL,
            recommended_agencies TEXT NOT NULL,
            escalation_flags TEXT DEFAULT '[]',
            officer_override INTEGER DEFAULT 0,
            officer_status TEXT DEFAULT 'NEW',
            complainant_name TEXT NOT NULL,
            complainant_phone TEXT,
            complainant_id_masked TEXT,
            complainant_address TEXT,
            complainant_work_address TEXT,
            structured_details TEXT DEFAULT '{}',
            pdpa_consent INTEGER DEFAULT 1,
            signoff_name TEXT,
            signoff_timestamp TEXT,
            notice_channel TEXT,
            notice_round1_sent_at TEXT,
            notice_round2_sent_at TEXT,
            y06_flagged INTEGER DEFAULT 0,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (operator_id) REFERENCES operators(id)
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS evidence_files (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            complaint_id INTEGER NOT NULL,
            original_name TEXT NOT NULL,
            stored_name TEXT NOT NULL,
            mime_type TEXT,
            size_bytes INTEGER DEFAULT 0,
            uploaded_at TEXT NOT NULL,
            FOREIGN KEY (complaint_id) REFERENCES complaints(id)
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS prior_warnings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            operator_id INTEGER NOT NULL,
            behavior_code TEXT NOT NULL,
            warning_note TEXT NOT NULL,
            issued_at TEXT NOT NULL,
            FOREIGN KEY (operator_id) REFERENCES operators(id)
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            complaint_id INTEGER NOT NULL,
            action_type TEXT NOT NULL,
            actor_name TEXT NOT NULL,
            old_level TEXT,
            new_level TEXT,
            reason TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (complaint_id) REFERENCES complaints(id)
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS dispatch_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            complaint_id INTEGER NOT NULL,
            agency_name TEXT NOT NULL,
            status TEXT DEFAULT 'PENDING',
            letter_ref TEXT,
            dispatched_by TEXT,
            dispatched_at TEXT,
            UNIQUE(complaint_id, agency_name),
            FOREIGN KEY (complaint_id) REFERENCES complaints(id)
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS page_visits (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            visitor_id TEXT NOT NULL,
            page TEXT NOT NULL,
            device_type TEXT DEFAULT 'desktop',
            event_type TEXT DEFAULT 'visit',
            created_at TEXT NOT NULL
        )
    """)

    conn.commit()

    # Check if already seeded
    op_count = cur.execute("SELECT COUNT(*) FROM operators").fetchone()[0]
    if op_count == 0:
        _seed_mock_data(conn)

    conn.close()


def _seed_mock_data(conn):
    cur = conn.cursor()
    for op in SEED_OPERATORS:
        cur.execute("""
            INSERT INTO operators (code, name, license_type, license_no, province_id, province_name, district, open_date, license_status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            op["code"], op["name"], op["license_type"], op["license_no"],
            op["province_id"], op["province_name"], op["district"], op["open_date"], op["license_status"]
        ))
    conn.commit()

    ops = {r["code"]: dict(r) for r in cur.execute("SELECT * FROM operators").fetchall()}

    now = now_dt()

    # Prior warning for เชียงใหม่ ลานนา พิโก (Y03 within last 12 months -> for ESC-02 testing)
    cm = ops["PICO-50-004"]
    cur.execute("""
        INSERT INTO prior_warnings (operator_id, behavior_code, warning_note, issued_at)
        VALUES (?, 'Y03', 'หนังสือแจ้งเตือน สศค. ที่ กค 1004/2569 ให้ปรับปรุงการออกใบเสร็จรับเงินแก่ลูกหนี้', ?)
    """, (cm["id"], iso_str(now - datetime.timedelta(days=120))))

    # Create sample evidence files
    f_slip = _create_sample_file("sample_slip_over_interest.txt", "หลักฐานจำลอง: สลิปโอนเงินรับจริง 10,000 บาท หักค่าบริการล่วงหน้า 2,500 บาท\n")
    f_chat = _create_sample_file("sample_line_chat.txt", "หลักฐานจำลอง: บทสนทนา LINE แจ้งขอคู่ฉบับสัญญาแต่บริษัทยังไม่ส่งมอบ\n")
    f_perm = _create_sample_file("sample_app_permission.txt", "หลักฐานจำลอง: ภาพหน้าจอแอปขอสิทธิ์เข้าถึงสมุดโทรศัพท์ รูปภาพ และ GPS\n")
    f_contract = _create_sample_file("sample_out_province_contract.txt", "หลักฐานจำลอง: สัญญาเงินกู้ออนไลน์ระบุที่อยู่ผู้กู้ จ.สงขลา แต่บริษัทจดทะเบียน จ.นครราชสีมา\n")

    def insert_complaint(
        tracking_id, op_obj, is_licensed, borrow_prov_id, borrow_prov_name,
        loan_amount, user_codes, narrative, complainant_name, phone, id_masked, addr,
        hours_ago=2, files=None, lender_contact="", lender_bank="", force_escalations=None
    ):
        created_dt = now - datetime.timedelta(hours=hours_ago)
        created_s = iso_str(created_dt)
        is_in_prov = True if not is_licensed else (op_obj["province_id"] == borrow_prov_id)
        lic_type = op_obj["license_type"] if op_obj else "pico"
        triage = analyze_triage(
            is_licensed=is_licensed,
            is_in_province=is_in_prov,
            user_selected_codes=user_codes,
            narrative=narrative,
            license_type=lic_type,
            loan_amount=loan_amount,
            has_evidence=bool(files),
        )
        all_codes = list(triage["user_selected_codes"])
        for ac in triage["ai_detected_additional_codes"]:
            if ac not in all_codes:
                all_codes.append(ac)
        if not all_codes:
            all_codes = ["G01"]

        ev_req = get_evidence_requirement(all_codes)
        ev_tag = "หลักฐานเบื้องต้นครบ" if files else ("รอขอหลักฐานเพิ่มเติม")
        esc_flags = force_escalations or []
        final_level = triage["final_suggested_level"]
        if esc_flags:
            final_level = "RED" if final_level in ("GREEN", "YELLOW") else final_level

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
                complainant_name, complainant_phone, complainant_id_masked, complainant_address,
                pdpa_consent, signoff_name, signoff_timestamp, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            tracking_id, 1 if is_licensed else 0,
            op_obj["id"] if op_obj else None,
            op_obj["name"] if op_obj else lender_contact or "แอปเงินด่วนทันใจ 24 ชม.",
            op_obj["license_no"] if op_obj else "ไม่มีใบอนุญาต",
            op_obj["province_id"] if op_obj else None,
            op_obj["province_name"] if op_obj else "ไม่อยู่ในทะเบียน สศค.",
            borrow_prov_id, borrow_prov_name, 1 if is_in_prov else 0,
            loan_amount, lender_contact, lender_bank,
            json.dumps(triage["user_selected_codes"], ensure_ascii=False),
            json.dumps(triage["ai_detected_additional_codes"], ensure_ascii=False),
            json.dumps(all_codes, ensure_ascii=False),
            narrative, json.dumps(triage, ensure_ascii=False),
            triage["final_suggested_level"], final_level,
            triage["applicable_interest_cap"], ev_req, ev_tag,
            json.dumps(triage["recommended_agencies"], ensure_ascii=False),
            json.dumps(esc_flags, ensure_ascii=False),
            0, "NEW", complainant_name, phone, id_masked, addr,
            1, complainant_name, thai_display_str(created_dt), created_s, created_s
        ))
        cid = cur.lastrowid

        for fn, stored, mime in (files or []):
            cur.execute("""
                INSERT INTO evidence_files (complaint_id, original_name, stored_name, mime_type, size_bytes, uploaded_at)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (cid, fn, stored, mime, os.path.getsize(os.path.join(UPLOADS_DIR, stored)) if os.path.exists(os.path.join(UPLOADS_DIR, stored)) else 512, created_s))

        for ag in triage["recommended_agencies"]:
            cur.execute("""
                INSERT OR IGNORE INTO dispatch_records (complaint_id, agency_name, status)
                VALUES (?, ?, 'PENDING')
            """, (cid, ag))

        cur.execute("""
            INSERT INTO audit_logs (complaint_id, action_type, actor_name, old_level, new_level, reason, created_at)
            VALUES (?, 'SYSTEM_INTAKE', 'ระบบ AI Safety Net', NULL, ?, ?, ?)
        """, (cid, final_level, triage["reason"], created_s))
        return cid

    # 1. ⚫ BLACK (U01 - Soft Requirement without file)
    insert_complaint(
        "TRK-2570-000101", None, False, "bangkok", "กรุงเทพมหานคร", 15000,
        ["U01"], "กู้ผ่านแอปเงินด่วนทันใจ 24 ชม. โฆษณาบนเฟซบุ๊ก คิดดอกเบี้ย 20% ต่อสัปดาห์และข่มขู่จะส่งข้อความประจานญาติ",
        "นายสมชาย รักสงบ", "081-234-5678", "1-1002-xxxxx-12-3", "เขตบางแค กรุงเทพมหานคร",
        hours_ago=3, files=[], lender_contact="แอปเงินด่วนทันใจ 24 ชม. (เพจ FB)", lender_bank="กสิกรไทย xxx-x-12345-x"
    )

    # 2. 🔴 RED (R01 out-of-province + R02)
    insert_complaint(
        "TRK-2570-000102", ops["PICO-30-002"], True, "songkhla", "สงขลา", 30000,
        ["R02"], "กู้ออนไลน์จาก บจก. โคราช แคปปิตอล พลัส ทั้งที่ผู้กู้อยู่สงขลา และโดนหักดอกเบี้ยล่วงหน้า 20% โอนเงินไม่ครบ",
        "น.ส.กัญญา ใจดี", "089-456-1122", "1-9001-xxxxx-44-1", "อ.หาดใหญ่ จ.สงขลา",
        hours_ago=5, files=[("สัญญาเงินกู้_ออนไลน์.txt", os.path.basename(f_contract), "text/plain")]
    )

    # 3. 🔴 RED (R05 + R06 AI upgraded from Y01)
    insert_complaint(
        "TRK-2570-000103", ops["PICO-10-003"], True, "bangkok", "กรุงเทพมหานคร", 25000,
        ["Y01"], "ยังไม่ได้คู่ฉบับสัญญา และตอนโหลดแอปบังคับขอสิทธิ์สมุดโทรศัพท์ ล่าสุดโทรข่มขู่และประจานเพื่อนร่วมงานกับญาติแล้ว 50 สาย",
        "นายวรพล ตั้งมั่น", "086-777-8899", "3-1014-xxxxx-98-2", "เขตลาดพร้าว กรุงเทพมหานคร",
        hours_ago=9, files=[("ภาพหน้าจอ_Permission_แอป.txt", os.path.basename(f_perm), "text/plain")]
    )

    # 4. 🟡 YELLOW (Y01 - 2 existing complaints for นครศรี พิโก -> adding 1 more Y01 triggers ESC-01 live!)
    insert_complaint(
        "TRK-2570-000104", ops["PICO-80-001"], True, "nakhon-si-thammarat", "นครศรีธรรมราช", 20000,
        ["Y01"], "ขอรับคู่ฉบับสัญญาเงินกู้แล้วพนักงานแจ้งว่าจะส่งตามหลังแต่ผ่านไป 10 วันยังไม่ได้รับเอกสาร",
        "นางมาลี สุขใจ", "084-112-3344", "3-8001-xxxxx-21-5", "อ.เมืองนครศรีธรรมราช จ.นครศรีธรรมราช",
        hours_ago=28, files=[("แชทขอคู่ฉบับสัญญา_01.txt", os.path.basename(f_chat), "text/plain")]
    )
    insert_complaint(
        "TRK-2570-000105", ops["PICO-80-001"], True, "nakhon-si-thammarat", "นครศรีธรรมราช", 18000,
        ["Y01"], "ทำสัญญาที่สาขาแต่ไม่ได้รับคู่ฉบับสัญญา ทักแชท LINE ขอไปแล้วเงียบหาย",
        "นายเอกชัย ศรีสุข", "082-334-5566", "1-8005-xxxxx-67-8", "อ.ท่าศาลา จ.นครศรีธรรมราช",
        hours_ago=54, files=[("แชทขอคู่ฉบับสัญญา_02.txt", os.path.basename(f_chat), "text/plain")]
    )

    # 5. 🟡 YELLOW (Y03 - เชียงใหม่ ลานนา พิโก has prior warning in Y03 -> great for ESC-02 button!)
    insert_complaint(
        "TRK-2570-000106", ops["PICO-50-004"], True, "chiang-mai", "เชียงใหม่", 15000,
        ["Y03"], "โอนชำระค่างวดงวดที่ 4 แล้วแต่บริษัทไม่ออกใบเสร็จรับเงินและไม่ส่งใบแจ้งหนี้",
        "น.ส.พิมพ์ใจ คำเมือง", "085-990-1212", "1-5099-xxxxx-33-4", "อ.เมืองเชียงใหม่ จ.เชียงใหม่",
        hours_ago=300, files=[("สลิปโอนเงินชำระงวด4.txt", os.path.basename(f_slip), "text/plain")]
    )

    # 6. 🟢 GREEN (G02 - debt mediation / community debt doctor)
    insert_complaint(
        "TRK-2570-000107", ops["PICO-90-005"], True, "songkhla", "สงขลา", 12000,
        ["G02"], "ช่วงนี้รายได้ร้านค้าลดลง ต้องการเจรจาไกล่เกลี่ยหรือปรับโครงสร้างหนี้เพื่อผ่อนชำระต่อได้",
        "นายประสิทธิ์ ค้าดี", "087-221-9090", "3-9011-xxxxx-55-0", "อ.หาดใหญ่ จ.สงขลา",
        hours_ago=14, files=[]
    )

    conn.commit()


def run_auto_escalation_for_operator(conn, operator_id, trigger_complaint_id=None, actor_name="ระบบ Auto-Escalation (ชั้นที่ 2)"):
    """
    Evaluate real DB records for ESC-01, ESC-02, ESC-05 on an operator.
    Returns list of triggered escalation dicts.
    """
    if not operator_id:
        return []
    cur = conn.cursor()
    now = now_dt()
    cutoff_30 = iso_str(now - datetime.timedelta(days=30))
    cutoff_60 = iso_str(now - datetime.timedelta(days=60))
    cutoff_365 = iso_str(now - datetime.timedelta(days=365))

    recent_30 = cur.execute(
        "SELECT id, tracking_id, active_codes, final_level, escalation_flags FROM complaints WHERE operator_id = ? AND created_at >= ?",
        (operator_id, cutoff_30)
    ).fetchall()
    recent_60 = cur.execute(
        "SELECT id, tracking_id, active_codes, final_level, escalation_flags FROM complaints WHERE operator_id = ? AND created_at >= ?",
        (operator_id, cutoff_60)
    ).fetchall()
    warnings = cur.execute(
        "SELECT behavior_code, warning_note, issued_at FROM prior_warnings WHERE operator_id = ? AND issued_at >= ?",
        (operator_id, cutoff_365)
    ).fetchall()

    triggered = []

    # ESC-01: same Y01-Y05 code >= 3 cases in 30 days
    y_counts_30 = {}
    for row in recent_30:
        codes = json.loads(row["active_codes"] or "[]")
        for c in codes:
            if c in ("Y01", "Y02", "Y03", "Y04", "Y05"):
                y_counts_30[c] = y_counts_30.get(c, 0) + 1
    for code, cnt in y_counts_30.items():
        if cnt >= 3:
            triggered.append({
                "rule": "ESC-01",
                "badge": f"ยกระดับ: พบร้องซ้ำพฤติการณ์เดิม ({code}: {cnt} ราย/30 วัน)",
                "reason": f"บริษัทเดิมถูกร้องเรียนรหัส {code} จำนวน {cnt} รายภายใน 30 วัน (เกณฑ์ ESC-01 ≥ 3 ราย)",
            })

    # ESC-02: prior warning in same Y01-Y06 within 12 months
    warned_codes = {w["behavior_code"] for w in warnings}
    if warned_codes:
        target_rows = [r for r in recent_60 if (not trigger_complaint_id or r["id"] == trigger_complaint_id)]
        for row in target_rows:
            codes = json.loads(row["active_codes"] or "[]")
            matched = [c for c in codes if c in warned_codes and c.startswith("Y")]
            if matched:
                triggered.append({
                    "rule": "ESC-02",
                    "badge": f"ยกระดับ: ทำผิดซ้ำหลังเคยได้รับแจ้งเตือน ({', '.join(matched)})",
                    "reason": f"พบการกระทำผิดซ้ำในรหัส {', '.join(matched)} หลังเคยถูกสั่งแก้ไขภายใน 12 เดือน",
                })

    # ESC-05: >= 3 distinct Y codes within 60 days
    distinct_y_60 = set()
    for row in recent_60:
        for c in json.loads(row["active_codes"] or "[]"):
            if c in ("Y01", "Y02", "Y03", "Y04", "Y05", "Y06"):
                distinct_y_60.add(c)
    if len(distinct_y_60) >= 3:
        triggered.append({
            "rule": "ESC-05",
            "badge": f"ยกระดับ: พบข้อร้องเรียนหลายฐานความผิด (ความเสี่ยงเชิงระบบ: {len(distinct_y_60)} รหัส/60 วัน)",
            "reason": f"บริษัทเดียวมีเคสระดับ Y เข้ามา {len(distinct_y_60)} รหัสต่างกัน ({', '.join(sorted(distinct_y_60))}) ภายใน 60 วัน",
        })

    if not triggered:
        return []

    # Upgrade YELLOW cases for this operator to RED and attach escalation badges
    affected = cur.execute(
        "SELECT id, final_level, escalation_flags FROM complaints WHERE operator_id = ? AND final_level IN ('YELLOW', 'RED')",
        (operator_id,)
    ).fetchall()
    now_s = iso_str(now)
    for row in affected:
        existing = json.loads(row["escalation_flags"] or "[]")
        existing_rules = {e.get("rule") for e in existing}
        added = []
        for t in triggered:
            if t["rule"] not in existing_rules:
                existing.append({**t, "triggered_at": now_s})
                added.append(t)
        if added:
            new_lvl = "RED" if row["final_level"] == "YELLOW" else row["final_level"]
            cur.execute("""
                UPDATE complaints SET final_level = ?, escalation_flags = ?, updated_at = ? WHERE id = ?
            """, (new_lvl, json.dumps(existing, ensure_ascii=False), now_s, row["id"]))
            for t in added:
                cur.execute("""
                    INSERT INTO audit_logs (complaint_id, action_type, actor_name, old_level, new_level, reason, created_at)
                    VALUES (?, 'AUTO_ESCALATE', ?, ?, ?, ?, ?)
                """, (row["id"], actor_name, row["final_level"], new_lvl, f"[{t['rule']}] {t['reason']}", now_s))

    return triggered


def generate_tracking_id(conn):
    year_th = now_dt().year + 543
    cnt = conn.execute("SELECT COUNT(*) FROM complaints").fetchone()[0] + 101
    for _ in range(20):
        tid = f"TRK-{year_th}-{cnt:06d}"
        exists = conn.execute("SELECT 1 FROM complaints WHERE tracking_id = ?", (tid,)).fetchone()
        if not exists:
            return tid
        cnt += 1
    return f"TRK-{year_th}-{random.randint(100000, 999999)}"


# ==================== CITIZEN-SAFE ISSUE MAPPING (NO Rxx/Yxx/Gxx EXPOSED) ====================
CITIZEN_ISSUE_OPTIONS = [
    {"slug": "over_interest", "group": "ดอกเบี้ย ค่าธรรมเนียม และยอดเงิน", "internal_code": "R02", "label": "คิดดอกเบี้ย ค่าปรับ หรือค่าธรรมเนียมเกินเกณฑ์ / หักดอกล่วงหน้า"},
    {"slug": "bundled_fee", "group": "ดอกเบี้ย ค่าธรรมเนียม และยอดเงิน", "internal_code": "R03", "label": "บังคับซื้อบริการเสริมหรือค่าธรรมเนียมแฝง (เช่น ข่าวสาร คูปอง ค่าขยายเวลา)"},
    {"slug": "auto_transfer", "group": "ดอกเบี้ย ค่าธรรมเนียม และยอดเงิน", "internal_code": "R04", "label": "โอนเงินเข้าบัญชีโดยไม่ได้ตกลง หรือให้โอนคืนเข้าบัญชีบุคคลธรรมดา"},
    {"slug": "unclear_rate", "group": "ดอกเบี้ย ค่าธรรมเนียม และยอดเงิน", "internal_code": "Y02", "label": "แจ้งอัตราดอกเบี้ยและค่าธรรมเนียมไม่ชัดเจน"},
    {"slug": "threat_collection", "group": "การทวงหนี้และพฤติกรรมแอป", "internal_code": "R07", "label": "ทวงหนี้ข่มขู่ ดูหมิ่น ใช้ความรุนแรง หรือโทรทวงถี่ผิดปกติ"},
    {"slug": "shame_third_party", "group": "การทวงหนี้และพฤติกรรมแอป", "internal_code": "R06", "label": "โทรทวงหนี้หรือส่งข้อความประจานญาติ เพื่อนร่วมงาน หรือบุคคลอื่น"},
    {"slug": "app_permission", "group": "การทวงหนี้และพฤติกรรมแอป", "internal_code": "R05", "label": "แอปพลิเคชันขอเข้าถึงสมุดโทรศัพท์ รูปภาพ หรือตำแหน่งเกินจำเป็น"},
    {"slug": "online_deception", "group": "การทวงหนี้และพฤติกรรมแอป", "internal_code": "R08", "label": "โฆษณาหรือแจ้งเงื่อนไขออนไลน์บิดเบือน ไม่ตรงกับที่เรียกเก็บจริง"},
    {"slug": "out_of_area", "group": "สัญญา เอกสาร และพื้นที่ให้บริการ", "internal_code": "R01", "label": "ให้บริการ/ปล่อยกู้นอกเขตจังหวัดที่ได้รับอนุญาต"},
    {"slug": "no_contract_copy", "group": "สัญญา เอกสาร และพื้นที่ให้บริการ", "internal_code": "Y01", "label": "ไม่ได้รับคู่ฉบับสัญญาเงินกู้ หรือรายการในสัญญาไม่ครบถ้วน"},
    {"slug": "unfair_contract", "group": "สัญญา เอกสาร และพื้นที่ให้บริการ", "internal_code": "R09", "label": "เงื่อนไขในสัญญาเอาเปรียบหรือไม่เป็นธรรม"},
    {"slug": "no_receipt", "group": "สัญญา เอกสาร และพื้นที่ให้บริการ", "internal_code": "Y03", "label": "ไม่ได้รับใบแจ้งหนี้หรือใบเสร็จรับเงินหลังชำระหนี้"},
    {"slug": "unclear_ad", "group": "สัญญา เอกสาร และพื้นที่ให้บริการ", "internal_code": "Y05", "label": "โฆษณาไม่ชัดเจนหรืออาจทำให้เข้าใจผิด"},
    {"slug": "nominee_network", "group": "สัญญา เอกสาร และพื้นที่ให้บริการ", "internal_code": "R10", "label": "สงสัยว่าหลายบริษัทหรือแอปเป็นเครือข่ายเดียวกัน / ใช้ทีมทวงเดียวกัน"},
    {"slug": "no_reply_15d", "group": "การบริการและขอความช่วยเหลือ", "internal_code": "Y04", "label": "ร้องเรียนกับบริษัทแล้วไม่ได้รับคำตอบภายใน 15 วัน"},
    {"slug": "general_service", "group": "การบริการและขอความช่วยเหลือ", "internal_code": "G01", "label": "ปัญหาบริการทั่วไป (ตอบช้า พูดจาไม่สุภาพ ขอยอดตรวจสอบ)"},
    {"slug": "debt_mediation", "group": "การบริการและขอความช่วยเหลือ", "internal_code": "G02", "label": "ประสบปัญหาสภาพคล่อง ต้องการคำปรึกษาหรือไกล่เกลี่ยปรับโครงสร้างหนี้"},
]

SLUG_TO_INTERNAL = {it["slug"]: it["internal_code"] for it in CITIZEN_ISSUE_OPTIONS}
INTERNAL_TO_CITIZEN_LABEL = {it["internal_code"]: it["label"] for it in CITIZEN_ISSUE_OPTIONS}
INTERNAL_TO_CITIZEN_LABEL["U01"] = "ผู้ให้กู้ออนไลน์หรือนอกระบบที่อาจไม่มีใบอนุญาต"
INTERNAL_TO_CITIZEN_LABEL["Y06"] = "อยู่ระหว่างเจ้าหน้าที่ตรวจสอบเอกสารประกอบจากผู้ประกอบการ"


def get_citizen_issue_options():
    """Return plain Thai grouped options + helpful evidence guidelines with zero internal codes or risk colors."""
    out = []
    for it in CITIZEN_ISSUE_OPTIONS:
        info = BEHAVIOR_CODES.get(it["internal_code"], {})
        guidelines = list(info.get("evidence_checklist") or [])
        for extra in ("บทสนทนาในไลน์ (LINE Chat)", "ใบแจ้งความ / บันทึกประจำวัน (ถ้ามี)"):
            if extra not in guidelines:
                guidelines.append(extra)
        out.append({
            "slug": it["slug"],
            "group": it["group"],
            "label": it["label"],
            "guidelines": guidelines,
        })
    return out


def get_citizen_evidence_guide(is_licensed, is_in_province, selected_slugs, narrative="", other_issue=""):
    """
    Silently runs backend screening on selected issues + narrative + 'other_issue' to generate
    tailored, citizen-safe document recommendations (ZERO Rxx/Yxx/Gxx codes or risk colors exposed).
    """
    user_codes = [SLUG_TO_INTERNAL[s] for s in (selected_slugs or []) if s in SLUG_TO_INTERNAL]
    combined_text = f"{other_issue or ''} {narrative or ''}".strip()
    triage = analyze_triage(
        is_licensed=is_licensed,
        is_in_province=is_in_province,
        user_selected_codes=user_codes,
        narrative=combined_text,
    )
    all_codes = list(triage["user_selected_codes"])
    for ac in triage["ai_detected_additional_codes"]:
        if ac not in all_codes:
            all_codes.append(ac)
    if not is_licensed and "U01" not in all_codes:
        all_codes.insert(0, "U01")
    if is_licensed and not is_in_province and "R01" not in all_codes:
        all_codes.insert(0, "R01")

    primary = []
    seen = set()
    for code in all_codes:
        info = BEHAVIOR_CODES.get(code)
        if not info:
            continue
        for item in (info.get("evidence_checklist") or []):
            if item not in seen:
                seen.add(item)
                primary.append(item)

    if not primary:
        primary = [
            "สลิปโอนเงินรับจริงหรือสลิปชำระค่างวด (ถ้ามี)",
            "สำเนาสัญญาเงินกู้หรือภาพหน้าจอเงื่อนไขสินเชื่อ",
            "ภาพหน้าจอแชท LINE / ข้อความติดต่อกับผู้ให้กู้",
        ]

    supporting = [
        x for x in [
            "บทสนทนาในไลน์ (LINE Chat) หรือข้อความ SMS ที่เกี่ยวข้อง",
            "ใบแจ้งความ / บันทึกประจำวัน และหลักฐานประกอบการแจ้งความ (กรณีมีการแจ้งความแล้ว)",
        ] if x not in seen
    ]

    return {
        "primary_docs": primary,
        "supporting_docs": supporting,
        "deadline_business_days": 7,
        "official_notice": (
            "กรณีเอกสารหลักฐานยังไม่ครบถ้วน ท่านสามารถส่งเรื่องร้องเรียนไว้ก่อนและนำส่งหลักฐานเพิ่มเติมผ่านหน้า "
            "“ติดตามสถานะเคส” ได้ภายใน 7 วันทำการ นับแต่วันที่ยื่นเรื่อง (ตามหลักเกณฑ์ พ.ร.บ. การอำนวยความสะดวกฯ) "
            "หากพ้นกำหนดเวลาดังกล่าวยังไม่ได้รับเอกสารประกอบการพิจารณา ระบบขอสงวนสิทธิ์ยุติเรื่องชั่วคราว "
            "โดยท่านสามารถยื่นเรื่องร้องเรียนเข้ามาใหม่ได้ทุกเมื่อเมื่อเตรียมหลักฐานพร้อมแล้ว"
        ),
    }


def compute_annual_review(open_date_str):
    """Calculate next annual license review anniversary for Officer Registry view."""
    now = now_dt()
    try:
        od = datetime.datetime.strptime((open_date_str or "2022-01-15")[:10], "%Y-%m-%d").replace(tzinfo=THAI_TZ)
    except Exception:
        od = now
    anniv = od.replace(year=now.year)
    if anniv < now:
        anniv = anniv.replace(year=now.year + 1)
    days_left = (anniv - now).days
    return {
        "next_review_date": format_thai_date_only(anniv),
        "days_until_review": days_left,
        "review_due_soon": days_left <= 60,
    }


# ==================== OPERATOR SCREENING (NO 'AI' WORD) ====================
def _norm_th_name(s):
    s = (s or "").lower().strip()
    for token in ("บริษัท", "บจก.", "บจก", "หจก.", "จำกัด", "(มหาชน)", "สินเชื่อ", "พิโกไฟแนนซ์", "พิโก", "pico", "finance", "แอปพลิเคชัน", "แอป", "app", " ", ".", "-"):
        s = s.replace(token, "")
    return s


def screen_operators(query):
    """Fuzzy-match user query against licensed Pico Finance operators (returns zero risk colors)."""
    import difflib
    q = (query or "").strip()
    if not q:
        return {"matched": False, "query": "", "matches": [], "message": "กรุณากรอกชื่อบริษัทหรือแอปปล่อยสินเชื่อ"}

    conn = get_conn()
    ops = [dict(r) for r in conn.execute("SELECT id, name, license_type, license_no, province_id, province_name, district, license_status FROM operators ORDER BY id ASC").fetchall()]
    conn.close()

    q_low = q.lower()
    q_norm = _norm_th_name(q)
    matches = []
    for op in ops:
        name_low = op["name"].lower()
        lic_low = (op["license_no"] or "").lower()
        n_norm = _norm_th_name(op["name"])

        if q_low in name_low or q_low in lic_low or (len(q_norm) >= 2 and q_norm in n_norm):
            score = 100 if q_low == name_low or q_low == lic_low else 92
        else:
            r1 = difflib.SequenceMatcher(None, q_low, name_low).ratio()
            r2 = difflib.SequenceMatcher(None, q_norm, n_norm).ratio() if (q_norm and n_norm) else 0
            score = int(max(r1, r2) * 100)

        if score >= 52:
            matches.append({
                "id": op["id"],
                "name": op["name"],
                "license_type": op["license_type"],
                "license_no": op["license_no"],
                "province_id": op["province_id"],
                "province_name": op["province_name"],
                "district": op["district"],
                "license_status": op["license_status"],
                "match_score": score,
            })

    matches.sort(key=lambda x: -x["match_score"])
    matched = len(matches) > 0
    if matched:
        best = matches[0]
        msg = f"พบชื่อตรงกับบัญชีรายชื่อสินเชื่อพิโกไฟแนนซ์ (สินเชื่อรายย่อยระดับจังหวัดภายใต้การกำกับ): {best['name']} ({best['license_no']} · จังหวัด{best['province_name']})"
    else:
        msg = f"ไม่พบชื่อ “{q}” ในบัญชีรายชื่อผู้ประกอบธุรกิจสินเชื่อพิโกไฟแนนซ์ที่ได้รับอนุญาตจากกระทรวงการคลัง กรุณาโทรสายด่วน 1359"
    return {"matched": matched, "query": q, "matches": matches[:5], "message": msg}


# ==================== REAL VISITOR & USAGE STATISTICS ====================
THAI_MONTHS = [
    "", "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
    "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
]


def format_thai_date_only(dt):
    return f"{dt.day} {THAI_MONTHS[dt.month]} {dt.year + 543}"


def record_visit(visitor_id, page="home", device_type="desktop", event_type="visit"):
    vid = (visitor_id or "anon")[:64]
    pg = (page or "home")[:32]
    dev = "mobile" if device_type == "mobile" else "desktop"
    evt = (event_type or "visit")[:32]

    now = now_dt()
    now_s = iso_str(now)
    conn = get_conn()
    cur = conn.cursor()

    # Deduplicate rapid accidental duplicate hits on the same page within 20 seconds
    cutoff_dup = iso_str(now - datetime.timedelta(seconds=20))
    if evt == "visit":
        dup = cur.execute(
            "SELECT 1 FROM page_visits WHERE visitor_id = ? AND page = ? AND event_type = 'visit' AND created_at >= ? LIMIT 1",
            (vid, pg, cutoff_dup)
        ).fetchone()
        if dup:
            conn.close()
            return False

    cur.execute(
        "INSERT INTO page_visits (visitor_id, page, device_type, event_type, created_at) VALUES (?, ?, ?, ?, ?)",
        (vid, pg, dev, evt, now_s)
    )
    conn.commit()
    conn.close()
    return True


def compute_visit_stats():
    now = now_dt()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    # Thai week starts Monday (weekday() == 0)
    week_start = (now - datetime.timedelta(days=now.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)

    conn = get_conn()
    total_visits = conn.execute("SELECT COUNT(*) FROM page_visits WHERE event_type = 'visit'").fetchone()[0]
    monthly_visits = conn.execute("SELECT COUNT(*) FROM page_visits WHERE event_type = 'visit' AND created_at >= ?", (iso_str(month_start),)).fetchone()[0]
    weekly_visits = conn.execute("SELECT COUNT(*) FROM page_visits WHERE event_type = 'visit' AND created_at >= ?", (iso_str(week_start),)).fetchone()[0]
    today_visits = conn.execute("SELECT COUNT(*) FROM page_visits WHERE event_type = 'visit' AND created_at >= ?", (iso_str(today_start),)).fetchone()[0]
    unique_visitors = conn.execute("SELECT COUNT(DISTINCT visitor_id) FROM page_visits WHERE event_type = 'visit'").fetchone()[0]
    screenings_count = conn.execute("SELECT COUNT(*) FROM page_visits WHERE event_type = 'screen'").fetchone()[0]
    complaints_submitted = conn.execute("SELECT COUNT(*) FROM complaints").fetchone()[0]

    first_row = conn.execute("SELECT MIN(created_at) FROM page_visits").fetchone()[0]
    first_dt = parse_dt(first_row) if first_row else now

    by_page_rows = conn.execute("SELECT page, COUNT(*) AS cnt FROM page_visits WHERE event_type = 'visit' GROUP BY page ORDER BY cnt DESC").fetchall()
    by_dev_rows = conn.execute("SELECT device_type, COUNT(*) AS cnt FROM page_visits WHERE event_type = 'visit' GROUP BY device_type").fetchall()

    # Daily breakdown for last 7 days
    recent_daily = []
    for d_off in range(6, -1, -1):
        day_dt = today_start - datetime.timedelta(days=d_off)
        d_prefix = day_dt.strftime("%Y-%m-%d")
        v_cnt = conn.execute("SELECT COUNT(*) FROM page_visits WHERE event_type = 'visit' AND created_at LIKE ?", (f"{d_prefix}%",)).fetchone()[0]
        u_cnt = conn.execute("SELECT COUNT(DISTINCT visitor_id) FROM page_visits WHERE event_type = 'visit' AND created_at LIKE ?", (f"{d_prefix}%",)).fetchone()[0]
        s_cnt = conn.execute("SELECT COUNT(*) FROM page_visits WHERE event_type = 'screen' AND created_at LIKE ?", (f"{d_prefix}%",)).fetchone()[0]
        c_cnt = conn.execute("SELECT COUNT(*) FROM complaints WHERE created_at LIKE ?", (f"{d_prefix}%",)).fetchone()[0]
        recent_daily.append({
            "date": d_prefix,
            "date_th": format_thai_date_only(day_dt),
            "visits": v_cnt,
            "unique_visitors": u_cnt,
            "screenings": s_cnt,
            "complaints": c_cnt,
        })
    conn.close()

    return {
        "as_of_th": format_thai_date_only(now),
        "first_visit_th": format_thai_date_only(first_dt),
        "month_th": f"{THAI_MONTHS[now.month]} {now.year + 543}",
        "week_start_th": f"วันจันทร์ที่ {format_thai_date_only(week_start)}",
        "total_visits": total_visits,
        "monthly_visits": monthly_visits,
        "weekly_visits": weekly_visits,
        "today_visits": today_visits,
        "unique_visitors": unique_visitors,
        "screenings_count": screenings_count,
        "complaints_submitted": complaints_submitted,
        "by_page": {r["page"]: r["cnt"] for r in by_page_rows},
        "by_device": {r["device_type"]: r["cnt"] for r in by_dev_rows},
        "recent_daily": recent_daily,
    }
