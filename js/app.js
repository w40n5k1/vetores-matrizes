// By Bruno Mota - METAbio
/**
 * The page: controls, state and drawing.
 *
 * How it works.  At the top left is the equation A|v> = |u> with a box for each coefficient.  The matrix comes
 * from its four boxes or from the menu (with the sliders of its parameters, if it has any); the vector |v> from
 * its two boxes, from the pointer on the plane of |v>, or from the button that puts |u> in its place.  Whenever
 * one of them changes, the model is rebuilt, the boxes and the formulas are rewritten and both planes are redrawn
 * whole.
 *
 * With the option "autovetores" the planes also show the eigenvectors of the matrix.  Those of a symmetric matrix
 * can be dragged by their heads: in the plane of |v> the two turn together, in the plane of |u> each eigenvalue
 * grows or shrinks; the matrix is rebuilt from them (see `frame`).
 *
 *   SCALES, STEP, START      what the planes show; the grid of |v> under the pointer; what the page opens with
 *   compute()                builds the model from the state
 *   show()                   the boxes of the equation
 *   formulas()               vector, columns and result, rendered by KaTeX; lengths and angle; legends and notes
 *   tick()                   loop: recomputes and redraws when something changed
 *
 * The matrices of the menu are in matriz.js (MENU); the boxes, in quadros.js.
 */
