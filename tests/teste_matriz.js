// By Bruno Mota - METAbio
/**
 * Checks of js/matriz.js and js/formulas.js, and of the part of js/quadros.js that needs no browser.
 * Run from the folder of the project with:
 *
 *     node tests/teste_matriz.js
 *
 *  1. A|v> is the sum of its two terms, vx A|x> + vy A|y>; the columns are A|x> and A|y>; A is linear.
 *  2. Rotations keep lengths, turn every vector by the angle, compose by adding angles, and are exact at
 *     multiples of 90 degrees.
 *  3. Reflections undo themselves, keep the vectors of the mirror and reverse those perpendicular to it;
 *     two reflections make a rotation by twice the angle between the mirrors.
 *  4. Projections applied twice do nothing new, land on their line, and the projections on two perpendicular
 *     lines add up to the identity.
 *  5. rotationScale multiplies like complex numbers do.
 *  6. inverse() undoes the matrix, and is null exactly when the columns are parallel.
 *  7. angle() and factor().
 *  8. The menu: every entry gives a matrix over the whole range of its parameters; what each name claims holds;
 *     every matrix above the group of rotations is symmetric; the line drawn for a reflection or a projection is
 *     kept by the matrix.
 *  9. parse() reads what a user may type, and refuses the rest.
 * 10. Numbers are written with a decimal comma and without "-0"; every formula of the page is valid LaTeX for KaTeX.
 * 11. The small bar of a box changes its value by displacement, over hundredths, catching the multiples of one half.
 * 12. Eigenvalues and eigenvectors satisfy A e = l e; a symmetric matrix is rebuilt from them, whichever of its
 *     eigenvectors is named first; rotations have none, the shear has one line of them.
 * 13. The rotation to first order in the angle is the identity plus the angle times the rotation by 90 degrees, and
 *     n of them with the angle a / n tend to the rotation by a.
 */
'use strict';
const assert = require('assert');
const path = require('path');
const M = require('../js/matriz.js');
const Fm = require('../js/formulas.js');

let checks = 0;
const close = (got, expected, tolerance, what) => {
  checks++;
  assert.ok(Math.abs(got - expected) <= tolerance, `${what}: got ${got}, expected ${expected} (tolerance ${tolerance})`);
};
const same = (got, expected, what) => { checks++; assert.deepStrictEqual(got, expected, what); };
const ok = (condition, what) => { checks++; assert.ok(condition, what); };
const closeVector = (got, expected, tolerance, what) => { close(got.x, expected.x, tolerance, what + ', x'); close(got.y, expected.y, tolerance, what + ', y'); };
const closeMatrix = (got, expected, tolerance, what) => { for (const k of ['xx', 'xy', 'yx', 'yy']) close(got[k], expected[k], tolerance, what + ', ' + k); };

const X = { x: 1, y: 0 }, Y = { x: 0, y: 1 };
const vectors = [];
for (let x = -3; x <= 3; x += 1.5) for (let y = -3; y <= 3; y += 1.5) vectors.push({ x, y });
const matrices = [M.identity(), M.multiple(0), M.matrix(2, 1, 1, 2), M.matrix(0.3, -1.7, 2.2, 0.4), M.rotation(37), M.reflection(20), M.projection(70), M.shear(1.3), M.matrix(2, 1, 2, 1)];
const direction = degrees => ({ x: Math.cos(degrees * Math.PI / 180), y: Math.sin(degrees * Math.PI / 180) });

// 1. The rule the page draws, and linearity.
for (const A of matrices) {
  const c = M.columns(A);
  closeVector(M.apply(A, X), c.x, 0, 'A|x> is the first column');
  closeVector(M.apply(A, Y), c.y, 0, 'A|y> is the second column');
  for (const v of vectors) {
    const t = M.terms(A, v), u = M.apply(A, v);
    closeVector({ x: t.x.x + t.y.x, y: t.x.y + t.y.y }, u, 1e-11, 'sum of the two terms');
    closeVector(t.x, { x: v.x * c.x.x, y: v.x * c.x.y }, 1e-12, 'first term is vx times the first column');
    closeVector(t.y, { x: v.y * c.y.x, y: v.y * c.y.y }, 1e-12, 'second term is vy times the second column');
    const w = { x: 0.7, y: -1.9 }, a = 2.5, b = -0.6;
    const left = M.apply(A, { x: a * v.x + b * w.x, y: a * v.y + b * w.y }), Av = u, Aw = M.apply(A, w);
    closeVector(left, { x: a * Av.x + b * Aw.x, y: a * Av.y + b * Aw.y }, 1e-10, 'linearity');
  }
}
closeMatrix(M.product(M.matrix(1, 2, 3, 4), M.matrix(0, 1, 1, 0)), M.matrix(2, 1, 4, 3), 0, 'product: columns of B through A');
for (const A of matrices) for (const B of matrices) for (const v of [{ x: 1.3, y: -0.4 }, { x: -2, y: 2.5 }]) {
  closeVector(M.apply(M.product(A, B), v), M.apply(A, M.apply(B, v)), 1e-10, 'product is "B first, then A"');
}

