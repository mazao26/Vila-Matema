# Vila Matema

RPG educativo 2D, visto de cima, para o 6º ano do ensino fundamental. O aluno cria um personagem, explora a vila, encontra os colegas da turma em tempo real e resolve desafios de matemática propostos pela Coruja Ábaco para atravessar a Ponte do Saber.

## Como os alunos entram

1. Na primeira tela o aluno escolhe o ambiente: **F6 Amarela**, **F6 Azul**, **F6 Vermelha** ou **Sala dos professores** (para testes com professores).
2. Aparece a lista de integrantes daquele ambiente. O aluno toca no próprio nome.
3. Digita o seu **código de acesso** (uma palavra com dois números, como `tucano47`).
4. Monta o avatar e começa a explorar. Na próxima vez, o mesmo aparelho já abre direto no avatar dele; o botão **Sair** volta para a escolha de turma.

O progresso (avatar, desafios, insígnia, posição no mapa) fica salvo no servidor e volta em qualquer aparelho.

Cada ambiente é uma sala: só quem é da mesma turma se vê no mapa. A conversa é só por frases prontas, sem chat livre. O servidor confere cada passo e aceita até 40 pessoas por sala (`MAX_POR_TURMA`).

## Página do professor

Em `/professor` (por exemplo `https://vila-matema.onrender.com/professor`), com a senha definida em `ADMIN_SENHA`:

- escolha a turma, cole os nomes (um por linha) e clique em **Salvar lista**. Cada aluno novo ganha um código na hora;
- veja os códigos, gere um código novo para quem esqueceu e **imprima cartões** com nome e código para entregar.

Os nomes reais ficam só no banco de dados, nunca no GitHub. Enquanto ninguém for cadastrado, o jogo mostra alunos de exemplo.

## Onde o progresso fica salvo

- Com a variável `DATABASE_URL`, o servidor usa um banco **Postgres**. O plano gratuito do [Neon](https://neon.com) serve bem e não expira.
- Sem ela, usa o arquivo `dados/local.json`. Serve para testar no computador, mas **no Render gratuito esse arquivo some** a cada reinício.

Variáveis do servidor:

| Variável | Para quê |
| --- | --- |
| `DATABASE_URL` | Endereço do Postgres (copiado do Neon) |
| `ADMIN_SENHA` | Senha da página do professor |
| `SEGREDO` | Assina as fichas de acesso (o Render gera sozinho) |
| `MAX_POR_TURMA` | Limite de pessoas por sala (padrão 40) |

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
npm start
```

Para usar a página do professor no computador: `ADMIN_SENHA=teste npm start`. Abra http://localhost:3000/professor para ver os códigos dos alunos de exemplo e http://localhost:3000 em duas abas para entrar com dois deles.

Testes do servidor: `npm test`.

## Publicar na internet (Render + Neon, planos gratuitos)

1. **Banco de dados**: crie uma conta em https://neon.com, crie um projeto e copie a *connection string* (começa com `postgresql://`).
2. **Servidor**: no Render, **New > Blueprint** com este repositório (ou, se o serviço já existe, abra *Environment*). Preencha `DATABASE_URL` com o endereço do Neon e `ADMIN_SENHA` com uma senha sua.
3. O Render publica sozinho a cada merge na branch `main`.

No plano gratuito do Render o servidor "dorme" depois de 15 minutos sem uso e leva cerca de um minuto para acordar. Abra o link alguns minutos antes da aula.

## Arte

Tiles e personagens dos pacotes [Tiny Town](https://kenney.nl/assets/tiny-town), [Tiny Dungeon](https://kenney.nl/assets/tiny-dungeon) [Tiny Battle](https://kenney.nl/assets/tiny-battle) (só a água) e [Roguelike Characters](https://kenney.nl/assets/roguelike-characters) (avatar em camadas: pele, cabelo, barba, roupa, calça, sapato e chapéu; as armas e escudos do pacote não são usados), de Kenney, com licença CC0 (domínio público). As folhas ficam em `public/img/`. A Coruja Ábaco, a ponte e os óculos do avatar são desenhados por código, e as cores extras de cabelo (azul, rosa, roxo, verde) são o cabelo branco tingido.

Sons e reserva do deserto: do [Desert Shooter Pack](https://kenney.nl/assets/desert-shooter-pack) (CC0) vêm os sons de acerto, erro, clique e prêmio (`public/som/`, convertidos para MP3), com botão para desligar o som no topo da tela. As folhas de tiles, interface, personagens e criaturas do deserto ficam em `public/img/deserto/` para uma futura ilha; as armas do pacote não foram incluídas.

## Estrutura

- `server.js`: serve o jogo e cuida das salas por WebSocket (`/ws`).
- `public/index.html`: o jogo inteiro (desenho, controles, diálogos, desafios).
- `public/mundo.js`: o mapa, usado pelo jogo e pelo servidor.
- `public/professor.html`: página do professor.
- `dados/turmas.js`: os ambientes e a lista de exemplo.
- `dados/armazem.js`: onde alunos, códigos e progresso são guardados (Postgres ou arquivo).
- `test/`: testes do servidor.
