# Vila Matema

RPG educativo 2D, visto de cima, para o 6º ano do ensino fundamental. O aluno cria um personagem, explora a vila, encontra os colegas da turma em tempo real e resolve desafios de matemática propostos pela Coruja Ábaco para atravessar a Ponte do Saber.

## Como funciona o modo online

- Cada **código da turma** é uma sala. Quem digita o mesmo código (por exemplo `6a-manha`) entra na mesma vila e vê os colegas andando.
- Sem código, o aluno entra na sala `geral`.
- Os alunos conversam só por **frases prontas** ("Oi!", "Me ajuda?", "Consegui!"…). Não há chat livre.
- O servidor confere cada passo (não deixa atravessar paredes nem se teletransportar), limita mensagens por segundo e aceita até 40 alunos por turma (`MAX_POR_TURMA`).
- O progresso do aluno (insígnia, acertos) ainda fica salvo no navegador dele. Não há banco de dados nem login com senha nesta versão.

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
npm start
```

Abra http://localhost:3000 em duas abas, use o mesmo código de turma e veja os dois personagens.

Testes do servidor: `npm test`.

## Publicar na internet (Render, plano gratuito)

1. Crie uma conta em https://render.com entrando com o GitHub.
2. Clique em **New > Blueprint** e escolha este repositório. O arquivo `render.yaml` já tem tudo configurado.
3. Ao terminar, o Render mostra um endereço como `https://vila-matema.onrender.com`. É esse link que vai para os alunos.

No plano gratuito o servidor "dorme" depois de 15 minutos sem uso e leva cerca de um minuto para acordar. Abra o link alguns minutos antes da aula.

## Estrutura

- `server.js`: serve o jogo e cuida das salas por WebSocket (`/ws`).
- `public/index.html`: o jogo inteiro (desenho, controles, diálogos, desafios).
- `public/mundo.js`: o mapa, usado pelo jogo e pelo servidor.
- `test/`: testes do servidor.