(function () {
  'use strict';
  const M = window.Matriz, Fm = window.Formulas, G = window.Graficos, C = window.Controles, Q = window.Quadros;
  const $ = id => document.getElementById(id);
  /** Value of a CSS custom property of the page. */
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

  /** Half-widths of the square the two planes show, offered by the "escala" buttons; the one the page opens with. */
  const SCALES = [3, 6, 12], SCALE = 3;
  /** The pointer and the arrow keys move the head of |v> over multiples of this. */
  const STEP = 0.1;
  /** Distance (pixels) within which the pointer catches a whole value of a coefficient of |v>. */
  const CATCH = 5;
  /** Distance (pixels) within which the pointer takes the head of an eigenvector. */
  const GRAB = 13;
  /** An eigenvector turned by the pointer moves over whole degrees, and takes a multiple of TURN_CATCH[0] degrees when within TURN_CATCH[1] of it. */
  const TURN_CATCH = [15, 2];
  /** What the page opens with: an entry of the menu, by name, and |v>. */
  const START = { entry: 'Rotação de 90°', v: { x: 2, y: 1 } };

  const ENTRIES = M.entries();              // the menu as one list; the options of the <select> carry the index
  const FREE = -1;                          // value of the option "matrix typed in"
  /** The boxes of the equation: key, CSS classes (color, column and row of the grid), accessible name. */
  const BOXES = [
    ['xx', 'x k-ax l1', 'Coeficiente de x em A aplicada a x'], ['xy', 'y k-ay l1', 'Coeficiente de x em A aplicada a y'],
    ['yx', 'x k-ax l2', 'Coeficiente de y em A aplicada a x'], ['yy', 'y k-ay l2', 'Coeficiente de y em A aplicada a y'],
    ['vx', 'x k-v l1', 'Coeficiente de x em v'], ['vy', 'y k-v l2', 'Coeficiente de y em v'],
  ];

  const boxes = {};                         // key -> Quadros.Box
  const state = {
    A: M.identity(),                        // the matrix
    v: { x: START.v.x, y: START.v.y },      // the vector
    entry: FREE,                            // index of the entry of the menu the matrix comes from, or FREE
    params: {},                             // values of the parameters of that entry, by id
    half: SCALE,
    grid: true,                             // draw where A takes the grid lines
    ghost: false,                           // repeat |v> in the plane of |u> (off when the page opens)
    eigen: false,                           // show the eigenvectors
    frame: null,                            // {phi, l1, l2} of the symmetric matrix `frameOf` (see Matriz.decompose)
    frameOf: null,
  };
  let model = null;                         // see graficos.js
  let stale = true;                         // something changed: the model must be recomputed
  let plots = [];

  const clamp = v => Math.min(M.LIMIT, Math.max(-M.LIMIT, v));
  const onGrid = v => M.tidy(Math.round(v / STEP) * STEP);
  /** True if both coefficients of the vector are numbers a box of |v> accepts. */
  const fits = v => Math.abs(v.x) <= M.LIMIT && Math.abs(v.y) <= M.LIMIT;

  // ------------------------------------------------------------------------------------------ model

  /** Builds the model from the state. */
  function compute() {
    const { A, v } = state, entry = state.entry === FREE ? null : ENTRIES[state.entry];
    model = {
      A, v, u: M.apply(A, v), columns: M.columns(A),
      half: state.half, grid: state.grid, ghost: state.ghost,
      line: entry && entry.line ? entry.line(state.params) : null,
      lineName: entry && entry.line ? (entry.group === 'Reflexões' ? 'reta da reflexão' : 'reta da projeção') : '',
      eigen: state.eigen ? eigenvectors(A) : null,
    };
    for (const plot of plots) plot.area.half = state.half;
  }

  const direction = degrees => ({ x: M.tidy(Math.cos(degrees * Math.PI / 180)), y: M.tidy(Math.sin(degrees * Math.PI / 180)) });

  /**
   * The eigenvectors to show: Matriz.eigen(A), plus `symmetric` and `movable`.  For a symmetric matrix they come
   * from its frame instead, {phi, l1, l2}, which is kept from one change of the matrix to the next so that each
   * eigenvector keeps its name; they can then be moved by the pointer, even when the two eigenvalues are equal
   * and any direction would do.
   */
  function eigenvectors(A) {
    if (!M.isSymmetric(A)) { state.frame = state.frameOf = null; return Object.assign(M.eigen(A), { symmetric: false, movable: false }); }
    if (state.frameOf !== A) { state.frame = M.decompose(A, state.frame ? state.frame.phi : undefined); state.frameOf = A; }
    const { phi, l1, l2 } = state.frame;
    return { kind: l1 === l2 ? 'all' : 'two', values: [l1, l2], vectors: [direction(phi), direction(phi + 90)], symmetric: true, movable: true };
  }

  /** Rebuilds the matrix from eigenvalues and eigenvectors moved by the pointer. */
  function setFrame(frame) {
    state.frame = frame;
    state.A = state.frameOf = M.spectral(frame.l1, frame.l2, frame.phi);
    freeMatrix();
    stale = true;
  }

  // ------------------------------------------------------------------------------------------ equation

  /** The six boxes of A and of |v>.  A box of A turns the matrix into one typed in; a box of |v> sets a coefficient. */
  function buildBoxes() {
    const host = $('equacao');
    for (const [key, classes, label] of BOXES) {
      boxes[key] = new Q.Box(host, { id: key, classes, label }, value => {
        if (key[0] === 'v') state.v = Object.assign({}, state.v, { [key[1]]: value });
        else { state.A = Object.assign({}, state.A, { [key]: value }); freeMatrix(); }
        stale = true;
      });
    }
    $('reaplicar').addEventListener('click', () => { if (fits(model.u)) setVector(model.u); });
  }

  /** Writes the state into the boxes of A and of |v>, and the result into those of |u>. */
  function show() {
    for (const key of ['xx', 'xy', 'yx', 'yy']) boxes[key].set(state.A[key]);
    boxes.vx.set(state.v.x); boxes.vy.set(state.v.y);
    for (const [id, value] of [['ux', model.u.x], ['uy', model.u.y]]) { $(id).textContent = Fm.text(value); Q.fit($(id), Fm.text(value)); }
  }

  function setVector(v) {
    state.v = { x: v.x, y: v.y };
    stale = true;
  }

  /**
   * Dragging on the plane of |v> moves the head of the arrow, over multiples of STEP; within CATCH pixels of a
   * whole value a coefficient takes that value, so that vectors such as 2|x> + 1|y> are easy to select.
   * With the plane in focus the arrow keys move the head by one STEP (by 1 with Shift).
   */
  function dragVector(plot) {
    const canvas = plot.area.canvas;
    const place = event => {
      const p = plot.area.at(event), reach = CATCH / plot.area.unit;
      const pick = q => clamp(Math.abs(q - Math.round(q)) <= reach ? Math.round(q) : onGrid(q));
      setVector({ x: pick(p.x), y: pick(p.y) });
    };
    // With the eigenvectors of a symmetric matrix on show, the pointer takes the head of one of them if it is
    // close enough, and turns the pair: the first eigenvector follows the pointer, the second stays at 90 degrees.
    const turn = (event, which) => {
      const p = plot.area.at(event);
      if (Math.hypot(p.x, p.y) * plot.area.unit < 4) return;             // too close to the origin to give a direction
      const angle = Math.round(Math.atan2(p.y, p.x) * 180 / Math.PI - 90 * which), near = Math.round(angle / TURN_CATCH[0]) * TURN_CATCH[0];
      setFrame(Object.assign({}, state.frame, { phi: M.wrap(Math.abs(angle - near) <= TURN_CATCH[1] ? near : angle) }));
    };
    let held = null;                        // 'v', or the index of the eigenvector held
    canvas.addEventListener('pointerdown', event => {
      canvas.setPointerCapture(event.pointerId);
      const which = grabbed(plot, event, false);
      held = which < 0 ? 'v' : which;
      if (held === 'v') place(event); else turn(event, held);
    });
    canvas.addEventListener('pointermove', event => {
      if (held === 'v') place(event); else if (held !== null) turn(event, held);
      else canvas.style.cursor = grabbed(plot, event, false) < 0 ? '' : 'grab';
    });
    const release = () => { held = null; };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('keydown', event => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
      if (!step) return;
      const size = event.shiftKey ? 1 : STEP;
      const move = (q, d) => (d ? clamp(onGrid(q + d * size)) : q);
      setVector({ x: move(state.v.x, step[0]), y: move(state.v.y, step[1]) });
      event.preventDefault();
    });
  }

  /**
   * Index of the eigenvector whose head is within GRAB pixels of the pointer (-1 if none, or if the eigenvectors
   * cannot be moved).  In the plane of |u> (`stretched`) the heads are those of l_i |e_i>.
   */
  function grabbed(plot, event, stretched) {
    const e = model && model.eigen;
    if (!e || !e.movable) return -1;
    const p = plot.area.at(event);
    let which = -1, least = GRAB / plot.area.unit;
    e.vectors.forEach((vector, i) => {
      const scale = stretched ? e.values[i] : 1, distance = Math.hypot(p.x - scale * vector.x, p.y - scale * vector.y);
      if (distance <= least) { least = distance; which = i; }
    });
    return which;
  }

  /**
   * Dragging the head of l_i |e_i> on the plane of |u> changes the eigenvalue l_i: the head follows the pointer
   * along the line of |e_i>, over multiples of STEP, catching the whole values like the head of |v>.
   */
  function dragEigenvalues(plot) {
    const canvas = plot.area.canvas;
    const stretch = (event, which) => {
      const p = plot.area.at(event), e = model.eigen.vectors[which], along = p.x * e.x + p.y * e.y, reach = CATCH / plot.area.unit;
      const value = clamp(Math.abs(along - Math.round(along)) <= reach ? Math.round(along) : onGrid(along));
      setFrame(Object.assign({}, state.frame, which === 0 ? { l1: value } : { l2: value }));
    };
    let held = null;
    canvas.addEventListener('pointerdown', event => {
      const which = grabbed(plot, event, true);
      if (which < 0) return;
      canvas.setPointerCapture(event.pointerId);
      held = which;
      event.preventDefault();
    });
    canvas.addEventListener('pointermove', event => {
      if (held !== null) stretch(event, held);
      else canvas.style.cursor = grabbed(plot, event, true) < 0 ? '' : 'grab';
    });
    const release = () => { held = null; };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
  }

  // ------------------------------------------------------------------------------------------ menu

  /** The menu: one <optgroup> per group of MENU, and a last option for a matrix typed in. */
  function buildMenu() {
    const menu = $('exemplos');
    let index = 0;
    for (const { group, entries } of M.MENU) {
      const set = document.createElement('optgroup');
      set.label = group;
      for (const entry of entries) set.appendChild(new Option(entry.name, index++));
      menu.appendChild(set);
    }
    menu.appendChild(new Option('Matriz livre (elementos digitados)', FREE));
    menu.addEventListener('change', event => {
      const i = +event.target.value;
      if (i === FREE) freeMatrix(); else applyEntry(i);
    });
  }

  /** Takes the matrix of an entry of the menu, and builds the sliders of its parameters. */
  function applyEntry(i) {
    const entry = ENTRIES[i], host = $('parametros');
    state.entry = i;
    state.params = M.defaults(entry);
    state.A = entry.matrix(state.params);
    state.frame = state.frameOf = null;       // a new matrix: its eigenvectors are named afresh
    $('exemplos').value = i;
    host.textContent = '';
    for (const spec of entry.params || []) {
      const control = new C.Control(host, spec, c => {
        state.params[spec.id] = c.value;
        state.A = entry.matrix(state.params);
        stale = true;
      });
      if (spec.unit === '°') {
        // Controles.Control writes a space between value and unit; degrees take none.
        control.show = function () {
          const text = Fm.fixed(this.value, this.spec.decimals) + '°';
          this.output.textContent = text;
          this.input.setAttribute('aria-valuetext', text);
        };
        control.show();
      }
      // Marks: the slider catches on them.  Of the marks of an angle only the multiples of 90 degrees are labelled.
      control.decorate([], spec.marks.map(at => {
        const minor = spec.unit === '°' && at % 90 !== 0;
        return { at, label: minor ? '' : Fm.text(at) + spec.unit, snap: true, kind: minor ? 'fina' : '' };
      }));
    }
    stale = true;
  }

  /** The matrix no longer comes from the menu: its elements were typed in or slid. */
  function freeMatrix() {
    if (state.entry === FREE) return;
    state.entry = FREE;
    state.params = {};
    $('exemplos').value = FREE;
    $('parametros').textContent = '';
    stale = true;
  }

  // ------------------------------------------------------------------------------------------ scale

  /** The buttons that set how much of the plane both plots show. */
  function buildScale() {
    const host = $('escala');
    const mark = () => { for (const button of host.children) button.setAttribute('aria-checked', String(+button.dataset.half === state.half)); };
    for (const half of SCALES) {
      const button = document.createElement('button');
      button.type = 'button'; button.dataset.half = half; button.textContent = '±' + half;
      button.setAttribute('role', 'radio');
      button.addEventListener('click', () => { state.half = half; mark(); stale = true; });
      host.appendChild(button);
    }
    mark();
  }

  // ------------------------------------------------------------------------------------------ formulas

  const rendered = new Map();               // element -> LaTeX it currently shows

  /** Renders LaTeX into an element, unless it already shows it. */
  function tex(element, source, display) {
    if (rendered.get(element) === source) return;
    rendered.set(element, source);
    C.math(element, source, display !== false);
  }

  /** What the page says about the eigenvectors, by kind (see Matriz.eigen): [matrix not symmetric, symmetric]. */
  const EIGEN_NOTE = {
    two: ['Duas retas de autovetores, que não são perpendiculares: a matriz não é auto-adjunta.', 'A matriz é auto-adjunta: os dois autovetores são perpendiculares.'],
    one: ['Autovalor duplo, com uma só reta de autovetores.', ''],
    all: ['', 'A matriz é um múltiplo da identidade: todo vetor é autovetor, com o mesmo autovalor. Os dois desenhados são uma escolha entre muitas.'],
    none: ['Os autovalores desta matriz não são reais: nenhum vetor, além do nulo, fica na própria reta.', ''],
  };

  /** Writes HTML into an element, unless it already holds it, and typesets its formulas (the spans of class "m"). */
  function note(element, html) {
    if (rendered.get(element) === html) return;
    rendered.set(element, html);
    element.innerHTML = html;
    for (const formula of element.querySelectorAll('.m')) C.math(formula, formula.textContent, false);
  }

  /** Vector, columns, result, lengths, angle, legends and notes: everything written that depends on the model. */
  function formulas() {
    const { A, v, u, columns } = model;
    const colors = { x: css('--serie-1'), y: css('--serie-2'), u: css('--serie-3') };
    const shown = Fm.columns(A, colors);
    tex($('vetor'), Fm.vector(v, colors));
    tex($('colunaX'), shown.x);
    tex($('colunaY'), shown.y);
    tex($('resultado'), Fm.result(A, v, u, colors));

    const angle = M.angle(v, u), factor = M.factor(v, u);
    $('comprimentoV').textContent = Fm.text(M.length(v));
    $('comprimentoU').textContent = Fm.text(M.length(u));
    $('angulo').textContent = angle === null ? 'não definido' : Fm.text(angle, 1) + '°';
    $('mesmaReta').hidden = factor === null;
    if (factor !== null) tex($('fator'), Fm.factor(factor), false);

    // |u> can take the place of |v> only if its coefficients are numbers the boxes of |v> accept.
    const button = $('reaplicar');
    button.disabled = !fits(u);
    button.title = fits(u) ? '' : 'Os coeficientes de |u⟩ passam de ' + M.LIMIT + ', o maior valor aceito num quadro.';

    // Eigenvalues and eigenvectors, when asked for.
    const eigen = model.eigen;
    $('secaoAuto').hidden = !eigen;
    $('saida').classList.toggle('movel', !!(eigen && eigen.movable));
    if (eigen) {
      const shown = Fm.eigen(eigen, css('--auto'));
      tex($('autoRegra'), shown.rule);
      if (shown.pairs) tex($('autoPares'), shown.pairs); else { $('autoPares').textContent = ''; rendered.delete($('autoPares')); }
      note($('autoNota'), EIGEN_NOTE[eigen.kind][eigen.symmetric ? 1 : 0] + (eigen.movable ? ' Arraste as pontas marcadas: no plano de <span class="m">\\ket{v}</span> os autovetores giram; no de <span class="m">\\ket{u}</span> os autovalores mudam.' : ''));
    }

    // Legends follow what the plots show.
    for (const item of document.querySelectorAll('.comAuto')) item.hidden = !eigen || !eigen.vectors.length;
    $('legFantasma').hidden = !model.ghost;
    $('legGrade').hidden = !model.grid;
    for (const item of document.querySelectorAll('.comReta')) item.hidden = model.line === null;
    for (const item of document.querySelectorAll('.textoReta')) item.textContent = model.lineName;

    // What the two planes show, in words, for those who cannot see them.
    $('entrada').setAttribute('aria-label', 'Plano x y com a seta do vetor ' + Fm.spoken('v', v) + '. Arraste, ou use as setas do teclado, para mudar o vetor.');
    $('saida').setAttribute('aria-label', 'Plano x y com a seta do vetor ' + Fm.spoken('u igual a A v', u) + '. Primeira coluna de A: ' + Fm.spoken('A x', columns.x) + '. Segunda coluna: ' + Fm.spoken('A y', columns.y) + '.');
    notes();
  }

  /** The note under the plane of |u>: shown when an arrow leaves what is drawn. */
  function notes() {
    const { v, u, columns } = model, [left, right] = plots;
    const first = { x: v.x * columns.x.x, y: v.x * columns.x.y };
    const inside = left.area.shows(v) && [u, first, columns.x, columns.y].every(p => right.area.shows(p)) && (!model.ghost || right.area.shows(v));
    $('fora').hidden = inside;
    $('fora').textContent = 'Há setas que saem do desenho' + (state.half < SCALES[SCALES.length - 1] ? ': aumente a escala.' : ', mesmo na maior escala.');
  }

  // ------------------------------------------------------------------------------------------ loop

  function tick() {
    let resized = false;
    for (const plot of plots) resized = plot.area.resize() || resized;
    if (stale) {
      compute();
      show();
      formulas();
    } else if (resized) notes();
    if (stale || resized) for (const plot of plots) plot.draw(model);
    stale = false;
    requestAnimationFrame(tick);
  }

  function start() {
    buildMenu();
    buildBoxes();
    buildScale();
    for (const element of document.querySelectorAll('.m')) C.math(element, element.textContent, element.tagName === 'DIV');

    const input = new G.Input($('entrada'));
    plots = [input, new G.Output($('saida'))];
    dragVector(input);
    dragEigenvalues(plots[1]);
    $('autovetores').addEventListener('change', event => { state.eigen = event.target.checked; stale = true; });
    $('grade').addEventListener('change', event => { state.grid = event.target.checked; stale = true; });
    $('fantasma').addEventListener('change', event => { state.ghost = event.target.checked; stale = true; });

    // The plots and the formulas take their colors from the page: redo them when the theme changes or the fonts arrive.
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { stale = true; });
    new MutationObserver(() => { stale = true; }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { stale = true; });

    applyEntry(Math.max(0, ENTRIES.findIndex(entry => entry.name === START.entry)));
    requestAnimationFrame(tick);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
