/* =====================================================================
   MOTOR. Secciones:  1) Utilidades  2) Estado  3) UI común
                      4) TIPOS de nivel (acá agregás mecánicas nuevas)
                      5) Arranque
   Para una mecánica nueva: sumá una entrada en TYPES con
   { mount(), click(evento) } y usá type:'tu-tipo' en levels.js
   ===================================================================== */

/* ---------- 1) UTILIDADES ---------- */
const $ = s => document.querySelector(s);
const FILES = 'abcdefgh';
const sq = n => ({x: FILES.indexOf(n[0]), y: +n[1] - 1});
const nm = p => FILES[p.x] + (p.y + 1);

/* Piezas dibujadas (SVG). Para cambiar su diseño, editá estas formas. */
const BASE = '<path d="M24 88h52v-9H24z"/>';
const SHAPES = {
  '♚': BASE + '<path d="M31 79h38l-5-30c-1-9-7-14-14-14s-13 5-14 14z"/><path d="M50 8v22M40 18h20" fill="none"/>',
  '♜': BASE + '<path d="M32 79h36l-3-36H35z"/><path d="M27 43V27h11v7h7v-7h10v7h7v-7h11v16z"/>',
  '♝': BASE + '<path d="M33 79h34l-5-20H38z"/><ellipse cx="50" cy="40" rx="14" ry="19"/><circle cx="50" cy="15" r="5"/><path d="M50 28v13M43 35h14" fill="none"/>',
  '♞': BASE + '<path d="M29 79h46c1-22-3-34-14-45l4-9-13 4-10-11-4 14C22 44 17 60 29 79z"/><circle cx="46" cy="34" r="3" fill="#1b1b1b"/>',
  '♟': BASE + '<circle cx="50" cy="30" r="11"/><path d="M39 79h22l-4-32H43z"/>'
};
const PIECE_NAME = {'♚':'el rey', '♜':'la torre', '♝':'el alfil', '♞':'el caballo'};
const pieceSVG = (ch, fill = '#f6f1e4', cls = '') =>
  `<svg class="pc ${cls}" viewBox="0 0 100 100"><g fill="${fill}" stroke="#1b1b1b" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${SHAPES[ch]}</g></svg>`;

const KEY = 'ajedrezcode.v1';
const save = {
  get(){ try { return JSON.parse(localStorage.getItem(KEY)) || {done:[], at:0}; } catch(e){ return {done:[], at:0}; } },
  set(v){ try { localStorage.setItem(KEY, JSON.stringify(v)); } catch(e){} }
};

/* ---------- 2) ESTADO ---------- */
let S = save.get();          // progreso guardado
let lv, pos, prog = [], timer = null;

/* ---------- 3) UI COMÚN ---------- */
function say(t, kind){ const m = $('#msg'); m.className = kind || ''; m.innerHTML = t; }

function header(){
  $('#count').textContent = (S.at + 1) + ' / ' + LEVELS.length;
  $('#bar').style.width = (S.done.length / LEVELS.length * 100) + '%';
  $('#prev').disabled = S.at === 0;
  $('#next').disabled = !S.done.includes(S.at) || S.at >= LEVELS.length - 1;
}

function win(extra){
  if (!S.done.includes(S.at)) { S.done.push(S.at); save.set(S); }
  header();
  const last = S.at >= LEVELS.length - 1;
  say('✓ ' + (extra || '¡Nivel resuelto!') +
      (last ? ' 🏆 ¡Terminaste todo!' : ' <button class="go" id="goNext">Siguiente ▶</button>'), 'ok');
  const b = $('#goNext'); if (b) b.onclick = () => load(S.at + 1);
}

function lesson(){
  $('#lesson').innerHTML =
    `<span class="chip">${lv.concept}</span><h2>${lv.title}</h2><p>${lv.text}</p>` +
    (lv.algebra ? `<div class="algebra">∑ ${lv.algebra}</div>` : '') +
    `<div class="ai">🤖 ${lv.ai}</div>`;
}

function board(){
  const walls = (lv.walls || []).map(sq), g = lv.goal ? sq(lv.goal) : null;
  let h = '';
  for (let y = 7; y >= 0; y--) for (let x = 0; x < 8; x++){
    let c = '';
    if (walls.some(p => p.x == x && p.y == y)) c += pieceSVG('♟', '#3a3a3a', 'wall');
    if (g && g.x == x && g.y == y) c += '<i class="goal"></i>';
    if (pos.x == x && pos.y == y) c += pieceSVG(lv.piece);
    h += `<div class="sq ${(x + y) % 2 ? 'l' : 'd'}">${c}` +
         (x == 0 ? `<small class="rk">${y + 1}</small>` : '') +
         (y == 0 ? `<small class="fl">${FILES[x]}</small>` : '') + '</div>';
  }
  $('#board').innerHTML = h;
}