// 2. Rotations.
same(M.rotation(90), { xx: 0, xy: -1, yx: 1, yy: 0 }, 'rotation by 90 degrees, exact');
same(M.rotation(180), M.multiple(-1), 'rotation by 180 degrees is minus the identity, exact');
same(M.rotation(0), M.identity(), 'rotation by zero');
same(M.rotation(-90), { xx: 0, xy: 1, yx: -1, yy: 0 }, 'rotation by -90 degrees, exact');
close(M.rotation(60).xx, 0.5, 0, 'cos 60 degrees is exactly one half');
for (let t = -180; t <= 180; t += 15) {
  const R = M.rotation(t);
  close(M.determinant(R), 1, 1e-11, 'determinant of a rotation');   // the elements are rounded to twelve places (see tidy)
  closeMatrix(M.product(R, M.rotation(-t)), M.identity(), 1e-11, 'a rotation is undone by the opposite rotation');
  closeMatrix(M.product(R, M.rotation(25)), M.rotation(t + 25), 1e-11, 'rotations compose by adding angles');
  for (const v of vectors) {
    if (M.length(v) === 0) continue;
    const u = M.apply(R, v);
    close(M.length(u), M.length(v), 1e-11, 'a rotation keeps the length');
    const turned = M.angle(v, u), expected = t === -180 ? 180 : t;
    close(turned, expected, 1e-9, `a rotation by ${t} turns every vector by that angle`);
  }
}

// 3. Reflections.
same(M.reflection(0), { xx: 1, xy: 0, yx: 0, yy: -1 }, 'reflection in the x axis, exact');
same(M.reflection(90), { xx: -1, xy: 0, yx: 0, yy: 1 }, 'reflection in the y axis, exact');
same(M.reflection(45), { xx: 0, xy: 1, yx: 1, yy: 0 }, 'reflection in the line y = x, exact');
for (let p = 0; p <= 180; p += 7.5) {
  const S = M.reflection(p), along = direction(p), across = direction(p + 90);
  close(M.determinant(S), -1, 1e-11, 'determinant of a reflection');
  ok(M.isSymmetric(S), 'a reflection is symmetric');
  closeMatrix(M.product(S, S), M.identity(), 1e-11, 'a reflection undoes itself');
  closeVector(M.apply(S, along), along, 1e-11, 'the mirror stays where it is');
  closeVector(M.apply(S, across), { x: -across.x, y: -across.y }, 1e-11, 'the perpendicular to the mirror is reversed');
  for (const v of vectors) close(M.length(M.apply(S, v)), M.length(v), 1e-11, 'a reflection keeps the length');
  for (const q of [0, 20, 45, 110]) closeMatrix(M.product(S, M.reflection(q)), M.rotation(2 * (p - q)), 1e-11, 'two reflections make a rotation');
}

// 4. Projections.
same(M.projection(0), { xx: 1, xy: 0, yx: 0, yy: 0 }, 'projection on the x axis, exact');
same(M.projection(90), { xx: 0, xy: 0, yx: 0, yy: 1 }, 'projection on the y axis, exact');
same(M.projection(45), { xx: 0.5, xy: 0.5, yx: 0.5, yy: 0.5 }, 'projection on the line y = x, exact');
for (let p = 0; p <= 180; p += 7.5) {
  const P = M.projection(p), along = direction(p), across = direction(p + 90);
  close(M.determinant(P), 0, 1e-11, 'determinant of a projection');
  ok(M.isSymmetric(P), 'a projection is symmetric');
  ok(M.inverse(P) === null, 'a projection has no inverse');
  closeMatrix(M.product(P, P), P, 1e-11, 'projecting twice is projecting once');
  closeMatrix({ xx: P.xx + M.projection(p + 90).xx, xy: P.xy + M.projection(p + 90).xy, yx: P.yx + M.projection(p + 90).yx, yy: P.yy + M.projection(p + 90).yy },
    M.identity(), 1e-11, 'the projections on two perpendicular lines add up to the identity');
  for (const v of vectors) {
    const u = M.apply(P, v);
    close(u.x * across.x + u.y * across.y, 0, 1e-11, 'the result is on the line');
    close(u.x * along.x + u.y * along.y, v.x * along.x + v.y * along.y, 1e-11, 'the component along the line is kept');
  }
}

