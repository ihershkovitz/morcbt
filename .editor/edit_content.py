#!/usr/bin/env python3
"""
Local Split-Screen Content Editor Server for morcbt
-----------------------------------------------------------------------
Runs strictly on 127.0.0.1 (localhost-only, zero external dependencies).
Serves the live site for previewing, exposes /editor for side-by-side
Hebrew text editing, atomically saves changes to content.js, and runs
sync_content.py so index.html stays 100% synchronized.

Usage:
    python3 .editor/edit_content.py [--port 8765] [--no-open]
"""

import argparse
import contextlib
import datetime
import io
import json
import mimetypes
import os
import re
import socket
import subprocess
import sys
import tempfile
import threading
import urllib.parse
import webbrowser
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Optional

EDITOR_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(EDITOR_DIR)
CONTENT_FILE = os.path.join(ROOT_DIR, "content.js")
INDEX_FILE = os.path.join(ROOT_DIR, "index.html")
EDITOR_HTML_FILE = os.path.join(EDITOR_DIR, "editor.html")

if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

import sync_content  # noqa: E402

REQUIRED_SECTIONS = (
    "meta",
    "brand",
    "contact",
    "nav",
    "hero",
    "trustRibbon",
    "specialtiesSection",
    "approachSection",
    "aboutSection",
    "faqSection",
    "contactSection",
    "footer",
    "accessibilityStatement",
    "mobileBar",
)

SECTION_BANNERS = {
    "meta": "1. הגדרות SEO, מנועי חיפוש ושיתוף ברשתות חברתיות (Open Graph)",
    "brand": "2. פרטי המטפלת והקליניקה (מופיעים בכל חלקי האתר)",
    "contact": "3. פרטי יצירת קשר וטלפונים",
    "nav": "4. תפריט ניווט עליון",
    "hero": "5. אזור ראשי (Hero Section)",
    "trustRibbon": "6. סרט תעודות והסמכות (Trust Ribbon)",
    "specialtiesSection": "7. תחומי התמחות (Specialties Section)",
    "approachSection": "8. הגישה הטיפולית ושלבי התהליך (Approach & Process)",
    "aboutSection": "9. אודות מור הרשקוביץ (About Section)",
    "faqSection": "10. שאלות נפוצות (FAQ Section)",
    "contactSection": "11. יצירת קשר וטופס פנייה (Contact Section & Form)",
    "footer": "12. כותרת תחתונה (Footer)",
    "accessibilityStatement": "13. הצהרת נגישות (IS 5568 / WCAG 2.0 AA)",
    "mobileBar": "13. תפריט פעולה תחתון בנייד (Mobile Sticky Bar)",
}

BLOCKED_PREFIXES = (".git", ".impeccable", ".editor", "__pycache__")
JS_IDENT_RE = re.compile(r"^[A-Za-z_$][A-Za-z0-9_$]*$")
SAVE_LOCK = threading.Lock()


def js_escape_string(value: str) -> str:
    """Serialize a Python string as a double-quoted JS literal with visible BiDi/hyphen escapes."""
    dumped = json.dumps(value, ensure_ascii=False)
    return (
        dumped.replace("\u2066", "\\u2066")
        .replace("\u2069", "\\u2069")
        .replace("\u2011", "\\u2011")
    )


def format_js_key(key: str) -> str:
    if JS_IDENT_RE.match(key):
        return key
    return json.dumps(key, ensure_ascii=False)


def format_js_value(value, indent_level: int) -> str:
    indent = "    " * indent_level
    child_indent = "    " * (indent_level + 1)

    if isinstance(value, str):
        return js_escape_string(value)
    if isinstance(value, bool):
        return "true" if value else "false"
    if value is None:
        return "null"
    if isinstance(value, (int, float)):
        return json.dumps(value)
    if isinstance(value, list):
        if not value:
            return "[]"
        items = []
        for item in value:
            items.append(f"{child_indent}{format_js_value(item, indent_level + 1)}")
        return "[\n" + ",\n".join(items) + f"\n{indent}]"
    if isinstance(value, dict):
        if not value:
            return "{}"
        lines = []
        for k, v in value.items():
            lines.append(f"{child_indent}{format_js_key(str(k))}: {format_js_value(v, indent_level + 1)}")
        return "{\n" + ",\n".join(lines) + f"\n{indent}}}"
    return json.dumps(value, ensure_ascii=False)


