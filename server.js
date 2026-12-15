// Servidor da Vila Matema: entrega o jogo (pasta public/), cuida da entrada
// dos alunos por turma e código, guarda o progresso e mantém as salas
// multijogador por WebSocket em /ws. Cada turma é uma sala.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { MAPAS, SOLID, PORTAIS, limpaLook, limpaFl, mesmoNivel, podeEntrar, mapaInicial } from './public/mundo.js';
import { TURMAS, turmaValida } from './dados/turmas.js';
import { criaArmazem } from './dados/armazem.js';

const MAX_POR_TURMA = Number(process.env.MAX_POR_TURMA) || 40;
const N_FRASES = 6;
const PUBLIC = fileURLToPath(new URL('./public/', import.meta.url));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg' };

const mapas = Object.fromEntries(Object.entries(MAPAS).map(([k, m]) => [k, { ...m, src: m.src.map(r => (r + '.'.repeat(m.w)).slice(0, m.w)) }]));
export const andavel = (x, y, m = 'vila') => {
  const M = mapas[m];
  return !!M && Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < M.w && y < M.h && !SOLID.includes(M.src[y][x]);
};
export const limpaNome = v => String(v ?? '').normalize('NFC').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
// Nome curto mostrado em cima do personagem: inteiro se couber, senão primeiro nome + inicial.
export const apelido = n => { if (n.length <= 16) return n; const p = n.split(' '); return p.length > 1 ? `${p[0].slice(0, 13)} ${p[p.length - 1][0]}.` : n.slice(0, 16); };
const int = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d);
const DIRS = ['up', 'down', 'left', 'right'];

// Só o que o jogo usa, dentro dos limites.
// Com a turma, quem não pode estar no mapa salvo volta para a vila,
// e quem ainda não tem mapa começa no mapa inicial da turma.
export function limpaPerfil(p, turma) {
  p = p && typeof p === 'object' ? p : {};
  let m = Object.hasOwn(MAPAS, p.m) ? p.m : turma !== undefined ? mapaInicial(turma) : 'vila';
  if (turma !== undefined && !podeEntrar(m, turma)) { m = 'vila'; p = { ...p, x: undefined, y: undefined }; }
  const M = MAPAS[m];
  let x = int(p.x, 0, M.w - 1, M.start.x), y = int(p.y, 0, M.h - 1, M.start.y);
  if (!andavel(x, y, m)) { x = M.start.x; y = M.start.y; }
  return {
    look: limpaLook(p.look),
    owl: p.owl === true, chest: p.chest === true, intro: p.intro === true,
    cert: int(p.cert, 0, 1e6, 0), tent: int(p.tent, 0, 1e6, 0),
    m, x, y, d: DIRS.includes(p.d) ? p.d : 'down',
    fl: limpaFl(p.fl),
  };
}

// Fichas de acesso assinadas: sobrevivem a reinícios do servidor.
const SEGREDO = process.env.SEGREDO || randomBytes(32).toString('hex');
const assina = s => createHmac('sha256', SEGREDO).update(s).digest('base64url');
export function criaFicha(id, dias = 120) {
  const base = `${id}.${Date.now() + dias * 864e5}`;
  return `${base}.${assina(base)}`;
}
export function leFicha(f) {
  const [id, exp, sig] = String(f ?? '').split('.');
  if (!id || !exp || !sig) return null;
  const certo = Buffer.from(assina(`${id}.${exp}`)), dado = Buffer.from(sig);
  if (certo.length !== dado.length || !timingSafeEqual(certo, dado) || Number(exp) < Date.now()) return null;
  return id;
}

const responde = (res, status, corpo) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(corpo));
};
async function leCorpo(req, limite = 20000) {
  let t = '';
  for await (const c of req) { t += c; if (t.length > limite) throw new Error('grande'); }
  try { return JSON.parse(t || '{}'); } catch { return {}; }
}

