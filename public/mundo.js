// Mapa da Vila Matema, usado pelo jogo e pelo servidor.
// Mapas do jogo, usados pelo jogo e pelo servidor.
// Vila Matema: . grama , flores = caminho T árvore ~ água B ponte R telhado H parede D porta # cerca S placa C baú G portão P passagem.
// Floresta: A árvore de raízes quadradas (2x2, A no canto de cima à esquerda, a no resto), o montinho de terra, c canteiro, p pedra da trilha, Q tábua de pedra.
export const MAPAS={
 vila:{w:30,h:20,start:{x:14,y:10},src:[
'TTTTTTTTTTTTTTTTTTTTTTGTTTTTTT',
'T....................GPG.....T',
'T.TT...TT..........====...TT.T',
'T.T................=.........T',
'T....=..........,,.=...#####.T',
'T....=S............=...,,,,,.T',
'T....=...T..RRRRRR.=...,,,,,.T',
'T..,,=...T..RRRRRR.=...##,##.T',
'T....=......HHDHHHS=.....=...T',
'T....=.....================..T',
'T....==============..........T',
'T.######......=.....,,..TT...T',
'T.......,,....=..............T',
'T..TT.........=..T..~~~~~~~~~T',
'T.............=.....~~~~~~~~~T',
'T.....,,.TT...=.....~~~~....~T',
'T.............======BBBB..C.~T',
'T.TT.......,,.......~~~~....~T',
'T...................~~~~~~~~~T',
'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT']},
 floresta:{w:40,h:28,start:{x:20,y:25},src:[
'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
'T.............................Aa.......T',
'T.......T..........T...T......aa...Aa..T',
'T..Aa.......pppp..........TTT....,.aa..T',
'T..aa.....,.pppp.Q........TTT..........T',
'T...........pppp=========STTT..~~~.....T',
'T......Aa...pppp..........TTT.~~~~~..T.T',
'T......aa..S..=.....,.Aa..TTT.~~~~~....T',
'T.T...........=..,....aa......~~~~~..T.T',
'T....,........=........................T',
'TTTTTTTTTT....=....TTTTTTTTTTTTTTTTTTTTT',
'TTTTTTTTTTTTT.=.TTTTTTTTTTTTTTTTTTTTTTTT',
'TTTTTTTTTTTTT.=.TTTTTTTTTTTTTTTTTTTTTTTT',
'T.......,.....=..........T.............T',
'T..Aa.........=..T......,...Aa...Aa....T',
'T..aa.....Aa..=.............aa...aa....T',
'T.........aa..=................,.......T',
'T.............=======................T.T',
'T........,..........=....ccc...........T',
'T.T.........,.......=====ccc..T........T',
'T.....Aa............=....ccc.......Aa..T',
'T.....aa...o......,.=..............aa..T',
'T...............o...=..,....,..........T',
'T...................=.........o........T',
'T...Aa.......,......=...T.,............T',
'T...aa...T..........=............Aa....T',
'T....................G...........aa....T',
'TTTTTTTTTTTTTTTTTTTGPGTTTTTTTTTTTTTTTTTT']}
};
export const MAP_SRC=MAPAS.vila.src;
export const W=30,H=20;
// O montinho (o) só bloqueia no jogo, até ser cavado; o servidor deixa passar.
export const SOLID='T~RHD#SCGAacQ';
export const START=MAPAS.vila.start;
// Passagens entre mapas: pisar em (x,y) do mapa "de" leva para (px,py) do mapa "para".
export const PORTAIS=[
 {de:'vila',x:22,y:1,para:'floresta',px:20,py:25,dir:'up'},
 {de:'floresta',x:20,y:27,para:'vila',px:22,py:2,dir:'down'}];
// Floresta das Raízes Quadradas, degrau 1. e: etapa da história (0 a 7), m: montinhos cavados (3 bits), h: Raízes do Herbário (bit n = Raiz n, de 1 a 20).
export const FL_ETAPAS=7;
export function limpaFl(f){
 f=f&&typeof f==='object'?f:{};
 const n=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max?v:0;
 return {e:n(f.e,FL_ETAPAS),m:n(f.m,7),h:n(f.h,(1<<21)-2)&~1};
}

// Avatar: personagem do Tiny Dungeon com cores trocadas e acessórios. Cada campo guarda o índice da opção.
// a personagem, p pele, cc cor do cabelo, rc cor da roupa, h chapéu, o óculos. O índice 0 de p, cc e rc é a cor original.
export const LOOK_N={a:10,p:4,cc:9,rc:9,h:7,o:3};
// Aceita só campos conhecidos e dentro dos limites; o que faltar fica com a opção 0.
export function limpaLook(l){
 l=l&&typeof l==='object'?l:{};
 const out={};
 for(const [k,n] of Object.entries(LOOK_N))out[k]=Number.isInteger(l[k])&&l[k]>=0&&l[k]<n?l[k]:0;
 return out;
}
