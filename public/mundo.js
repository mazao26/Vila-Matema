// Mapas do jogo, usados pelo jogo e pelo servidor.
// Vila Matema: . grama , flores = caminho T árvore ~ água B ponte R telhado H parede D porta # cerca S placa C baú G portão P passagem.
// Relevo: k paredão (a encosta de um platô, vista de frente), E escada. "alto" lista os retângulos [x0,y0,x1,y1] de chão elevado:
// só se sobe ou desce pela escada, então às vezes é preciso dar a volta.
// Floresta: A árvore de raízes quadradas (2x2, A no canto de cima à esquerda, a no resto), o montinho de terra, c canteiro, p pedra da trilha, Q tábua de pedra,
// m cogumelos, f samambaia, r pedra, L tronco caído.
export const MAPAS={
 vila:{w:30,h:20,start:{x:14,y:10},alto:[[0,0,10,3],[19,0,29,5]],src:[
'TTTTTTTTTTTTTTTTTTTTTTGTTTTTTT',
'T.T.,..,............TGPGT.,..T',
'T............TT.......=..,...T',
'T..=======............======.T',
'TkkkkkkkkEk...,.....,......=.T',
'T....,S..=...........,.....=.T',
'T........=..RRRRRR.kkkkkkkkEkT',
'T..TT....=..RRRRRR.........=.T',
'T........=..HHDHHHS.,......=.T',
'T...========================.T',
'T...========================.T',
'T......=......==.....,....T..T',
'T.#####=##....==...T.........T',
'T.#,,,,,,#....==....~~~~~~~~~T',
'T.#,,,,,,#....==....~~~~~~~~~T',
'T.#,,,,,,#....==....~~~~....~T',
'T.########....======BBBB..C.~T',
'T..T..........,.....~~~~....~T',
'T.....TT............~~~~~~~~~T',
'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT']},
 floresta:{w:40,h:28,start:{x:20,y:25},alto:[[9,0,25,6],[23,13,39,19],[0,18,13,22]],src:[
'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
'T.........m...........f.......Aa.......T',
'T.......T..........T...T......aa...Aa..T',
'T..Aa....f..pppp..........TTT....,.aa..T',
'T..aa.....,.pppp.Q...m....TTT..r.......T',
'T......m....pppp=========STTT..~~~.....T',
'T......Aa...pppp......=...TTT.~~~~~..T.T',
'T......aakkkkkkkkkkkkkEkkkTTT.~~~~~....T',
'T.T..f.......S=========..f....~~~~~..T.T',
'T....,........=..r.......m.............T',
'TTTTTTTTTT....=....TTTTTTTTTTTTTTTTTTTTT',
'TTTTTTTTTTTTT.=.TTTTTTTTTTTTTTTTTTTTTTTT',
'TTTTTTTTTTTTT.=.TTTTTTTTTTTTTTTTTTTTTTTT',
'T.......,.....=..........T..m..........T',
'T..Aa....f....=..T.......f..Aa...Aa....T',
'T..aa.....Aa..=..........cccaa...aa....T',
'T.........aa..=...m......ccc===========T',
'T.............=======....ccc..m.f.....=T',
'T........,..........=..r..............=T',
'T.T.........,.......=..........T......=T',
'T.....Aa............=..kkkkkkkkkkkkkkkET',
'T.....aa...o......,.=.................=T',
'T.......m.......o...===================T',
'TkEkkkkkkkkkkkL.....=.........o........T',
'T.=..........,......=...T.,..f.........T',
'T.===================............Aa....T',
'T..................G.G...........aa....T',
'TTTTTTTTTTTTTTTTTTTGPGTTTTTTTTTTTTTTTTTT']},
 // Sala dos professores por dentro (só para quem entra no ambiente "professores").
 // w parede, j janela, U mural, n piso, l estante, O planta, V bebedouro, F mesa do café, Y computador, h cadeira, M mesa de reunião,
 // q poltrona, Z mesinha de centro, X porta de saída. "tapetes" são retângulos de tapete no chão.
 sala:{w:22,h:14,start:{x:10,y:12},turmas:['professores'],inicioPara:['professores'],interior:true,tapetes:[[1,9,5,11],[8,5,13,8]],src:[
'wwwwwwwwwwwwwwwwwwwwww',
'wwwwwjjwwwwwUUUUwwwwjw',
'wllllOnVnFFFnOnnYYYYnw',
'wnnnnnnnnnnnnnnnnnnnnw',
'wnnnnnnnnnnnnnnnnnnnnw',
'wnnnnnnnnhnnhnnnnnnnnw',
'wnnnnnnnMMMMMMnnnnnnnw',
'wnnnnnnnMMMMMMnnnnnnnw',
'wnnnnnnnnhnnhnnnnnnnnw',
'wnqqqnnnnnnnnnnnnnnVnw',
'wnZZZnnnnnnnnnnnnnnnnw',
'wnnnnnnnnnnnnnnnnnnnnw',
'wOnnnnnnnnnnnnnnnnnnOw',
'wwwwwwwwwwXwwwwwwwwwww']}
};
export const MAP_SRC=MAPAS.vila.src;
export const W=30,H=20;
// O montinho (o) só bloqueia no jogo, até ser cavado; o servidor deixa passar.
export const SOLID='T~RHD#SCGAacQkrLwjUlOVFYhMqZ';
// Altura do chão em (x,y): 1 dentro de um platô, 0 fora.
export function altura(m,x,y){const M=MAPAS[m];return M&&M.alto&&M.alto.some(([a,b,c,d])=>x>=a&&x<=c&&y>=b&&y<=d)?1:0}
// Um passo de (ax,ay) para (bx,by) troca de altura só pela escada.
export function mesmoNivel(m,ax,ay,bx,by){const M=MAPAS[m];if(!M)return false;const t=(x,y)=>(M.src[y]||'')[x];
 return t(ax,ay)==='E'||t(bx,by)==='E'||altura(m,ax,ay)===altura(m,bx,by)}
export const START=MAPAS.vila.start;
// Mapa onde um personagem novo aparece: o que tem a turma em "inicioPara" ou a vila.
export const mapaInicial=turma=>Object.keys(MAPAS).find(k=>(MAPAS[k].inicioPara||[]).includes(turma))||'vila';
// Quem pode estar no mapa m: mapas com "turmas" só abrem para essas turmas.
export const podeEntrar=(m,turma)=>!!MAPAS[m]&&(!MAPAS[m].turmas||MAPAS[m].turmas.includes(turma));
// Passagens entre mapas: pisar em (x,y) do mapa "de" leva para (px,py) do mapa "para".
// Com porta:true, a passagem abre apertando A em frente à porta, de pé em (x,y).
export const PORTAIS=[
 {de:'vila',x:22,y:1,para:'floresta',px:20,py:25,dir:'up'},
 {de:'floresta',x:20,y:27,para:'vila',px:22,py:2,dir:'down'},
 {de:'vila',x:14,y:9,para:'sala',px:10,py:12,dir:'up',porta:true},
 {de:'sala',x:10,y:13,para:'vila',px:14,py:9,dir:'down'}];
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
