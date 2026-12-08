/* =====================================================================
   CONTENIDO: acá agregás/editás movimientos y niveles. No hace falta
   tocar app.js para sumar niveles de los tipos existentes.

   Casillas: "a1" … "h8".  Tipos de nivel: build | bug | quiz
   Campos comunes: concept, title, text, ai, algebra (opcional)
   build: piece, start, goal, moves[], walls[], tools['repeat'], max
   bug:   piece, start, goal, code[], bug (índice de la línea mala), why
   quiz:  options[], answer (índice), why
   ===================================================================== */

// Movimientos disponibles (dx = columnas, dy = filas)
const MOVES = {
  N:  {label:'↑ Norte',  dx:0, dy:1,  code:'mover("N")'},
  S:  {label:'↓ Sur',    dx:0, dy:-1, code:'mover("S")'},
  E:  {label:'→ Este',   dx:1, dy:0,  code:'mover("E")'},
  W:  {label:'← Oeste',  dx:-1,dy:0,  code:'mover("O")'},
  NE: {label:'↗ Diagonal',dx:1,dy:1,  code:'mover("NE")'},
  K1: {label:'♞ 1→ 2↑',  dx:1, dy:2,  code:'saltar(1, 2)'},
  K2: {label:'♞ 2→ 1↓',  dx:2, dy:-1, code:'saltar(2, -1)'},
  K3: {label:'♞ 2→ 1↑',  dx:2, dy:1,  code:'saltar(2, 1)'},
  K4: {label:'♞ 1→ 2↓',  dx:1, dy:-2, code:'saltar(1, -2)'},
};

const LEVELS = [
  {type:'build', concept:'Secuencia', title:'Primeros pasos del rey',
   text:'Un programa es una lista de órdenes que se ejecutan de arriba hacia abajo. Armá el camino hasta el círculo verde.',
   ai:'Si le pedís a una IA "llevá el rey a a3", lo parte en pasos mínimos: mover, mover, listo.',
   piece:'♚', start:'a1', goal:'a3', moves:['N']},

  {type:'build', concept:'Secuencia', title:'El orden importa',
   text:'Hay un peón en b1. Si el rey choca, el programa falla. Pensá el orden antes de ejecutar.',
   ai:'La IA simula mentalmente cada paso para no chocar, igual que vos ahora.',
   piece:'♚', start:'a1', goal:'c3', walls:['b1'], moves:['N','E']},

  {type:'bug', concept:'Depurar', title:'La IA se equivocó',
   text:'La IA escribió esto para llevar el rey de a1 a a3. Tocá la línea con el error.',
   ai:'Las IA también fallan. Leer código y encontrar el error es la habilidad clave.',
   piece:'♚', start:'a1', goal:'a3',
   code:['mover("N");','mover("N");','mover("E");'], bug:2,
   why:'mover("E") lo saca de la columna a. Debía ser "N".'},

  {type:'build', concept:'Bucles', title:'Repetir sin repetirte',
   text:'Un bucle (repeat) ejecuta lo que tiene adentro n veces. Llegá a a7 usando solo 3 líneas. Tocá el número para cambiarlo.',
   ai:'Cuando la IA detecta un patrón repetido, usa un bucle: menos código, menos errores.',
   piece:'♜', start:'a1', goal:'a7', moves:['N'], tools:['repeat'], max:3},

  {type:'build', concept:'Álgebra', title:'Despejá la incógnita',
   text:'Las columnas a–h valen 1–8. Para ir de a1 a h1, la incógnita n es la diferencia de columnas.',
   algebra:'n = col(h) − col(a) = 8 − 1 = 7',
   ai:'Para elegir el número de repeticiones, la IA "hace la cuenta" antes de escribir el código.',
   piece:'♜', start:'a1', goal:'h1', moves:['E'], tools:['repeat'], max:3},

  {type:'quiz', concept:'Álgebra', title:'Calculá antes de ejecutar',
   text:'Una torre va de b2 a b6 moviéndose al Norte. ¿Cuántas veces va el repeat?',
   algebra:'n = fila_final − fila_inicial',
   ai:'Plantear la ecuación primero evita probar a ciegas.',
   options:['3','4','5'], answer:1, why:'n = 6 − 2 = 4.'},

  {type:'build', concept:'Álgebra', title:'La diagonal',
   text:'En una diagonal avanzás igual en columnas y filas (Δx = Δy), por eso un solo movimiento repetido alcanza.',
   algebra:'Δx = Δy = 5 − 1 = 4',
   ai:'Reconocer una relación matemática simplifica el programa.',
   piece:'♝', start:'a1', goal:'e5', moves:['NE'], tools:['repeat'], max:3},

  {type:'build', concept:'Combinar', title:'Rodeá los peones',
   text:'Combiná varios bucles para rodear la pared. Tenés 9 líneas.',
   ai:'Los problemas grandes se dividen en tramos: subir, cruzar, bajar.',
   piece:'♚', start:'a1', goal:'e1', walls:['c1','c2','c3'],
   moves:['N','E','S'], tools:['repeat'], max:9},

  {type:'build', concept:'Funciones', title:'El salto del caballo',
   text:'Un salto en L es un movimiento reutilizable con nombre: una función saltar(dx, dy). Llegá de b1 a e2.',
   algebra:'(+1,+2) + (+2,−1) = (+3,+1)  →  b1 + (3,1) = e2',
   ai:'Una función es un bloque con nombre que la IA reutiliza en vez de reescribir.',
   piece:'♞', start:'b1', goal:'e2', moves:['K1','K2','K3','K4'], max:4},

  {type:'bug', concept:'Depurar', title:'Un paso de menos',
   text:'Este código debía llevar la torre de a1 a f1. Tocá la línea con el error.',
   ai:'El error "off-by-one" (uno de más o de menos) es de los más comunes, también en código de IA.',
   piece:'♜', start:'a1', goal:'f1',
   code:['repeat(4) {','  mover("E");','}'], bug:0,
   why:'De a a f hay 6 − 1 = 5 casillas. Con 4 llegás a e1.'},

  {type:'quiz', concept:'Condicionales', title:'Decidir como una IA',
   text:'"Si hay un peón adelante, ir al Este; si no, ir al Norte." ¿Cómo se llama esta estructura?',
   ai:'Los programas toman decisiones con if / else según lo que "ven".',
   options:['Bucle','Condicional (if / else)','Variable'], answer:1,
   why:'Elige un camino u otro según una condición.'},
];
