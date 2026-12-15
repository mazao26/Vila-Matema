import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { criaServidor, limpaNome, andavel, apelido, criaFicha, leFicha, limpaPerfil } from '../server.js';
import { criaArmazem } from '../dados/armazem.js';
import { limpaLook, LOOK_N, mesmoNivel, altura, mapaInicial, MAPAS } from '../public/mundo.js';

let server, base, wsUrl;
before(async () => {
  const armazem = await criaArmazem({ url: '', arquivo: '' });
  server = await criaServidor({ armazem, senhaProfessor: 'segredo-prof' });
  await new Promise(r => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
  wsUrl = base.replace('http', 'ws') + '/ws';
});
after(() => new Promise(r => { server.closeAllConnections?.(); server.close(r); }));

const post = (p, b, h = {}) => fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) }).then(async r => ({ status: r.status, data: await r.json() }));
const get = (p, h = {}) => fetch(base + p, { headers: h }).then(async r => ({ status: r.status, data: await r.json() }));
const prof = { 'x-senha': 'segredo-prof' };

async function entra(turma, i = 0) {
  const lista = (await get(`/api/professor/turmas/${turma}`, prof)).data;
  const a = lista[i];
  const r = await post('/api/entrar', { aluno: a.id, codigo: a.codigo });
  assert.equal(r.status, 200);
  return { ...r.data, codigo: a.codigo };
}

function cliente(hello) {
  const ws = new WebSocket(wsUrl);
  const fila = [], espera = [];
  ws.on('message', d => { const m = JSON.parse(d); const w = espera.findIndex(e => e.t === m.t); if (w >= 0) espera.splice(w, 1)[0].r(m); else fila.push(m); });
  const proxima = t => new Promise((r, rej) => {
    const i = fila.findIndex(m => m.t === t); if (i >= 0) return r(fila.splice(i, 1)[0]);
    espera.push({ t, r }); setTimeout(() => rej(new Error('sem ' + t)), 2000);
  });
  ws.on('open', () => ws.send(JSON.stringify({ t: 'hello', ...hello })));
  return { ws, proxima, envia: o => ws.send(JSON.stringify(o)) };
}

test('utilitários', () => {
  assert.equal(limpaNome('  <b>Ana</b>  Clara '), 'bAna/b Clara');
  assert.equal(apelido('Maria Eduarda dos Santos'), 'Maria S.');
  assert.equal(apelido('Ana Clara'), 'Ana Clara');
  assert.equal(andavel(4, 5), true);
  assert.equal(andavel(0, 0), false);
  assert.equal(leFicha(criaFicha('abc')), 'abc');
  assert.equal(leFicha(criaFicha('abc') + 'x'), null);
  assert.equal(leFicha('abc.' + (Date.now() + 1e6) + '.falsa'), null);
});

test('turmas e lista de alunos (sem códigos)', async () => {
  const t = await get('/api/turmas');
  assert.deepEqual(t.data.map(x => x.nome), ['F6 Amarela', 'F6 Azul', 'F6 Vermelha', 'Sala dos professores']);
  const l = await get('/api/turmas/f6-azul/alunos');
  assert.ok(l.data.length > 0);
  assert.equal(l.data[0].codigo, undefined);
  assert.equal((await get('/api/turmas/inventada/alunos')).status, 404);
});

test('avatar: limites e avatar antigo', () => {
  assert.deepEqual(limpaLook({ a: 7 }), { a: 7, p: 0, cc: 0, rc: 0, h: 0, o: 0 });
  assert.deepEqual(limpaLook(null), { a: 0, p: 0, cc: 0, rc: 0, h: 0, o: 0 });
  const l = limpaLook({ a: 3, p: 99, cc: -1, h: 2.5, o: '1', x: 3 });
  assert.equal(l.a, 3);
  assert.deepEqual(Object.keys(l), Object.keys(LOOK_N));
  for (const [k, n] of Object.entries(LOOK_N)) assert.ok(l[k] >= 0 && l[k] < n, k);
});