// 5. A complex number r e^(i t) = a + i b as the matrix  a -b ; b a .
for (const [r, t] of [[1.5, 30], [2, -120], [0.5, 90], [0, 10]]) for (const [s, w] of [[1, 45], [3, 170]]) {
  const Z = M.rotationScale(r, t), W = M.rotationScale(s, w);
  close(Z.xx, Z.yy, 0, 'a on the diagonal'); close(Z.xy, -Z.yx, 0, '-b and b off the diagonal');
  const a = Z.xx, b = Z.yx, c = W.xx, d = W.yx;
  closeMatrix(M.product(Z, W), M.matrix(a * c - b * d, -(a * d + b * c), a * d + b * c, a * c - b * d), 1e-11, 'the product of the matrices is the matrix of the product');
  closeMatrix(M.product(Z, W), M.rotationScale(r * s, t + w), 1e-11, 'moduli multiply and angles add');
  close(M.determinant(Z), r * r, 1e-11, 'the determinant is the squared modulus');
}

// 6. The inverse.
for (const A of matrices) {
  const inverse = M.inverse(A), singular = Math.abs(A.xx * A.yy - A.xy * A.yx) < 1e-12;
  ok((inverse === null) === singular, 'inverse() is null exactly for a singular matrix');
  if (inverse) { closeMatrix(M.product(A, inverse), M.identity(), 1e-10, 'A times its inverse'); closeMatrix(M.product(inverse, A), M.identity(), 1e-10, 'the inverse times A'); }
}

// 7. Angle between two vectors; the factor of two vectors on the same line.
same(M.angle(X, Y), 90, 'from |x> to |y>'); same(M.angle(Y, X), -90, 'from |y> to |x>');
same(M.angle(X, { x: -2, y: 0 }), 180, 'opposite vectors'); same(M.angle(X, { x: 3, y: 0 }), 0, 'same direction');
same(M.angle(X, { x: 0, y: 0 }), null, 'no angle to the zero vector'); same(M.angle({ x: 0, y: 0 }, X), null, 'no angle from the zero vector');
same(M.factor({ x: 1, y: 1 }, { x: 3, y: 3 }), 3, 'factor 3'); same(M.factor({ x: 1, y: -2 }, { x: -2, y: 4 }), -2, 'factor -2');
same(M.factor({ x: 2, y: 1 }, { x: 0, y: 0 }), 0, 'factor 0'); same(M.factor({ x: 2, y: 1 }, { x: -1, y: 2 }), null, 'perpendicular: no factor');
same(M.factor({ x: 0, y: 0 }, { x: 1, y: 0 }), null, 'no factor for the zero vector');
same(M.factor({ x: 2, y: 1 }, { x: 2, y: 1.001 }), null, 'almost on the line is not on the line');

