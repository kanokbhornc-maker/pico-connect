import os
import sys

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

import database as db
from server import PicoConnectHandler

# Ensure /tmp SQLite DB & sample evidence files are initialized on cold start
db.init_db()


class handler(PicoConnectHandler):
    def do_GET(self):
        if not os.path.exists(db.DB_PATH):
            db.init_db()
        return super().do_GET()

    def do_POST(self):
        if not os.path.exists(db.DB_PATH):
            db.init_db()
        return super().do_POST()