test('entrada com código e progresso salvo', async () => {
  const lista = (await get('/api/professor/turmas/f6-azul', prof)).data;
  assert.equal((await post('/api/entrar', { aluno: lista[0].id, codigo: 'errado' })).status, 401);
  const e = await entra('f6-azul');
  assert.equal(e.perfil, null);
  const look = { a: 6, p: 3, cc: 6, rc: 5, h: 4, o: 2 };
  const perfil = { look, owl: true, chest: false, intro: true, cert: 3, tent: 5, x: 9, y: 10, d: 'right', extra: 'ignorado' };
  assert.equal((await post('/api/perfil', { ficha: e.ficha, perfil })).status, 200);
  const eu = await post('/api/eu', { ficha: e.ficha });
  assert.deepEqual(eu.data.perfil, { look, owl: true, chest: false, intro: true, cert: 3, tent: 5, m: 'vila', x: 9, y: 10, d: 'right', fl: { e: 0, m: 0, h: 0 } });
  // progresso na floresta
  await post('/api/perfil', { ficha: e.ficha, perfil: { ...perfil, m: 'floresta', x: 20, y: 25, fl: { e: 4, m: 7, h: 8, x: 1 } } });
  const fl = (await post('/api/eu', { ficha: e.ficha })).data.perfil;
  assert.deepEqual([fl.m, fl.x, fl.y, fl.fl], ['floresta', 20, 25, { e: 4, m: 7, h: 8 }]);
  await post('/api/perfil', { ficha: e.ficha, perfil: { ...perfil, m: 'lua', fl: { e: 99, m: -1, h: 'x' } } });
  const lixo = (await post('/api/eu', { ficha: e.ficha })).data.perfil;
  assert.deepEqual([lixo.m, lixo.fl], ['vila', { e: 0, m: 0, h: 0 }]);
  assert.equal((await post('/api/perfil', { ficha: 'falsa', perfil })).status, 401);
  // posição dentro de parede volta para o início
  await post('/api/perfil', { ficha: e.ficha, perfil: { ...perfil, x: 0, y: 0 } });
  assert.deepEqual([(await post('/api/eu', { ficha: e.ficha })).data.perfil.x], [14]);
});

test('página do professor: senha, lista e novo código', async () => {
  assert.equal((await get('/api/professor/turmas/f6-amarela', { 'x-senha': 'errada' })).status, 401);
  const antes = (await get('/api/professor/turmas/f6-amarela', prof)).data;
  const fica = antes[0];
  const r = await fetch(base + '/api/professor/turmas/f6-amarela', { method: 'PUT', headers: { 'content-type': 'application/json', ...prof }, body: JSON.stringify({ nomes: [fica.nome, 'Nova Aluna', 'Nova Aluna', ''] }) }).then(r => r.json());
  assert.deepEqual(r.map(a => a.nome).sort(), [fica.nome, 'Nova Aluna'].sort());
  assert.equal(r.find(a => a.nome === fica.nome).codigo, fica.codigo);
  const c = await post(`/api/professor/alunos/${fica.id}/codigo`, {}, prof);
  assert.match(c.data.codigo, /^[a-z-]+\d\d$/);
});

test('alunos da mesma turma se veem; de outra turma não', async () => {
  const a1 = await entra('f6-vermelha', 0), a2 = await entra('f6-vermelha', 1), b1 = await entra('f6-azul', 1);
  const a = cliente({ ficha: a1.ficha, x: 4, y: 5 });
  assert.equal((await a.proxima('welcome')).players.length, 0);
  const b = cliente({ ficha: a2.ficha, x: 4, y: 5 });
  const wb = await b.proxima('welcome');
  assert.deepEqual(wb.players.map(p => p.name), [a1.aluno.nome]);
  assert.equal((await a.proxima('join')).p.name, a2.aluno.nome);
  const c = cliente({ ficha: b1.ficha });
  assert.equal((await c.proxima('welcome')).players.length, 0);

  b.envia({ t: 'move', x: 4, y: 6, d: 'down' });
  assert.deepEqual(((m) => [m.p.x, m.p.y])(await a.proxima('move')), [4, 6]);
  b.envia({ t: 'move', x: 20, y: 10, d: 'right' });
  assert.deepEqual(await b.proxima('pos'), { t: 'pos', m: 'vila', x: 4, y: 6 });
  // troca de mapa só pela passagem do portão √
  b.envia({ t: 'move', m: 'floresta', x: 20, y: 25, d: 'up' });
  assert.deepEqual(await b.proxima('pos'), { t: 'pos', m: 'vila', x: 4, y: 6 });
  b.envia({ t: 'say', k: 0 });
  assert.equal((await a.proxima('say')).k, 0);
  b.ws.close();
  assert.equal((await a.proxima('leave')).id, wb.id);
  a.ws.close(); c.ws.close();

  const x = cliente({ ficha: 'falsa' });
  await x.proxima('auth');
});

