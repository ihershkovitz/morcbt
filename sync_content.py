#!/usr/bin/env python3
"""
=======================================================================
morcbt Content Synchronization Script
=======================================================================
Reads text data from `content.js` and updates `index.html` so that:
1. Googlebot, crawlers, and search engines index the latest baked HTML.
2. WhatsApp, iMessage, and social links display accurate rich previews.
3. Users get zero layout-shift, instant page loads.

Usage:
    python3 sync_content.py
=======================================================================
"""

import json
import os
import re
import subprocess
import sys
import urllib.parse
from html import escape

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
CONTENT_FILE = os.path.join(ROOT_DIR, "content.js")
HTML_FILE = os.path.join(ROOT_DIR, "index.html")


def load_content():
    """Loads SITE_CONTENT from content.js using Node.js or fallback parser."""
    try:
        cmd = ["node", "-e", "console.log(JSON.stringify(require('./content.js')));"]
        res = subprocess.run(cmd, cwd=ROOT_DIR, capture_output=True, text=True, check=True)
        return json.loads(res.stdout)
    except Exception as e:
        print(f"[!] Node.js runner not available or failed ({e}). Attempting fallback parser...")
        with open(CONTENT_FILE, "r", encoding="utf-8") as f:
            raw = f.read()
        
        # Remove single-line comments // ...
        cleaned = re.sub(r"//.*$", "", raw, flags=re.MULTILINE)
        # Remove multi-line comments /* ... */
        cleaned = re.sub(r"/\*[\s\S]*?\*/", "", cleaned)
        # Extract the object between `const SITE_CONTENT =` and the closing export
        match = re.search(r"const\s+SITE_CONTENT\s*=\s*(\{[\s\S]+\});", cleaned)
        if not match:
            raise RuntimeError("Could not find SITE_CONTENT in content.js")
        obj_str = match.group(1).strip()
        # Remove trailing commas before } or ]
        obj_str = re.sub(r",\s*([\}\]])", r"\1", obj_str)
        return json.loads(obj_str)


def get_nested(data, key_path):
    """Retrieves nested dictionary or list value using dot notation (e.g. 'specialtiesSection.items.0.title')."""
    tokens = key_path.split(".")
    current = data
    for token in tokens:
        if isinstance(current, list):
            try:
                idx = int(token)
                current = current[idx]
            except (ValueError, IndexError):
                return None
        elif isinstance(current, dict):
            if token in current:
                current = current[token]
            else:
                return None
        else:
            return None
    return current


