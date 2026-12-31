import http.server, json, os, socketserver, urllib.parse

DIST = os.path.abspath("dist")
PROTECTED = ("/practice", "/mock", "/drill", "/review", "/history", "/analytics", "/rooms", "/session")

class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        parsed = urllib.parse.urlparse(path).path
        rel = parsed.lstrip("/")
        full = os.path.join(DIST, rel)
        if rel and os.path.isfile(full):
            return full
        return os.path.join(DIST, "index.html")

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        p = parsed.path
        if p == "/api/news":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "public, s-maxage=10800, stale-while-revalidate=3600")
            self.end_headers()
            body = json.dumps({
                "checkedAt": "2026-12-31T14:45:00+08:00",
                "items": [
                    {"id": "1", "agency": "cse", "title": "CSC Examination Advisory — Sample Notice", "url": "https://csc.gov.ph/", "sourceDomain": "csc.gov.ph", "publishedAt": "2026-12-28", "relevant": True},
                    {"id": "2", "agency": "dict", "title": "DICT ICT Proficiency Exam Schedule — Sample Notice", "url": "https://dict.gov.ph/", "sourceDomain": "dict.gov.ph", "publishedAt": "2026-12-27", "relevant": True}
                ],
                "sources": [
                    {"id": "csc", "agency": "cse", "name": "CSC official domain (csc.gov.ph)", "state": "ok", "count": 1, "detail": "ok"},
                    {"id": "dict", "agency": "dict", "name": "DICT official domain (dict.gov.ph)", "state": "ok", "count": 1, "detail": "ok"}
                ]
            }).encode()
            self.wfile.write(body)
            return
        if any(p == pre or p.startswith(pre + "/") for pre in PROTECTED):
            cookie = self.headers.get("Cookie", "")
            if "kaya-sb-access-token=" not in cookie:
                nxt = urllib.parse.quote(p + (("?" + parsed.query) if parsed.query else ""), safe="")
                self.send_response(307)
                self.send_header("Location", f"/account?next={nxt}")
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                return
        super().do_GET()

    def log_message(self, format, *args):
        pass

if __name__ == "__main__":
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", 4173), Handler) as httpd:
        print("Serving dist on http://127.0.0.1:4173", flush=True)
        httpd.serve_forever()