// 8. The menu.
const entries = M.entries();
ok(entries.length === M.MENU.reduce((n, g) => n + g.entries.length, 0) && entries.length >= 15, 'entries() lists the whole menu');
same(new Set(entries.map(e => e.name)).size, entries.length, 'no two entries with the same name');
const groups = M.MENU.map(g => g.group), firstNotSymmetric = groups.indexOf('Rotações');
ok(firstNotSymmetric > 0, 'the group of rotations exists');
const byName = name => { const entry = entries.find(e => e.name === name); assert.ok(entry, 'entry "' + name + '"'); return entry; };
/** Every combination of the two ends and the default value of the parameters of an entry, and a few values between. */
function samples(entry) {
  let list = [{}];
  for (const parameter of entry.params || []) {
    const values = [parameter.min, parameter.max, parameter.value, parameter.min + 0.37 * (parameter.max - parameter.min), ...(parameter.marks || [])];
    list = list.flatMap(p => values.map(value => Object.assign({}, p, { [parameter.id]: value })));
  }
  return list;
}
for (const entry of entries) {
  same(Object.keys(M.defaults(entry)).length, (entry.params || []).length, 'defaults of ' + entry.name);
  for (const parameter of entry.params || []) {
    ok(parameter.min < parameter.max && parameter.value >= parameter.min && parameter.value <= parameter.max, 'range of ' + parameter.id + ' in ' + entry.name);
    close(parameter.value / parameter.step, Math.round(parameter.value / parameter.step), 1e-9, 'the default of ' + parameter.id + ' is on the grid of its slider');
    for (const mark of parameter.marks) ok(mark >= parameter.min && mark <= parameter.max, 'mark of ' + parameter.id + ' inside its range');
  }
  for (const p of samples(entry)) {
    const A = entry.matrix(p);
    for (const k of ['xx', 'xy', 'yx', 'yy']) ok(Number.isFinite(A[k]) && Math.abs(A[k]) <= M.LIMIT && !Object.is(A[k], -0), `element ${k} of ${entry.name}`);
    if (groups.indexOf(entry.group) < firstNotSymmetric) ok(M.isSymmetric(A), entry.name + ' is symmetric');
    if (entry.line) {
      const along = direction(entry.line(p));
      const kept = M.factor(along, M.apply(A, along));
      ok(kept !== null, 'the line drawn for ' + entry.name + ' is kept by the matrix');
      close(kept, 1, 1e-11, 'the vectors of the line drawn for ' + entry.name + ' are not changed');
    }
  }
}
// Names that state the elements: "(a, b; c, d)" is the matrix with rows a b and c d.
for (const entry of entries) {
  const stated = /\((−?[\d,]+), (−?[\d,]+); (−?[\d,]+), (−?[\d,]+)\)/.exec(entry.name);
  if (!stated) continue;
  const numbers = stated.slice(1).map(s => Number(s.replace('−', '-').replace(',', '.')));
  same(entry.matrix({}), M.matrix(...numbers), 'the elements stated in the name of ' + entry.name);
}
same(byName('Identidade').matrix({}), M.identity(), 'identity');
same(byName('Matriz nula').matrix({}), M.multiple(0), 'zero matrix');
same(byName('Rotação de 90°').matrix({}), M.rotation(90), 'menu rotation by 90');
same(byName('Rotação de 180°').matrix({}), M.multiple(-1), 'menu rotation by 180');
same(byName('Reflexão na reta y = x').matrix({}), M.matrix(0, 1, 1, 0), 'reflection in y = x swaps the components');
same(byName('Multiplicação por um número c').matrix({ c: -1 }), M.rotation(180), 'c = -1 is the rotation by 180');
// The directions each self-adjoint example keeps, and their factors: two perpendicular directions each.
for (const [name, v1, c1, v2, c2] of [
  ['Auto-adjunta (2, 1; 1, 2)', { x: 1, y: 1 }, 3, { x: 1, y: -1 }, 1],
  ['Auto-adjunta (1, 2; 2, 1)', { x: 1, y: 1 }, 3, { x: 1, y: -1 }, -1],
  ['Auto-adjunta (2, 2; 2, −1)', { x: 2, y: 1 }, 3, { x: 1, y: -2 }, -2],
]) {
  const A = byName(name).matrix({});
  same(M.factor(v1, M.apply(A, v1)), c1, name + ': first direction'); same(M.factor(v2, M.apply(A, v2)), c2, name + ': second direction');
  same(v1.x * v2.x + v1.y * v2.y, 0, name + ': the two directions are perpendicular');
  same(M.factor({ x: 1, y: 0 }, M.apply(A, { x: 1, y: 0 })), null, name + ': |x> is not kept on its line');
}
{
  const A = byName('Colunas paralelas (2, 1; 2, 1)').matrix({});
  same(M.determinant(A), 0, 'parallel columns: zero determinant'); ok(M.inverse(A) === null, 'parallel columns: no inverse');
  for (const v of vectors) { const u = M.apply(A, v); close(u.x, u.y, 0, 'parallel columns: every result is on the line y = x'); }
  const S = byName('Cisalhamento').matrix({ k: 1 });
  same(S, M.matrix(1, 1, 0, 1), 'shear'); ok(!M.isSymmetric(S), 'the shear is not symmetric');
  same(M.factor({ x: 1, y: 0 }, M.apply(S, { x: 1, y: 0 })), 1, 'the shear keeps |x>');
}