def sync_html():
    if not os.path.exists(CONTENT_FILE):
        print(f"[X] Error: {CONTENT_FILE} not found.")
        sys.exit(1)
    if not os.path.exists(HTML_FILE):
        print(f"[X] Error: {HTML_FILE} not found.")
        sys.exit(1)

    content = load_content()
    with open(HTML_FILE, "r", encoding="utf-8") as f:
        html = f.read()

    sync_counts = {
        "text": 0,
        "html": 0,
        "meta": 0,
        "placeholders": 0,
        "attrs": 0,
        "wa_links": 0,
        "phone_links": 0,
        "email_links": 0
    }

    # 1. Update <meta ... data-content-meta="KEY" ...> content="..."
    def replace_meta(match):
        full_tag = match.group(0)
        key_path = match.group("key")
        val = get_nested(content, key_path)
        if val is None:
            return full_tag
        sync_counts["meta"] += 1
        updated = re.sub(r'content=(["\'])(.*?)\1', f'content="{escape(str(val), quote=True)}"', full_tag)
        return updated

    html = re.sub(r'<meta\b[^>]*\bdata-content-meta="(?P<key>[^"]+)"[^>]*>', replace_meta, html)

    # 2. Update element texts: <tag ... data-content="KEY" ...>OLD</tag>
    # Uses named regex groups to guarantee exact replacement without affecting surrounding markup.
    pattern_text = r'(?P<opening><(?P<tag>[a-zA-Z0-9\-]+)\b[^>]*?\bdata-content="(?P<key>[^"]+)"[^>]*?>)(?P<inner>[\s\S]*?)(?P<closing></(?P=tag)>)'

    def replace_text_node(match):
        key = match.group("key")
        val = get_nested(content, key)
        if val is None:
            return match.group(0)
        sync_counts["text"] += 1
        return f"{match.group('opening')}{escape(str(val), quote=False)}{match.group('closing')}"

    html = re.sub(pattern_text, replace_text_node, html)

    # 3. Update element raw HTML: <tag ... data-content-html="KEY" ...>OLD</tag>
    pattern_html = r'(?P<opening><(?P<tag>[a-zA-Z0-9\-]+)\b[^>]*?\bdata-content-html="(?P<key>[^"]+)"[^>]*?>)(?P<inner>[\s\S]*?)(?P<closing></(?P=tag)>)'

    def replace_html_node(match):
        key = match.group("key")
        val = get_nested(content, key)
        if val is None:
            return match.group(0)
        sync_counts["html"] += 1
        return f"{match.group('opening')}{str(val)}{match.group('closing')}"

    html = re.sub(pattern_html, replace_html_node, html)

    # 4. Update dynamic WhatsApp links: elements with data-content-wa
    phone_digits = re.sub(r"\D", "", content.get("contact", {}).get("phoneRaw", "972523367127"))
    wa_msg = content.get("contact", {}).get("whatsappGreeting", "")
    wa_encoded = urllib.parse.quote(wa_msg)
    wa_url = f"https://wa.me/{phone_digits}?text={wa_encoded}"

    def replace_wa_link(match):
        full_tag = match.group(0)
        sync_counts["wa_links"] += 1
        return re.sub(r'href=(["\'])(.*?)\1', f'href="{wa_url}"', full_tag)

    html = re.sub(r'<a\b[^>]*\bdata-content-wa\b[^>]*>', replace_wa_link, html)

    # 5. Update phone links: elements with data-content-phone
    phone_raw = content.get("contact", {}).get("phoneRaw", "+972523367127")

    def replace_phone_link(match):
        full_tag = match.group(0)
        sync_counts["phone_links"] += 1
        return re.sub(r'href=(["\'])(.*?)\1', f'href="tel:{phone_raw}"', full_tag)

    html = re.sub(r'<a\b[^>]*\bdata-content-phone\b[^>]*>', replace_phone_link, html)

    # 6. Update email links: elements with data-content-email
    email_addr = content.get("contact", {}).get("email", "mor.hershkovitz.cbt@gmail.com")

    def replace_email_link(match):
        full_tag = match.group(0)
        sync_counts["email_links"] += 1
        return re.sub(r'href=(["\'])(.*?)\1', f'href="mailto:{email_addr}"', full_tag)

    html = re.sub(r'<a\b[^>]*\bdata-content-email\b[^>]*>', replace_email_link, html)

    # 7. Update form placeholders: elements with data-content-placeholder="KEY"
    def replace_placeholder(match):
        full_tag = match.group(0)
        key_path = match.group("key")
        val = get_nested(content, key_path)
        if val is None:
            return full_tag
        sync_counts["placeholders"] += 1
        escaped = escape(str(val), quote=True)
        if re.search(r'(?<![\w-])placeholder=(["\'])(.*?)\1', full_tag):
            return re.sub(r'(?<![\w-])placeholder=(["\'])(.*?)\1', f'placeholder="{escaped}"', full_tag)
        return full_tag[:-1] + f' placeholder="{escaped}">'

    html = re.sub(r'<(?:input|textarea)\b[^>]*\bdata-content-placeholder="(?P<key>[^"]+)"[^>]*>', replace_placeholder, html)

    # 8. Update age chip data-age-range attribute: buttons with data-content-age="KEY"
    def replace_age_attr(match):
        full_tag = match.group(0)
        key_path = match.group("key")
        val = get_nested(content, key_path)
        if val is None:
            return full_tag
        sync_counts["attrs"] += 1
        escaped = escape(str(val), quote=True)
        return re.sub(r'data-age-range=(["\'])(.*?)\1', f'data-age-range="{escaped}"', full_tag)

    html = re.sub(r'<button\b[^>]*\bdata-content-age="(?P<key>[^"]+)"[^>]*>', replace_age_attr, html)

    # Write back updated HTML
    with open(HTML_FILE, "w", encoding="utf-8") as f:
        f.write(html)

    print("=" * 60)
    print(" [✓] morcbt Content Sync Completed Successfully!")
    print("=" * 60)
    print(f" • Text elements synchronized:  {sync_counts['text']}")
    print(f" • HTML blocks synchronized:   {sync_counts['html']}")
    print(f" • Meta & SEO tags updated:    {sync_counts['meta']}")
    print(f" • Placeholders updated:       {sync_counts['placeholders']}")
    print(f" • Attributes synchronized:    {sync_counts['attrs']}")
    print(f" • WhatsApp links updated:     {sync_counts['wa_links']}")
    print(f" • Phone links updated:        {sync_counts['phone_links']}")
    print(f" • Email links updated:        {sync_counts['email_links']}")
    print("=" * 60)
    print(" index.html is 100% in sync with content.js!")
    print("=" * 60)


if __name__ == "__main__":
    sync_html()