def format_content_js(data: dict) -> str:
    """Serialize SITE_CONTENT back into a readable UTF-8 content.js file."""
    lines = [
        "/**",
        " * =======================================================================",
        " * קובץ תוכן האתר - קליניקת מור הרשקוביץ CBT",
        " * =======================================================================",
        " * בקובץ זה מרוכזים כל הטקסטים של האתר במקום אחד מסודר.",
        " * ניתן לערוך כאן כל כותרת, תיאור, שאלה ותשובה או פרטי התקשרות.",
        " * ",
        " * לאחר עריכה ושמירה:",
        " * 1. בריענון הדפדפן השינויים יוצגו מיד.",
        " * 2. לסנכרון מלא לקוד ה-HTML (למען גוגל SEO ושיתוף בוואטסאפ):",
        " *    הריצו בטרמינל: python3 sync_content.py",
        " * =======================================================================",
        " */",
        "",
        "const SITE_CONTENT = {",
    ]

    ordered_keys = list(SECTION_BANNERS.keys()) + [
        k for k in data.keys() if k not in SECTION_BANNERS
    ]
    present_keys = [k for k in ordered_keys if k in data]

    for idx, key in enumerate(present_keys):
        banner = SECTION_BANNERS.get(key)
        if banner:
            lines.append("    // -------------------------------------------------------------------")
            lines.append(f"    // {banner}")
            lines.append("    // -------------------------------------------------------------------")
        formatted_val = format_js_value(data[key], 1)
        trailing = "," if idx < len(present_keys) - 1 else ""
        lines.append(f"    {format_js_key(key)}: {formatted_val}{trailing}")
        if idx < len(present_keys) - 1:
            lines.append("")

    lines.extend(
        [
            "};",
            "",
            "// תמיכה ב-Node.js עבור סקריפט הסנכרון",
            "if (typeof module !== 'undefined' && module.exports) {",
            "    module.exports = SITE_CONTENT;",
            "}",
        ]
    )
    return "\n".join(lines)


def get_git_state() -> dict:
    branch = "unknown"
    has_changes = False
    try:
        res = subprocess.run(
            ["git", "rev-parse", "--abbrev-ref", "HEAD"],
            cwd=ROOT_DIR,
            capture_output=True,
            text=True,
            check=True,
        )
        branch = res.stdout.strip() or "unknown"
        st = subprocess.run(
            ["git", "status", "--porcelain", "content.js", "index.html"],
            cwd=ROOT_DIR,
            capture_output=True,
            text=True,
            check=True,
        )
        has_changes = bool(st.stdout.strip())
    except Exception:
        pass
    return {"branch": branch, "hasChanges": has_changes}


def validate_content_payload(data) -> None:
    if not isinstance(data, dict):
        raise ValueError("Payload 'content' must be a JSON object.")
    missing = [k for k in REQUIRED_SECTIONS if k not in data]
    if missing:
        raise ValueError(f"Missing required content sections: {', '.join(missing)}")


def atomic_write_and_sync(data: dict) -> dict:
    validate_content_payload(data)
    js_source = format_content_js(data)

    with SAVE_LOCK:
        fd, tmp_path = tempfile.mkstemp(
            prefix=".content.tmp.", suffix=".js", dir=ROOT_DIR
        )
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as tmp_file:
                tmp_file.write(js_source)

            check = subprocess.run(
                ["node", "--check", tmp_path],
                cwd=ROOT_DIR,
                capture_output=True,
                text=True,
            )
            if check.returncode != 0:
                raise RuntimeError(
                    f"Generated content.js failed syntax validation: {check.stderr.strip()}"
                )

            os.chmod(tmp_path, 0o644)
            os.replace(tmp_path, CONTENT_FILE)
        except Exception:
            if os.path.exists(tmp_path):
                with contextlib.suppress(OSError):
                    os.unlink(tmp_path)
            raise

        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            sync_content.sync_html()
        sync_output = buf.getvalue().strip()

    git_state = get_git_state()
    return {
        "ok": True,
        "savedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "syncOutput": sync_output,
        "branch": git_state["branch"],
        "hasChanges": git_state["hasChanges"],
    }


def revert_to_git_head() -> dict:
    with SAVE_LOCK:
        res = subprocess.run(
            ["git", "checkout", "--", "content.js", "index.html"],
            cwd=ROOT_DIR,
            capture_output=True,
            text=True,
        )
        if res.returncode != 0:
            raise RuntimeError(res.stderr.strip() or "git checkout failed")
        content = sync_content.load_content()
    git_state = get_git_state()
    return {
        "ok": True,
        "content": content,
        "branch": git_state["branch"],
        "hasChanges": git_state["hasChanges"],
    }