test('passagem entre a vila e a floresta', async () => {
  const a1 = await entra('professores', 0), a2 = await entra('professores', 1);
  const a = cliente({ ficha: a1.ficha, m: 'vila', x: 22, y: 2 });
  await a.proxima('welcome');
  const b = cliente({ ficha: a2.ficha, m: 'vila', x: 22, y: 3 });
  await b.proxima('welcome');
  await a.proxima('join');
  // pisa na passagem e atravessa: chega no começo da floresta
  a.envia({ t: 'move', m: 'vila', x: 22, y: 1, d: 'up' });
  assert.deepEqual((await b.proxima('move')).p.y, 1);
  a.envia({ t: 'move', m: 'floresta', x: 20, y: 25, d: 'up' });
  const m = (await b.proxima('move')).p;
  assert.deepEqual([m.m, m.x, m.y], ['floresta', 20, 25]);
  // na floresta, anda pelo mapa da floresta
  a.envia({ t: 'move', m: 'floresta', x: 20, y: 24, d: 'up' });
  assert.equal((await b.proxima('move')).p.y, 24);
  // não dá para pular de volta sem estar na passagem
  a.envia({ t: 'move', m: 'vila', x: 22, y: 2, d: 'down' });
  assert.deepEqual(await a.proxima('pos'), { t: 'pos', m: 'floresta', x: 20, y: 24 });
  a.ws.close(); b.ws.close();
});

test('sala dos professores: só professores entram, pela porta', async () => {
  const p = await entra('professores', 0), e = await entra('f6-amarela', 0);
  const p2 = await entra('professores', 1);
  const a = cliente({ ficha: p.ficha, m: 'vila', x: 14, y: 9 });
  await a.proxima('welcome');
  const o = cliente({ ficha: p2.ficha, m: 'vila', x: 14, y: 10 });
  await o.proxima('welcome');
  await a.proxima('join');
  // professor entra pela porta e sai pelo tapete da porta
  a.envia({ t: 'move', m: 'sala', x: 10, y: 12, d: 'up' });
  let m = (await o.proxima('move')).p;
  assert.deepEqual([m.m, m.x, m.y], ['sala', 10, 12]);
  a.envia({ t: 'move', m: 'sala', x: 10, y: 13, d: 'down' });
  await o.proxima('move');
  a.envia({ t: 'move', m: 'vila', x: 14, y: 9, d: 'down' });
  m = (await o.proxima('move')).p;
  assert.deepEqual([m.m, m.x, m.y], ['vila', 14, 9]);
  o.ws.close();
  const b = cliente({ ficha: e.ficha, m: 'vila', x: 14, y: 9 });
  await b.proxima('welcome');
  b.envia({ t: 'move', m: 'sala', x: 10, y: 12, d: 'up' });
  assert.deepEqual(await b.proxima('pos'), { t: 'pos', m: 'vila', x: 14, y: 9 });
  // aluno com a sala salva no perfil volta para a vila
  await post('/api/perfil', { ficha: e.ficha, perfil: { m: 'sala', x: 10, y: 12 } });
  const eu = (await post('/api/eu', { ficha: e.ficha })).data.perfil;
  assert.deepEqual([eu.m, eu.x, eu.y], ['vila', 14, 10]);
  // móveis bloqueiam; a porta de saída leva de volta à vila
  assert.equal(andavel(7, 2, 'sala'), false);
  assert.equal(andavel(10, 13, 'sala'), true);
  a.ws.close(); b.ws.close();
});

test('relevo: só se sobe ou desce o platô pela escada', () => {
  // morro da coruja, a oeste da vila: chão alto até a fileira 3, paredão na 4, escada em (9,4)
  assert.equal(altura('vila', 5, 2), 1);
  assert.equal(altura('vila', 5, 5), 0);
  assert.equal(andavel(5, 4, 'vila'), false);      // paredão
  assert.equal(mesmoNivel('vila', 11, 3, 10, 3), false); // pular do lado
  assert.equal(mesmoNivel('vila', 9, 5, 9, 4), true);    // chega na escada
  assert.equal(mesmoNivel('vila', 9, 4, 9, 3), true);    // sobe
  assert.equal(mesmoNivel('floresta', 20, 25, 20, 24), true);
});

test('personagem novo: professores começam na sala dos professores', () => {
  assert.equal(mapaInicial('professores'), 'sala');
  assert.equal(mapaInicial('f6-azul'), 'vila');
  const p = limpaPerfil({}, 'professores');
  assert.deepEqual([p.m, p.x, p.y], ['sala', MAPAS.sala.start.x, MAPAS.sala.start.y]);
  assert.equal(limpaPerfil({}, 'f6-amarela').m, 'vila');
  // Quem já tem mapa salvo continua onde estava.
  assert.equal(limpaPerfil({ m: 'vila', x: 14, y: 10 }, 'professores').m, 'vila');
});
