"""Start the self-contained field guide on localhost. No downloads required."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
from urllib.parse import urlsplit

DIST = Path(__file__).resolve().parent/'frontend'/'dist'


class Guide(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DIST), **kwargs)

    def do_GET(self):
        if urlsplit(self.path).path in ('/app','/app/'):
            self.path = '/index.html'
        super().do_GET()

    def do_POST(self):
        self.send_error(503, 'Local browser baseline')


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv)>1 else 8100
    if not (DIST/'index.html').is_file():
        sys.exit('Build the frontend with npm run build --prefix frontend first.')
    if '--full' in sys.argv:
        # Optional, for an offline workstation with the Python stack installed.
        import uvicorn
        from fastapi.responses import FileResponse
        from fastapi.staticfiles import StaticFiles
        from api.index import app

        @app.get('/app')
        @app.get('/app/')
        def dashboard():
            return FileResponse(DIST/'index.html')

        app.mount('/', StaticFiles(directory=DIST,html=True))
        uvicorn.run(app,host='127.0.0.1',port=port)
    else:
        print(f'Open http://127.0.0.1:{port}/ in a browser. Press Ctrl+C to stop.', flush=True)
        ThreadingHTTPServer(('127.0.0.1',port),Guide).serve_forever()
