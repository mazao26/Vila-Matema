// Mapa da Vila Matema, usado pelo jogo e pelo servidor.
export const MAP_SRC=[
'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT',
'T..,,......TT......~~.......TT',
'T.RRRR.....T.......~~...,,...T',
'T.RRRR..,,.........~~........T',
'T.HHDH.............~~...TTT..T',
'T...=..............~~........T',
'T...======.........~~.,,.....T',
'T..,,....=....TT...~~........T',
'T........=.........~~...TT...T',
'T........=.........~~........T',
'T..S.....==========BB====C...T',
'T........=.........~~........T',
'T...,,...=.........~~...,,...T',
'T........=...TT....~~........T',
'T..TT....=.........~~...TT...T',
'T........=..,,,....~~........T',
'T....##..=.........~~........T',
'T........=.........~~..,,....T',
'T..,,....=.........~~........T',
'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT'];
export const W=30,H=20;
export const SOLID='T~RHD#SC';
export const START={x:4,y:5};

// Avatar em camadas (Kenney Roguelike Characters). Cada campo guarda o índice da opção escolhida.
// p pele, c cabelo, cc cor do cabelo, b barba, r roupa, rc cor da roupa, k calça, s sapato, h chapéu, o óculos.
export const LOOK_N={p:4,c:9,cc:9,b:4,r:8,rc:6,k:8,s:8,h:15,o:3};
// Visuais prontos: usados para quem ainda tinha o avatar antigo (look.a) e no botão "Sortear".
export const PRONTOS=[
 {p:0,c:1,cc:0,b:0,r:0,rc:1,k:0,s:1,h:0,o:0},
 {p:2,c:7,cc:3,b:0,r:2,rc:0,k:5,s:0,h:0,o:0},
 {p:1,c:3,cc:2,b:0,r:5,rc:2,k:2,s:6,h:0,o:1},
 {p:3,c:2,cc:3,b:0,r:1,rc:3,k:1,s:1,h:0,o:0},
 {p:0,c:6,cc:1,b:0,r:3,rc:4,k:6,s:0,h:5,o:0},
 {p:1,c:8,cc:0,b:0,r:6,rc:5,k:4,s:4,h:0,o:2},
 {p:2,c:5,cc:4,b:0,r:4,rc:1,k:7,s:7,h:0,o:0},
 {p:3,c:1,cc:5,b:0,r:7,rc:2,k:0,s:5,h:9,o:0},
 {p:0,c:4,cc:2,b:0,r:0,rc:3,k:3,s:3,h:0,o:1},
 {p:1,c:2,cc:0,b:2,r:1,rc:5,k:1,s:1,h:0,o:0}];
// Aceita só campos conhecidos e dentro dos limites; o avatar antigo vira um visual pronto.
export function limpaLook(l){
 l=l&&typeof l==='object'?l:{};
 const base=Number.isInteger(l.p)?PRONTOS[0]:PRONTOS[Number.isInteger(l.a)&&l.a>=0?l.a%PRONTOS.length:0];
 const out={};
 for(const [k,n] of Object.entries(LOOK_N))out[k]=Number.isInteger(l[k])&&l[k]>=0&&l[k]<n?l[k]:base[k];
 return out;
}
