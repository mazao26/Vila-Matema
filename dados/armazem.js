// Guarda alunos, códigos de acesso e progresso.
// Com DATABASE_URL usa Postgres (ex.: Neon gratuito); sem ele usa um arquivo JSON local.
import { randomUUID } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { EXEMPLO, novoCodigo } from './turmas.js';

const limpaPerfil = p => (p && typeof p === 'object' ? p : {});

class ArquivoLocal {
  constructor(caminho) { this.caminho = caminho; this.alunos = new Map(); this.fila = Promise.resolve(); }
  async iniciar() {
    if (this.caminho) {
      try { for (const a of JSON.parse(await readFile(this.caminho, 'utf8'))) this.alunos.set(a.id, a); } catch {}
    }
  }
  gravar() {
    if (!this.caminho) return;
    const dados = JSON.stringify([...this.alunos.values()], null, 1);
    this.fila = this.fila.then(async () => { await mkdir(dirname(this.caminho), { recursive: true }); await writeFile(this.caminho, dados); }).catch(e => console.error('Erro ao gravar', e));
    return this.fila;
  }
  async vazio() { return this.alunos.size === 0; }
  async daTurma(turma) { return [...this.alunos.values()].filter(a => a.turma === turma).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')); }
  async aluno(id) { return this.alunos.get(id) || null; }
  async inserir(a) { this.alunos.set(a.id, a); await this.gravar(); }
  async remover(id) { this.alunos.delete(id); await this.gravar(); }
  async mudarCodigo(id, codigo) { const a = this.alunos.get(id); if (a) { a.codigo = codigo; await this.gravar(); } }
  async salvarPerfil(id, perfil) { const a = this.alunos.get(id); if (a) { a.perfil = perfil; await this.gravar(); } }
  async fechar() { await this.fila; }
}

class Postgres {
  constructor(url) { this.url = url; }
  async iniciar() {
    const { default: pg } = await import('pg');
    this.pool = new pg.Pool({ connectionString: this.url, ssl: /localhost|127\.0\.0\.1/.test(this.url) ? false : { rejectUnauthorized: false }, max: 5 });
    await this.pool.query(`create table if not exists alunos (
      id text primary key, turma text not null, nome text not null, codigo text not null,
      perfil jsonb not null default '{}', criado timestamptz not null default now())`);
  }
  async vazio() { return (await this.pool.query('select 1 from alunos limit 1')).rowCount === 0; }
  async daTurma(turma) { return (await this.pool.query('select * from alunos where turma=$1 order by nome', [turma])).rows; }
  async aluno(id) { return (await this.pool.query('select * from alunos where id=$1', [id])).rows[0] || null; }
  async inserir(a) { await this.pool.query('insert into alunos (id,turma,nome,codigo,perfil) values ($1,$2,$3,$4,$5)', [a.id, a.turma, a.nome, a.codigo, a.perfil]); }
  async remover(id) { await this.pool.query('delete from alunos where id=$1', [id]); }
  async mudarCodigo(id, codigo) { await this.pool.query('update alunos set codigo=$2 where id=$1', [id, codigo]); }
  async salvarPerfil(id, perfil) { await this.pool.query('update alunos set perfil=$2 where id=$1', [id, perfil]); }
  async fechar() { await this.pool.end(); }
}

export async function criaArmazem({ url = process.env.DATABASE_URL, arquivo = process.env.DADOS_ARQUIVO ?? 'dados/local.json' } = {}) {
  const base = url ? new Postgres(url) : new ArquivoLocal(arquivo);
  await base.iniciar();
  const novo = (turma, nome) => ({ id: randomUUID().slice(0, 12), turma, nome, codigo: novoCodigo(), perfil: {} });
  const api = {
    tipo: url ? 'postgres' : 'arquivo',
    async semear() {
      if (!(await base.vazio())) return;
      for (const [turma, nomes] of Object.entries(EXEMPLO)) for (const n of nomes) await base.inserir(novo(turma, n));
    },
    async nomesDaTurma(turma) { return (await base.daTurma(turma)).map(a => ({ id: a.id, nome: a.nome })); },
    async comCodigos(turma) { return (await base.daTurma(turma)).map(a => ({ id: a.id, nome: a.nome, codigo: a.codigo })); },
    aluno: id => base.aluno(id),
    async entrar(id, codigo) {
      const a = await base.aluno(String(id));
      const c = String(codigo ?? '').trim().toLowerCase().replace(/\s+/g, '');
      return a && c && a.codigo === c ? a : null;
    },
    async salvarPerfil(id, perfil) { await base.salvarPerfil(id, limpaPerfil(perfil)); },
    // Troca a lista da turma: mantém quem continua (com código e progresso), cria os novos e tira quem saiu.
    async definirTurma(turma, nomes) {
      const atuais = await base.daTurma(turma);
      const quer = [...new Set(nomes)];
      for (const a of atuais) if (!quer.includes(a.nome)) await base.remover(a.id);
      for (const n of quer) if (!atuais.some(a => a.nome === n)) await base.inserir(novo(turma, n));
      return api.comCodigos(turma);
    },
    async novoCodigo(id) { const c = novoCodigo(); await base.mudarCodigo(id, c); return c; },
    fechar: () => base.fechar(),
  };
  return api;
}
