// Servidor da Vila Matema: entrega o jogo (pasta public/) e mantém as salas
// multijogador por WebSocket em /ws. Cada código de turma é uma sala.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { MAP_SRC, W, H, SOLID } from './public/mundo.js';

const PORT = Number(process.env.PORT) || 3000;
const MAX_POR_TURMA = Number(process.env.MAX_POR_TURMA) || 40;
const N_FRASES = 6;
const PUBLIC = fileURLToPath(new URL('./public/', import.meta.url));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

const mapa = MAP_SRC.map(r => (r + '.'.repeat(W)).slice(0, W));
export const andavel = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < W && y < H && !SOLID.includes(mapa[y][x]);

export const limpaNome = v => String(v ?? '').normalize('NFC').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12) || 'Aluno';
export const limpaTurma = v => String(v ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'geral';
const int = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d);
const DIRS = ['up', 'down', 'left', 'right'];

/** turma -> Map(id -> jogador) */
const salas = new Map();

function publico(j) {
  return { id: j.id, name: j.name, look: j.look, x: j.x, y: j.y, d: j.d, b: j.b };
}
function difunde(turma, msg, exceto) {
  const sala = salas.get(turma);
  if (!sala) return;
  const txt = JSON.stringify(msg);
  for (const j of sala.values()) if (j !== exceto && j.ws.readyState === 1) j.ws.send(txt);
}

async function serveEstatico(req, res) {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/' || path === '') path = '/index.html';
    if (path === '/saude') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
    const arq = normalize(join(PUBLIC, path));
    if (!arq.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
    const corpo = await readFile(arq);
    res.writeHead(200, { 'content-type': TIPOS[extname(arq)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(corpo);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Não encontrado');
  }
}

export function criaServidor() {
  const server = http.createServer(serveEstatico);
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 });

  wss.on('connection', ws => {
    let j = null;
    let janela = Date.now(), msgs = 0, ultimaFala = 0;
    ws.vivo = true;
    ws.on('pong', () => { ws.vivo = true; });

    ws.on('message', raw => {
      // limite simples: até 30 mensagens por segundo por conexão
      const agora = Date.now();
      if (agora - janela > 1000) { janela = agora; msgs = 0; }
      if (++msgs > 30) return;
      let m;
      try { m = JSON.parse(raw); } catch { return; }
      if (!m || typeof m !== 'object') return;

      if (m.t === 'hello' && !j) {
        const turma = limpaTurma(m.turma);
        if (!salas.has(turma)) salas.set(turma, new Map());
        const sala = salas.get(turma);
        if (sala.size >= MAX_POR_TURMA) { ws.send(JSON.stringify({ t: 'full' })); return ws.close(); }
        const look = m.look && typeof m.look === 'object' ? m.look : {};
        let x = int(m.x, 0, W - 1, 4), y = int(m.y, 0, H - 1, 5);
        if (!andavel(x, y)) { x = 4; y = 5; }
        j = { id: randomUUID().slice(0, 8), ws, turma, name: limpaNome(m.name),
              look: { s: int(look.s, 0, 3, 0), h: int(look.h, 0, 4, 0), c: int(look.c, 0, 4, 0) },
              x, y, d: DIRS.includes(m.d) ? m.d : 'down', b: m.b === 1 ? 1 : 0 };
        sala.set(j.id, j);
        ws.send(JSON.stringify({ t: 'welcome', id: j.id, turma, players: [...sala.values()].filter(o => o !== j).map(publico) }));
        difunde(turma, { t: 'join', p: publico(j) }, j);
        return;
      }
      if (!j) return;

      if (m.t === 'move') {
        const x = m.x, y = m.y, d = DIRS.includes(m.d) ? m.d : j.d;
        const passo = Math.abs(x - j.x) + Math.abs(y - j.y);
        if (passo > 1 || !andavel(x, y)) {
          // movimento impossível: devolve a posição que o servidor conhece
          return ws.send(JSON.stringify({ t: 'pos', x: j.x, y: j.y }));
        }
        j.x = x; j.y = y; j.d = d;
        difunde(j.turma, { t: 'move', p: { id: j.id, x, y, d } }, j);
      } else if (m.t === 'say') {
        const k = int(m.k, 0, N_FRASES - 1, -1);
        if (k < 0 || agora - ultimaFala < 1500) return;
        ultimaFala = agora;
        difunde(j.turma, { t: 'say', id: j.id, k }, j);
      } else if (m.t === 'badge') {
        j.b = m.b === 1 ? 1 : 0;
        difunde(j.turma, { t: 'badge', p: { id: j.id, b: j.b } }, j);
      }
    });

    ws.on('close', () => {
      if (!j) return;
      const sala = salas.get(j.turma);
      sala?.delete(j.id);
      if (sala && sala.size === 0) salas.delete(j.turma);
      else difunde(j.turma, { t: 'leave', id: j.id });
    });
  });

  // derruba conexões que pararam de responder
  const batida = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.vivo) { ws.terminate(); continue; }
      ws.vivo = false; ws.ping();
    }
  }, 30000);
  server.on('close', () => clearInterval(batida));
  return server;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
  criaServidor().listen(PORT, () => console.log(`Vila Matema em http://localhost:${PORT}`));
}