async function serveEstatico(req, res, path) {
  try {
    if (path === '/' || path === '') path = '/index.html';
    if (path === '/professor') path = '/professor.html';
    const arq = normalize(join(PUBLIC, decodeURIComponent(path)));
    if (!arq.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
    const corpo = await readFile(arq);
    res.writeHead(200, { 'content-type': TIPOS[extname(arq)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(corpo);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Não encontrado');
  }
}

export async function criaServidor({ armazem, senhaProfessor = process.env.ADMIN_SENHA } = {}) {
  armazem ??= await criaArmazem();
  await armazem.semear();
  const salas = new Map(); // turma -> Map(id -> jogador)
  const tentativas = new Map(); // ip -> {n, desde}

  const ipDe = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  function muitasTentativas(ip) {
    const agora = Date.now(), t = tentativas.get(ip);
    if (!t || agora - t.desde > 60000) { tentativas.set(ip, { n: 1, desde: agora }); return false; }
    return ++t.n > 15;
  }
  const professorOk = req => {
    if (!senhaProfessor) return false;
    const a = Buffer.from(String(req.headers['x-senha'] ?? '')), b = Buffer.from(senhaProfessor);
    return a.length === b.length && timingSafeEqual(a, b);
  };

  async function api(req, res, path) {
    const m = req.method;
    if (path === '/api/turmas' && m === 'GET') return responde(res, 200, TURMAS);
    let r = path.match(/^\/api\/turmas\/([a-z0-9-]+)\/alunos$/);
    if (r && m === 'GET') {
      if (!turmaValida(r[1])) return responde(res, 404, { erro: 'Turma não encontrada' });
      return responde(res, 200, await armazem.nomesDaTurma(r[1]));
    }
    if (path === '/api/entrar' && m === 'POST') {
      if (muitasTentativas(ipDe(req))) return responde(res, 429, { erro: 'Muitas tentativas. Espere um minuto.' });
      const b = await leCorpo(req);
      const a = await armazem.entrar(b.aluno, b.codigo);
      if (!a) return responde(res, 401, { erro: 'Código incorreto. Confira com seu professor.' });
      return responde(res, 200, { ficha: criaFicha(a.id), aluno: { id: a.id, nome: a.nome, turma: a.turma }, perfil: a.perfil && Object.keys(a.perfil).length ? limpaPerfil(a.perfil, a.turma) : null });
    }
    if (path === '/api/eu' && m === 'POST') {
      const b = await leCorpo(req);
      const id = leFicha(b.ficha), a = id && await armazem.aluno(id);
      if (!a) return responde(res, 401, { erro: 'Entre de novo.' });
      return responde(res, 200, { aluno: { id: a.id, nome: a.nome, turma: a.turma }, perfil: a.perfil && Object.keys(a.perfil).length ? limpaPerfil(a.perfil, a.turma) : null });
    }
    if (path === '/api/perfil' && m === 'POST') {
      const b = await leCorpo(req);
      const id = leFicha(b.ficha), a = id && await armazem.aluno(id);
      if (!a) return responde(res, 401, { erro: 'Entre de novo.' });
      await armazem.salvarPerfil(id, limpaPerfil(b.perfil, a.turma));
      return responde(res, 200, { ok: true });
    }
    // Página do professor
    if (path.startsWith('/api/professor/')) {
      if (!senhaProfessor) return responde(res, 503, { erro: 'Defina ADMIN_SENHA no servidor para usar esta página.' });
      if (muitasTentativas('prof:' + ipDe(req)) && !professorOk(req)) return responde(res, 429, { erro: 'Muitas tentativas. Espere um minuto.' });
      if (!professorOk(req)) return responde(res, 401, { erro: 'Senha incorreta.' });
      r = path.match(/^\/api\/professor\/turmas\/([a-z0-9-]+)$/);
      if (r && turmaValida(r[1])) {
        if (m === 'GET') return responde(res, 200, await armazem.comCodigos(r[1]));
        if (m === 'PUT') {
          const b = await leCorpo(req, 200000);
          const nomes = (Array.isArray(b.nomes) ? b.nomes : []).map(limpaNome).filter(Boolean).slice(0, 80);
          return responde(res, 200, await armazem.definirTurma(r[1], nomes));
        }
      }
      r = path.match(/^\/api\/professor\/alunos\/([a-z0-9-]+)\/codigo$/);
      if (r && m === 'POST') return responde(res, 200, { codigo: await armazem.novoCodigo(r[1]) });
      return responde(res, 404, { erro: 'Não encontrado' });
    }
    return responde(res, 404, { erro: 'Não encontrado' });
  }

  const server = http.createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    if (path === '/saude') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
    if (path.startsWith('/api/')) {
      try { return await api(req, res, path); }
      catch (e) { console.error(e); return responde(res, 500, { erro: 'Erro no servidor' }); }
    }
    return serveEstatico(req, res, path);
  });

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 1024 });
  const publico = j => ({ id: j.id, name: j.name, look: j.look, m: j.m, x: j.x, y: j.y, d: j.d, b: j.b });
  function difunde(turma, msg, exceto) {
    const sala = salas.get(turma);
    if (!sala) return;
    const txt = JSON.stringify(msg);
    for (const j of sala.values()) if (j !== exceto && j.ws.readyState === 1) j.ws.send(txt);
  }

  wss.on('connection', ws => {
    let j = null;
    let janela = Date.now(), msgs = 0, ultimaFala = 0;
    ws.vivo = true;
    ws.on('pong', () => { ws.vivo = true; });

    ws.on('message', async raw => {
      const agora = Date.now();
      if (agora - janela > 1000) { janela = agora; msgs = 0; }
      if (++msgs > 30) return;
      let m;
      try { m = JSON.parse(raw); } catch { return; }
      if (!m || typeof m !== 'object') return;

      if (m.t === 'hello' && !j) {
        const id = leFicha(m.ficha);
        const a = id && await armazem.aluno(id);
        if (!a) { ws.send(JSON.stringify({ t: 'auth' })); return ws.close(); }
        if (!salas.has(a.turma)) salas.set(a.turma, new Map());
        const sala = salas.get(a.turma);
        sala.get(a.id)?.ws.close(); // mesma pessoa em outra aba: fica a mais nova
        if (sala.size >= MAX_POR_TURMA && !sala.has(a.id)) { ws.send(JSON.stringify({ t: 'full' })); return ws.close(); }
        const p = limpaPerfil({ ...a.perfil, look: m.look, m: m.m, x: m.x, y: m.y, d: m.d }, a.turma);
        j = { id: a.id, ws, turma: a.turma, name: apelido(a.nome), look: p.look, m: p.m, x: p.x, y: p.y, d: p.d, b: m.b === 1 ? 1 : 0 };
        sala.set(j.id, j);
        ws.send(JSON.stringify({ t: 'welcome', id: j.id, turma: a.turma, players: [...sala.values()].filter(o => o !== j).map(publico) }));
        difunde(a.turma, { t: 'join', p: publico(j) }, j);
        return;
      }
      if (!j) return;

      if (m.t === 'move') {
        const x = m.x, y = m.y, d = DIRS.includes(m.d) ? m.d : j.d;
        const mapa = m.m === undefined ? j.m : m.m;
        const recusa = () => ws.send(JSON.stringify({ t: 'pos', m: j.m, x: j.x, y: j.y }));
        if (mapa !== j.m) {
          // Troca de mapa só pela passagem em que a pessoa está, chegando no lugar certo.
          const pt = PORTAIS.find(q => q.de === j.m && q.para === mapa && q.x === j.x && q.y === j.y);
          if (!pt || x !== pt.px || y !== pt.py || !podeEntrar(mapa, j.turma)) return recusa();
          j.m = mapa;
        } else {
          const passo = Math.abs(x - j.x) + Math.abs(y - j.y);
          if (passo > 1 || !andavel(x, y, j.m) || !mesmoNivel(j.m, j.x, j.y, x, y)) return recusa();
        }
        j.x = x; j.y = y; j.d = d;
        difunde(j.turma, { t: 'move', p: { id: j.id, m: j.m, x, y, d } }, j);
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
      if (sala?.get(j.id) !== j) return;
      sala.delete(j.id);
      if (sala.size === 0) salas.delete(j.turma);
      else difunde(j.turma, { t: 'leave', id: j.id });
    });
  });

  const batida = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.vivo) { ws.terminate(); continue; }
      ws.vivo = false; ws.ping();
    }
  }, 30000);
  server.on('close', () => { clearInterval(batida); armazem.fechar().catch(() => {}); });
  server.armazem = armazem;
  return server;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
  const PORT = Number(process.env.PORT) || 3000;
  const server = await criaServidor();
  if (!process.env.SEGREDO) console.warn('Aviso: defina SEGREDO para que os alunos não precisem entrar de novo a cada reinício.');
  server.listen(PORT, () => console.log(`Vila Matema em http://localhost:${PORT} (dados: ${server.armazem.tipo})`));
}