/* ---------- 4) TIPOS DE NIVEL ---------- */
const TYPES = {

  /* ---- build: armar un programa con bloques ---- */
  build: {
    mount(){
      prog = [];
      this.draw();
    },
    draw(){
      const max = lv.max || 99, tools = lv.tools || [];
      let depth = 1, html = '<div class="line fixed">function programa() {</div>';
      prog.forEach((l, i) => {
        if (l.k === 'end') depth = Math.max(1, depth - 1);
        const pad = '&nbsp;&nbsp;'.repeat(depth);
        let body;
        if (l.k === 'move') body = `${MOVES[l.id].code};<span class="c">${MOVES[l.id].label}</span>`;
        else if (l.k === 'rep') body = `repeat(<b class="n" data-n="${i}">${l.n}</b>) {`;
        else body = '}';
        html += `<div class="line" data-line="${i}">${pad}${body}<button class="x" data-del="${i}">✕</button></div>`;
        if (l.k === 'rep') depth++;
      });
      $('#code').innerHTML = html +
        (prog.length ? '' : '<div class="empty">Tocá un bloque de abajo para empezar</div>') +
        '<div class="line fixed">}</div>';
      this.explain();

      const full = prog.length >= max;
      let p = lv.moves.map(id => `<button data-add="${id}" ${full ? 'disabled' : ''}>${MOVES[id].label}</button>`).join('');
      if (tools.includes('repeat'))
        p += `<button data-add="rep" ${full ? 'disabled' : ''}>🔁 repeat {</button><button data-add="end" ${full ? 'disabled' : ''}>}</button>`;
      $('#palette').innerHTML = p;

      $('#actions').innerHTML =
        `<button class="run" data-act="run">▶ Ejecutar</button>` +
        `<button data-act="reset">↺</button><button data-act="undo">⌫</button>` +
        (lv.max ? `<span style="color:var(--muted);align-self:center">${prog.length}/${lv.max} líneas</span>` : '');
    },
    // traduce el programa a frases en español
    explain(){
      const who = PIECE_NAME[lv.piece] || 'la pieza';
      let depth = 0, li = '';
      prog.forEach(l => {
        if (l.k === 'end') { depth = Math.max(0, depth - 1); return; }
        const cls = depth ? ' class="in"' : '';
        if (l.k === 'move') li += `<li${cls}>Mueve ${who}: ${MOVES[l.id].label}</li>`;
        else { li += `<li${cls}>Repite <b>${l.n}</b> veces lo que sigue:</li>`; depth++; }
      });
      const n = this.flatten(this.parse(), []).filter(s => s.id).length;
      $('#explain').innerHTML = '<h3>📖 Qué hace tu programa</h3>' + (li
        ? `<ol>${li}</ol><p>Al ejecutar, ${who} hace ${n} movimiento${n == 1 ? '' : 's'}.</p>`
        : '<p>Cada bloque que agregues se convierte en una línea de código, y acá te lo explico en palabras.</p>');
    },
    click(e){
      const t = e.target;
      if (t.dataset.add){
        const id = t.dataset.add;
        prog.push(id === 'rep' ? {k:'rep', n:2} : id === 'end' ? {k:'end'} : {k:'move', id});
        this.draw();
      } else if (t.dataset.n !== undefined){
        const l = prog[+t.dataset.n]; l.n = l.n % 9 + 1; this.draw();
      } else if (t.dataset.del !== undefined){
        prog.splice(+t.dataset.del, 1); this.draw();
      } else if (t.dataset.act === 'run') this.run();
      else if (t.dataset.act === 'reset') { clearInterval(timer); pos = sq(lv.start); board(); this.draw(); say(''); }
      else if (t.dataset.act === 'undo') { prog.pop(); this.draw(); }
    },
    // convierte las líneas en un árbol (repeat contiene sus líneas)
    parse(){
      const root = [], st = [root];
      prog.forEach((l, i) => {
        const cur = st[st.length - 1];
        if (l.k === 'move') cur.push({line:i, id:l.id});
        else if (l.k === 'rep'){ const nd = {line:i, n:l.n, body:[]}; cur.push(nd); st.push(nd.body); }
        else if (st.length > 1) st.pop();
      });
      return root;
    },
    flatten(nodes, out){
      for (const nd of nodes){
        if (nd.body) for (let r = 0; r < nd.n; r++){ out.push({line:nd.line}); this.flatten(nd.body, out); }
        else out.push(nd);
      }
      return out;
    },
    run(){
      clearInterval(timer);
      pos = sq(lv.start); board(); say('');
      const steps = this.flatten(this.parse(), []).slice(0, 300);
      const walls = (lv.walls || []).map(sq);
      let i = 0;
      timer = setInterval(() => {
        document.querySelectorAll('.line.hot').forEach(n => n.classList.remove('hot'));
        if (i >= steps.length){
          clearInterval(timer);
          return nm(pos) === lv.goal ? win() :
            say(`Terminó en ${nm(pos)} y el objetivo es ${lv.goal}. ¡Revisá el código!`, 'bad');
        }
        const s = steps[i++];
        const el = document.querySelector(`[data-line="${s.line}"]`); if (el) el.classList.add('hot');
        if (s.id){
          const m = MOVES[s.id], np = {x:pos.x + m.dx, y:pos.y + m.dy};
          if (np.x < 0 || np.x > 7 || np.y < 0 || np.y > 7){ clearInterval(timer); return say('Se salió del tablero 💥', 'bad'); }
          if (walls.some(p => p.x == np.x && p.y == np.y)){ clearInterval(timer); return say('Chocó con un peón 💥', 'bad'); }
          pos = np; board();
        }
      }, 420);
    }
  },

  /* ---- bug: encontrar la línea mala del código de la IA ---- */
  bug: {
    mount(){
      $('#code').innerHTML = lv.code.map((l, i) =>
        `<div class="line pick" data-pick="${i}">${l.replace(/ /g, '&nbsp;')}</div>`).join('');
      $('#palette').innerHTML = ''; $('#actions').innerHTML = '';
      $('#explain').innerHTML = '<h3>📖 Cómo leerlo</h3><p>Leé de arriba hacia abajo y simulá cada línea con la pieza. ¿Dónde termina? Compará con el círculo verde.</p>';
    },
    click(e){
      const t = e.target.closest('[data-pick]'); if (!t) return;
      if (+t.dataset.pick === lv.bug) win(lv.why); else say('Esa línea está bien. Probá otra 🔎', 'bad');
    }
  },

  /* ---- quiz: pregunta de opción múltiple ---- */
  quiz: {
    mount(){
      $('#code').innerHTML = ''; $('#actions').innerHTML = ''; $('#explain').innerHTML = '';
      $('#palette').innerHTML = lv.options.map((o, i) => `<button class="opt" data-opt="${i}">${o}</button>`).join('');
    },
    click(e){
      const t = e.target; if (t.dataset.opt === undefined) return;
      if (+t.dataset.opt === lv.answer) win(lv.why); else say('No es esa. Pensalo de nuevo 🤔', 'bad');
    }
  }
};

