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
