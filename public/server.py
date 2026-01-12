import http.server
import json
import os

# --- CONFIGURATION ---
# Change this to your shared network path (e.g., "Z:/data.json" or "//Server/Share/data.json")
SHARED_DATA_PATH = "shared_data.json" 
PORT = 8000

class MyHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/api/data':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.end_headers()
            if os.path.exists(SHARED_DATA_PATH):
                with open(SHARED_DATA_PATH, 'r') as f:
                    self.wfile.write(f.read().encode())
            else:
                self.wfile.write(b"[]")
        else:
            return http.server.SimpleHTTPRequestHandler.do_GET(self)

    def do_POST(self):
        if self.path == '/api/data':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            with open(SHARED_DATA_PATH, 'w') as f:
                f.write(post_data.decode())
            
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b'{"status":"success"}')

print(f"Server started at http://localhost:{PORT}")
http.server.HTTPServer(('0.0.0.0', PORT), MyHandler).serve_forever()