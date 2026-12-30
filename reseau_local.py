#!/usr/bin/env python3
"""Panache en réseau local : sert le jeu et relie deux joueurs, sans Internet.

Sur un des PC : python3 reseau_local.py
Puis ouvrir l'adresse affichée dans le navigateur des DEUX PC, « En ligne », l'un crée le salon, l'autre entre le code.
"""
import base64, hashlib, json, mimetypes, socket, struct, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

RACINE = Path(__file__).resolve().parent
DOSSIERS, FICHIERS = ('js', 'fonts', 'vendor'), ('index.html', 'style.css')   # rien d'autre n'est visible sur le réseau
MAXI = 1 << 16
salons, verrou = {}, threading.Lock()


class Joueur:
    def __init__(self, sock):
        self.sock, self.autre, self.verrou = sock, None, threading.Lock()

    def envoie(self, texte, code=1):
        d = texte.encode() if isinstance(texte, str) else texte
        tete = bytes([0x80 | code]) + (bytes([len(d)]) if len(d) < 126 else b'\x7e' + struct.pack('>H', len(d)))
        try:
            with self.verrou:
                self.sock.sendall(tete + d)
        except OSError:
            pass


class Page(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, *a):
        pass

    def do_GET(self):
        u = urlparse(self.path)
        if u.path == '/salon':
            return self.salon(parse_qs(u.query))
        nom = unquote(u.path).lstrip('/') or 'index.html'
        f = (RACINE / nom).resolve()
        permis = f.is_file() and f.is_relative_to(RACINE) and (str(f.relative_to(RACINE)) in FICHIERS or f.relative_to(RACINE).parts[0] in DOSSIERS)
        if not permis:
            return self.send_error(404)
        d = f.read_bytes()
        if f.name == 'index.html':
            d = d.replace(b'<script src=', b'<script>window.PANACHE_LAN = true;</script>\n<script src=', 1)
        self.send_response(200)
        self.send_header('Content-Type', mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
        self.send_header('Content-Length', str(len(d)))
        self.send_header('Cache-Control', 'no-cache')
        self.end_headers()
        self.wfile.write(d)

    def salon(self, q):
        cle, origine = self.headers.get('Sec-WebSocket-Key'), self.headers.get('Origin', '')
        if not cle or urlparse(origine).netloc != self.headers.get('Host'):   # seulement depuis la page du jeu
            return self.send_error(400)
        self.close_connection = True
        self.send_response(101)
        self.send_header('Upgrade', 'websocket')
        self.send_header('Connection', 'Upgrade')
        self.send_header('Sec-WebSocket-Accept', base64.b64encode(hashlib.sha1((cle + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()).decode())
        self.end_headers()
        self.wfile.flush()
        self.connection.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        moi, code, hote = Joueur(self.connection), q.get('code', [''])[0][:20], q.get('role', [''])[0] == 'h'
        with verrou:
            if hote:
                erreur = 'unavailable-id' if code in salons or len(salons) > 50 else None
                if not erreur:
                    salons[code] = moi
            else:
                chef = salons.pop(code, None)
                erreur = None if chef else 'peer-unavailable'
                if chef:
                    moi.autre, chef.autre = chef, moi
        if erreur:
            moi.envoie(json.dumps({'_': 'erreur', 'e': erreur}))
            return moi.envoie(b'', 8)
        moi.envoie('{"_":"pret"}') if hote else [j.envoie('{"_":"ouvert"}') for j in (moi.autre, moi)]
        try:
            self.relaie(moi)
        except OSError:
            pass
        finally:
            with verrou:
                if salons.get(code) is moi:
                    del salons[code]
                autre, moi.autre = moi.autre, None
            if autre:
                autre.envoie(b'', 8)

    def lis(self, n):
        d = self.rfile.read(n)
        if len(d) < n:
            raise ConnectionError
        return d

    def relaie(self, moi):
        while True:
            a, b = self.lis(2)
            n = b & 127
            if n == 126:
                n = struct.unpack('>H', self.lis(2))[0]
            if n > MAXI or n == 127 or not b & 128:
                return
            m, d = self.lis(4), self.lis(n)
            d = bytes(x ^ m[i & 3] for i, x in enumerate(d))
            code = a & 15
            if code == 8:
                return
            if code == 9:
                moi.envoie(d[:125], 10)
            elif code == 1 and moi.autre:
                moi.autre.envoie(d)


def adresse():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('192.0.2.1', 9))   # n'envoie rien : demande seulement quelle carte réseau servirait
        return s.getsockname()[0]
    except OSError:
        return '127.0.0.1'
    finally:
        s.close()


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    mimetypes.add_type('text/javascript', '.js')
    serveur = ThreadingHTTPServer(('0.0.0.0', port), Page)
    serveur.daemon_threads = True
    print(f'\n  Panache en réseau local\n\n  Ouvre cette adresse sur les deux PC :  http://{adresse()}:{port}\n\n  Puis « En ligne » : l\'un crée le salon, l\'autre entre le code.\n  Laisse cette fenêtre ouverte. Ctrl + C pour arrêter.\n', flush=True)
    try:
        serveur.serve_forever()
    except KeyboardInterrupt:
        print()
