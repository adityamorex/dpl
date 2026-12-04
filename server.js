// Local server: serves ./public and relays friend rooms over WebSocket.
// Same /ws protocol as worker.js (Cloudflare). Run: npm install && npm start
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { WebSocketServer } = require('ws');

const PUB = path.join(__dirname, 'public');
const PORT = +process.env.PORT || 8080;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(PUB, p));
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

const rooms = new Map();
const wss = new WebSocketServer({ noServer: true });
server.on('upgrade', (req, sock, head) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname !== '/ws') return sock.destroy();
  wss.handleUpgrade(req, sock, head, ws => join(ws, u.searchParams));
});

const send = (ws, o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };

function join(ws, q) {
  const code = (q.get('room') || '').toUpperCase(), role = q.get('role');
  if (!/^[A-Z]{4}$/.test(code) || !['host', 'guest'].includes(role)) { send(ws, { t: 'err', m: 'bad' }); return ws.close(); }
  let r = rooms.get(code);
  if (role === 'host') {
    if (r && r.host) { send(ws, { t: 'err', m: 'taken' }); return ws.close(); }
    r = r || { host: null, guest: null }; r.host = ws; rooms.set(code, r);
  } else {
    if (!r || !r.host) { send(ws, { t: 'err', m: 'noroom' }); return ws.close(); }
    if (r.guest) { send(ws, { t: 'err', m: 'full' }); return ws.close(); }
    r.guest = ws;
  }
  send(ws, { t: 'ok' });
  const n = (r.host ? 1 : 0) + (r.guest ? 1 : 0);
  send(r.host, { t: 'peer', n }); send(r.guest, { t: 'peer', n });
  ws.on('message', d => { const other = role === 'host' ? r.guest : r.host; if (other && other.readyState === 1) other.send(d.toString()); });
  ws.on('close', () => {
    if (r[role] === ws) r[role] = null;
    send(role === 'host' ? r.guest : r.host, { t: 'peer', n: 1, left: role });
    if (!r.host && !r.guest) rooms.delete(code);
  });
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Dhulai Premier League running:`);
  console.log(`  this computer:  http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) console.log(`  phones on Wi-Fi: http://${a.address}:${PORT}`);
});