// 9. What a user may type.
for (const [typed, value] of [['2', 2], ['-1', -1], ['−1', -1], ['0,5', 0.5], ['0.5', 0.5], [',5', 0.5], ['2,', 2], [' 1 / 2 ', 0.5], ['-3/4', -0.75], ['+1,5', 1.5], ['10', 10], ['-0', 0], ['1/-2', -0.5]]) {
  same(M.parse(typed), value, 'parse("' + typed + '")');
}
for (const typed of ['', '-', ',', 'a', '1e3', '1/0', '1/2/3', '2x', '10,1', '-11', '1,2,3', '--1']) same(M.parse(typed), null, 'parse("' + typed + '") is refused');
ok(!Object.is(M.parse('-0'), -0), 'no -0 from parse');

// 10. Numbers and formulas.
for (const [v, text] of [[2, '2'], [-1, '−1'], [0.5, '0,5'], [0.8660254, '0,866'], [-0.0004, '0'], [1 / 3, '0,333'], [-2.5, '−2,5'], [1e-13, '0'], [9.9996, '10']]) same(Fm.text(v), text, 'text(' + v + ')');
same(Fm.field(-0.5), '-0,5', 'field() uses the minus sign of the keyboard'); same(Fm.tex(-0.5), '-0{,}5', 'tex()');
same(Fm.fixed(2, 1), '2,0', 'fixed'); same(Fm.fixed(-0.04, 1), '0,0', 'fixed without -0'); same(Fm.fixed(-30, 0), '−30', 'fixed, negative');
for (const typed of ['2', '-1', '0,5', '-0,866', '0,333']) same(Fm.field(M.parse(typed)), typed, 'a field shows what was typed: ' + typed);
same(Fm.combination(2, 'a', -1, 'b'), '2\\,a - 1\\,b', 'the sign of the second coefficient goes into the operator');
same(Fm.combination(-2, 'a', 1, 'b'), '-2\\,a + 1\\,b', 'the first coefficient keeps its sign');
same(Fm.combination(0, 'a', -0.0001, 'b'), '0\\,a + 0\\,b', 'a coefficient shown as zero has no sign');
{
  const katex = require(path.join('..', 'vendor', 'katex', 'katex.min.js'));
  const render = (source, display) => { checks++; return katex.renderToString(source, { throwOnError: true, strict: 'error', displayMode: !!display }); };
  const colors = { x: '#2a78d6', y: '#eb6834', u: '#1baf7a' };
  for (const entry of entries) for (const p of [M.defaults(entry)]) for (const v of [{ x: 2, y: 1 }, { x: -1.5, y: -0.3 }, { x: 0, y: 0 }]) {
    const A = entry.matrix(p), u = M.apply(A, v), columns = Fm.columns(A, colors);
    for (const source of [Fm.vector(v, colors), columns.x, columns.y, Fm.result(A, v, u, colors)]) render(source, true);
    const c = M.factor(v, u);
    if (c !== null) render(Fm.factor(c));
  }
  for (const entry of entries) for (const parameter of entry.params || []) render(parameter.symbol);
  const shown = Fm.result(M.rotation(90), { x: 2, y: 1 }, { x: -1, y: 2 }, colors);
  ok(shown.includes('2\\,\\bigl(0\\,\\ket{x} + 1\\,\\ket{y}\\bigr)') && shown.includes('+ 1\\,\\bigl(-1\\,\\ket{x} + 0\\,\\ket{y}\\bigr)') && shown.includes('-1\\,\\ket{x} + 2\\,\\ket{y}'),
    'the result shows each coefficient times its column, then the sum');
  ok(Fm.vector({ x: 2, y: -1.5 }, colors).includes('\\textcolor{#2a78d6}{2\\,\\ket{x}} - \\textcolor{#eb6834}{1{,}5\\,\\ket{y}}'), 'the vector, each term in its color');
  same(Fm.spoken('v', { x: 2, y: -1 }), 'v, com 2 em x e −1 em y', 'spoken()');
}