/* ---------- 5) ARRANQUE ---------- */
function load(i){
  clearInterval(timer);
  S.at = Math.max(0, Math.min(i, LEVELS.length - 1)); save.set(S);
  lv = LEVELS[S.at];
  pos = lv.start ? sq(lv.start) : null;
  say('');
  header(); lesson();
  $('#boardWrap').hidden = lv.type === 'quiz';
  if (pos) board();
  TYPES[lv.type].mount();
}

$('#work').addEventListener('click', e => TYPES[lv.type].click(e));
$('#prev').onclick = () => load(S.at - 1);
$('#next').onclick = () => load(S.at + 1);
const HELP = `<h2>¿Cómo se juega?</h2><ol>
  <li><b>Objetivo:</b> llevá la pieza hasta el círculo verde.</li>
  <li><b>Armá el programa:</b> tocá los bloques de abajo. Cada bloque agrega una línea de código.</li>
  <li><b>Mirá el código:</b> la lista gris es el código real. <code>mover("N")</code> es una orden (Norte). <code>repeat(3) { … }</code> repite lo de adentro 3 veces: tocá el número para cambiarlo.</li>
  <li><b>Ejecutá ▶:</b> la pieza sigue las líneas una por una y se resalta la que se está ejecutando.</li>
  <li><b>"Qué hace tu programa":</b> traduce tu código a palabras.</li>
  <li><b>Botones:</b> ✕ borra una línea, ⌫ la última, ↺ vuelve la pieza al inicio.</li></ol>`;

function toggleHelp(show){
  const h = $('#help');
  h.innerHTML = HELP + '<button id="helpClose">Entendido</button>';
  h.hidden = show === undefined ? !h.hidden : !show;
  $('#helpClose').onclick = () => { h.hidden = true; };
}
$('#helpBtn').onclick = () => toggleHelp();

load(S.at);
if (!S.done.length) toggleHelp(true);