def resolve_safe_static_path(url_path: str) -> Optional[str]:
    clean_path = urllib.parse.unquote(url_path.split("?", 1)[0].split("#", 1)[0])
    if clean_path in ("/", "/index.html"):
        return INDEX_FILE

    rel = clean_path.lstrip("/")
    if not rel:
        return INDEX_FILE

    parts = [p for p in rel.split("/") if p]
    if not parts:
        return INDEX_FILE
    if any(p in (".", "..") for p in parts):
        return None
    if parts[0] in BLOCKED_PREFIXES or parts[0].startswith("."):
        return None

    candidate = os.path.realpath(os.path.join(ROOT_DIR, *parts))
    root_real = os.path.realpath(ROOT_DIR)
    if candidate != root_real and not candidate.startswith(root_real + os.sep):
        return None
    if os.path.isdir(candidate):
        index_candidate = os.path.join(candidate, "index.html")
        return index_candidate if os.path.isfile(index_candidate) else None
    return candidate if os.path.isfile(candidate) else None


class EditorRequestHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format, *args):  # noqa: A002
        sys.stderr.write(f"[editor] {self.address_string()} - {format % args}\n")

    def send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def send_file(self, file_path: str, content_type: Optional[str] = None, no_store: bool = False) -> None:
        if not os.path.isfile(file_path):
            self.send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Not found"})
            return

        with open(file_path, "rb") as f:
            data = f.read()

        if not content_type:
            guessed, _ = mimetypes.guess_type(file_path)
            content_type = guessed or "application/octet-stream"
            if content_type.startswith("text/") or content_type in (
                "application/javascript",
                "application/json",
                "image/svg+xml",
            ):
                content_type = f"{content_type}; charset=utf-8"

        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header(
            "Cache-Control",
            "no-store" if no_store else "no-cache",
        )
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path in ("/editor", "/editor/"):
            self.send_file(EDITOR_HTML_FILE, "text/html; charset=utf-8", no_store=True)
            return

        if path == "/api/content":
            try:
                content = sync_content.load_content()
                git_state = get_git_state()
                self.send_json(
                    HTTPStatus.OK,
                    {
                        "ok": True,
                        "content": content,
                        "branch": git_state["branch"],
                        "hasChanges": git_state["hasChanges"],
                    },
                )
            except Exception as exc:
                self.send_json(
                    HTTPStatus.INTERNAL_SERVER_ERROR,
                    {"ok": False, "error": str(exc)},
                )
            return

        static_path = resolve_safe_static_path(path)
        if not static_path:
            self.send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Not found"})
            return

        no_store = static_path in (INDEX_FILE, CONTENT_FILE)
        self.send_file(static_path, no_store=no_store)

    def do_POST(self):  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/save":
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                self.send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Invalid Content-Length"})
                return

            if length <= 0 or length > 2_000_000:
                self.send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Invalid request body size"})
                return

            raw_body = self.rfile.read(length)
            try:
                payload = json.loads(raw_body.decode("utf-8"))
                content = payload.get("content") if isinstance(payload, dict) else None
                result = atomic_write_and_sync(content)
                self.send_json(HTTPStatus.OK, result)
            except ValueError as exc:
                self.send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            except Exception as exc:
                self.send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"ok": False, "error": str(exc)})
            return

        if path == "/api/revert":
            try:
                result = revert_to_git_head()
                self.send_json(HTTPStatus.OK, result)
            except Exception as exc:
                self.send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"ok": False, "error": str(exc)})
            return

        self.send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Unknown API endpoint"})


def pick_available_port(preferred_port: int, strict: bool) -> int:
    if strict:
        return preferred_port
    for port in range(preferred_port, preferred_port + 21):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(("127.0.0.1", port)) != 0:
                return port
    return preferred_port


def main() -> int:
    mimetypes.add_type("application/javascript", ".js")
    mimetypes.add_type("image/webp", ".webp")

    parser = argparse.ArgumentParser(description="Start the local morcbt split-screen content editor.")
    parser.add_argument("--port", type=int, default=None, help="Localhost port (default: 8765, auto-increments if busy)")
    parser.add_argument("--no-open", action="store_true", help="Do not automatically open the browser")
    args = parser.parse_args()

    strict_port = args.port is not None
    port = pick_available_port(args.port if args.port is not None else 8765, strict=strict_port)

    server = ThreadingHTTPServer(("127.0.0.1", port), EditorRequestHandler)
    editor_url = f"http://127.0.0.1:{port}/editor"

    print(f"morcbt Content Studio running at {editor_url}")
    print("Press Ctrl+C to stop.")
    sys.stdout.flush()

    if not args.no_open:
        threading.Timer(0.35, lambda: webbrowser.open(editor_url)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping Content Studio.")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