// 11. The small bar of a box (js/quadros.js): the value after a drag, and after an arrow key.
{
  const Q = require('../js/quadros.js');
  same(Q.slid(0, 50, false), 1, 'fifty pixels up add 1');
  same(Q.slid(0, -25, false), -0.5, 'twenty-five pixels down subtract one half');
  same(Q.slid(0, 13, false), 0.26, 'the value moves over hundredths');
  same(Q.slid(1, -1, false), 1, 'within the catch of a multiple of one half the value is that multiple');
  same(Q.slid(1, -2, false), 0.96, 'outside the catch it is not');
  same(Q.slid(0, 10, true), 1, 'five times as fast with Shift');
  same(Q.slid(9.9, 400, false), M.LIMIT, 'the value stops at the limit'); same(Q.slid(-9.9, -400, false), -M.LIMIT, 'and at minus the limit');
  ok(!Object.is(Q.slid(0.01, -1, false), -0), 'no -0 from the bar');
  for (let pixels = -300; pixels <= 300; pixels++) {
    const value = Q.slid(0.37, pixels, false);
    close(value * 100, Math.round(value * 100), 1e-9, 'every value reached by the bar is a hundredth');
    ok(Math.abs(value - (0.37 + pixels * Q.RATE)) <= Q.CATCH + 1e-9, 'and within the catch of where the pointer is');
  }
  same(Q.stepped(0.866, 1, false), 1, 'an arrow key moves to the next tenth'); same(Q.stepped(1, -1, false), 0.9, 'and back');
  same(Q.stepped(1, 1, true), 2, 'by one with Shift'); same(Q.stepped(M.LIMIT, 1, false), M.LIMIT, 'not beyond the limit');
}

// 12. Eigenvalues and eigenvectors.
{
  const symmetric = [];
  for (const a of [-2, 0, 0.5, 3]) for (const b of [-1.5, 0, 0.3, 2]) for (const d of [-1, 0, 2.5]) symmetric.push(M.matrix(a, b, b, d));
  for (const A of symmetric.concat([M.matrix(2, 1, 0, 3), M.matrix(2, 1, 2, 1), M.shear(1), M.matrix(1, 2, 0.5, -1)])) {
    const e = M.eigen(A), tag = JSON.stringify(A);
    ok(e.kind !== 'none', 'real eigenvalues of ' + tag);
    e.vectors.forEach((vector, i) => {
      close(M.length(vector), 1, 1e-11, 'unit eigenvector of ' + tag);
      closeVector(M.apply(A, vector), { x: e.values[i] * vector.x, y: e.values[i] * vector.y }, 1e-10, 'A e = l e for ' + tag);
      ok(vector.x > 0 || (vector.x === 0 && vector.y > 0), 'the eigenvector points to the right, or up: ' + tag);
    });
    if (e.kind === 'two') { ok(e.values[0] > e.values[1], 'eigenvalues in decreasing order'); close(e.values[0] + e.values[1], A.xx + A.yy, 1e-10, 'their sum is the trace'); close(e.values[0] * e.values[1], M.determinant(A), 1e-10, 'their product is the determinant'); }
    if (e.kind === 'two' && M.isSymmetric(A)) close(e.vectors[0].x * e.vectors[1].x + e.vectors[0].y * e.vectors[1].y, 0, 1e-11, 'the eigenvectors of a symmetric matrix are perpendicular');
  }
  for (const A of symmetric) {
    for (const near of [undefined, 0, 37, -120, 170]) {
      const f = M.decompose(A, near);
      closeMatrix(M.spectral(f.l1, f.l2, f.phi), A, 1e-10, 'spectral(decompose(A)) is A');
      ok(f.phi > -180 && f.phi <= 180, 'the angle is brought to (-180, 180]');
      if (near !== undefined && f.l1 !== f.l2) ok(Math.abs(M.wrap(f.phi - near)) <= 45 + 1e-9, 'the first eigenvector is the one closest to the angle given');
      if (near === undefined && f.l1 !== f.l2) ok(f.l1 > f.l2 && f.phi > -90 && f.phi <= 90, 'with no angle given, the first eigenvalue is the larger one');
    }
  }
  same(M.decompose(M.matrix(2, 1, 1, 2)), { phi: 45, l1: 3, l2: 1 }, 'decompose (2, 1; 1, 2)');
  same(M.decompose(M.matrix(2, 1, 1, 2), 120), { phi: 135, l1: 1, l2: 3 }, 'the same, named from the other eigenvector');
  same(M.decompose(M.multiple(2), 33), { phi: 33, l1: 2, l2: 2 }, 'equal eigenvalues: the angle given is kept');
  same(M.spectral(3, 1, 45), M.matrix(2, 1, 1, 2), 'spectral, exact'); same(M.spectral(1, -1, 0), M.reflection(0), 'a reflection has eigenvalues 1 and -1');
  for (const p of [0, 30, 77, 135]) { closeMatrix(M.spectral(1, -1, p), M.reflection(p), 1e-11, 'reflection as spectral'); closeMatrix(M.spectral(1, 0, p), M.projection(p), 1e-11, 'projection as spectral'); closeMatrix(M.spectral(2, 2, p), M.multiple(2), 1e-11, 'equal eigenvalues give a multiple of the identity'); }
  same(M.eigen(M.rotation(30)).kind, 'none', 'a rotation by 30 degrees has no real eigenvector');
  same(M.eigen(M.rotation(180)), { kind: 'all', values: [-1], vectors: [] }, 'the rotation by 180 degrees is minus the identity');
  same(M.eigen(M.shear(1)), { kind: 'one', values: [1], vectors: [{ x: 1, y: 0 }] }, 'the shear has a single line of eigenvectors');
  same(M.eigen(M.multiple(0)).kind, 'all', 'the zero matrix'); same(M.eigen(M.matrix(2, 1, 0, 3)).values, [3, 2], 'a triangular matrix has its diagonal as eigenvalues');
  same(M.eigen(M.matrix(2, 1, 2, 1)).values, [3, 0], 'parallel columns: one eigenvalue is zero');
  same(M.wrap(190), -170, 'wrap'); same(M.wrap(-180), 180, 'wrap at the end'); same(M.wrap(720), 0, 'wrap of two turns');
  const katex = require(path.join('..', 'vendor', 'katex', 'katex.min.js'));
  for (const A of [M.matrix(2, 1, 1, 2), M.shear(1), M.rotation(30), M.multiple(2), M.matrix(2, 1, 0, 3)]) {
    const shown = Fm.eigen(M.eigen(A), '#c0399f');
    for (const source of [shown.rule, shown.pairs]) if (source) { checks++; katex.renderToString(source, { throwOnError: true, strict: 'error', displayMode: true }); }
    same(!!shown.pairs, M.eigen(A).kind !== 'none', 'pairs are shown exactly when there are real eigenvalues');
  }
  same(byName('Auto-adjunta, por autovalores e autovetores').matrix({ l1: 3, l2: 1, phi: 45 }), M.matrix(2, 1, 1, 2), 'the menu entry built from eigenvalues and eigenvectors');
}

