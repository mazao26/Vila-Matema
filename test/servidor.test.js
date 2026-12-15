import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { criaServidor, limpaNome, limpaTurma, andavel } from '../server.js';

let server, url;
before(async () => {
  server = criaServidor();
  await new Promise(r => server.listen(0, r));
  url = `ws://localhost:${server.address().port}/ws`;
});
after(() => new Promise(r => { server.closeAllConnections?.(); server.close(r); }));

function cliente(hello) {
  const ws = new WebSocket(url);
  const fila = [], espera = [];
  ws.on('message', d => { const m = JSON.parse(d); const w = espera.findIndex(e => e.t === m.t); if (w >= 0) espera.splice(w, 1)[0].r(m); else fila.push(m); });
  const proxima = t => new Promise((r, rej) => {
    const i = fila.findIndex(m => m.t === t); if (i >= 0) return r(fila.splice(i, 1)[0]);
    espera.push({ t, r }); setTimeout(() => rej(new Error('sem ' + t)), 2000);
  });
  const pronto = new Promise(r => ws.on('open', () => { ws.send(JSON.stringify({ t: 'hello', ...hello })); r(); }));
  return { ws, proxima, pronto, envia: o => ws.send(JSON.stringify(o)) };
}

test('limpeza de nome e turma', () => {
  assert.equal(limpaNome('  <b>Ana</b> Clara da Silva '), 'bAna/b Clara');
  assert.equal(limpaNome(''), 'Aluno');
  assert.equal(limpaTurma('6º A Manhã'), '6-a-manha');
  assert.equal(limpaTurma(''), 'geral');
  assert.equal(andavel(4, 5), true);
  assert.equal(andavel(0, 0), false);
});

test('alunos da mesma turma se veem; de outra turma não', async () => {
  const a = cliente({ name: 'Ana', turma: '6A', x: 4, y: 5 });
  const wa = await a.proxima('welcome');
  assert.equal(wa.players.length, 0);
  const b = cliente({ name: 'Caio', turma: '6a', x: 4, y: 5 });
  const wb = await b.proxima('welcome');
  assert.deepEqual(wb.players.map(p => p.name), ['Ana']);
  const j = await a.proxima('join');
  assert.equal(j.p.name, 'Caio');

  const c = cliente({ name: 'Bia', turma: '6B' });
  const wc = await c.proxima('welcome');
  assert.equal(wc.players.length, 0);

  b.envia({ t: 'move', x: 4, y: 6, d: 'down' });
  const mv = await a.proxima('move');
  assert.deepEqual([mv.p.x, mv.p.y], [4, 6]);

  b.envia({ t: 'say', k: 0 });
  assert.equal((await a.proxima('say')).k, 0);

  b.ws.close();
  assert.equal((await a.proxima('leave')).id, wb.id);
  a.ws.close(); c.ws.close();
});

test('servidor recusa teletransporte e parede', async () => {
  const a = cliente({ name: 'Ana', turma: 't2', x: 4, y: 5 });
  await a.proxima('welcome');
  a.envia({ t: 'move', x: 20, y: 10, d: 'right' });
  assert.deepEqual(await a.proxima('pos'), { t: 'pos', x: 4, y: 5 });
  a.envia({ t: 'move', x: 4, y: 4, d: 'up' }); // porta da casa
  assert.deepEqual(await a.proxima('pos'), { t: 'pos', x: 4, y: 5 });
  a.ws.close();
});
