// Ambientes do jogo. O id vira o nome da sala no servidor.
export const TURMAS = [
  { id: 'f6-amarela', nome: 'F6 Amarela', cor: '#f2b632' },
  { id: 'f6-azul', nome: 'F6 Azul', cor: '#2f9be0' },
  { id: 'f6-vermelha', nome: 'F6 Vermelha', cor: '#e94b3c' },
  { id: 'professores', nome: 'Sala dos professores', cor: '#8a4fd1' },
];
export const turmaValida = id => TURMAS.some(t => t.id === id);

// Lista de exemplo, usada só quando o banco ainda está vazio.
// O professor troca pelos nomes reais na página /professor.
export const EXEMPLO = {
  'f6-amarela': ['Aluno Amarelo 1', 'Aluno Amarelo 2', 'Aluno Amarelo 3'],
  'f6-azul': ['Aluno Azul 1', 'Aluno Azul 2', 'Aluno Azul 3'],
  'f6-vermelha': ['Aluno Vermelho 1', 'Aluno Vermelho 2', 'Aluno Vermelho 3'],
  professores: ['Professor Teste 1', 'Professor Teste 2'],
};

// Códigos de acesso: uma palavra fácil + dois números (ex.: tucano47).
const PALAVRAS = ('arara abacaxi baleia banana besouro cacau caju camelo canguru capivara cavalo cereja coala cometa coruja ' +
  'esquilo estrela foguete foca formiga girafa golfinho goiaba jabuti jacare jaguar kiwi lagarto leao limao lontra ' +
  'lua manga macaco melancia morango panda papagaio pato pinguim planeta polvo quati raposa sapo siri sol ' +
  'tamandua tatu tigre tomate tucano uva urso vaga-lume zebra').split(' ');
export function novoCodigo(rand = Math.random) {
  return PALAVRAS[Math.floor(rand() * PALAVRAS.length)] + String(10 + Math.floor(rand() * 90));
}