// 13. The rotation to first order in the angle (radians): the identity plus the angle times the rotation by 90 degrees.
{
  const degrees = t => t * 180 / Math.PI, J = M.rotation(90);
  for (const t of [-1, -0.3, 0, 0.01, 0.2, 1]) {
    const L = M.linearRotation(t), R = M.rotation(degrees(t));
    closeMatrix(L, M.matrix(1 + t * J.xx, t * J.xy, t * J.yx, 1 + t * J.yy), 0, 'linearRotation(t) = 1 + t J');
    for (const k of ['xx', 'xy', 'yx', 'yy']) ok(Math.abs(L[k] - R[k]) <= Math.abs(t) ** 2 / 2 + 1e-12, 'it differs from the rotation only at second order');
    close(M.determinant(L), 1 + t * t, 1e-12, 'its determinant is 1 + t^2');
    same(M.eigen(L).kind, t === 0 ? 'all' : 'none', 'no real eigenvector, unless t = 0');
    close(M.length(M.apply(L, { x: 2, y: 1 })), Math.sqrt(5 * (1 + t * t)), 1e-11, 'lengths grow by sqrt(1 + t^2)');
  }
  // Applied n times with the angle a / n it tends to the rotation by a: the error falls as n grows.
  const a = 1, errors = [10, 100, 1000].map(n => {
    let P = M.identity();
    for (let i = 0; i < n; i++) P = M.product(M.linearRotation(a / n), P);
    const R = M.rotation(degrees(a));
    return Math.max(...['xx', 'xy', 'yx', 'yy'].map(k => Math.abs(P[k] - R[k])));
  });
  ok(errors[0] < 0.06 && errors[1] < errors[0] / 8 && errors[2] < errors[1] / 8, 'n small rotations make the rotation: errors ' + errors.join(', '));
  same(byName('Rotação linearizada (1ª ordem em θ)').matrix({ theta: 0.2 }), M.matrix(1, -0.2, 0.2, 1), 'the menu entry');
}

console.log(`teste_matriz: ${checks} checks passed`);
