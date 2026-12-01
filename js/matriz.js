// By Bruno Mota - METAbio
/**
 * The model of the page: a real 2 x 2 matrix A acting on a vector of the plane.
 *
 * A vector is written in the basis |x>, |y>, two perpendicular arrows of unit length:
 *
 *     |v> = vx |x> + vy |y> ,
 *
 * and stored as {x, y}.  The matrix is defined by what it does to the two basis vectors,
 *
 *     A|x> = Axx |x> + Ayx |y> ,        A|y> = Axy |x> + Ayy |y> ,
 *
 * and stored as {xx, xy, yx, yy}: the first index names the component of the result, the second the basis
 * vector A acts on.  Written as a table,
 *
 *     A = | Axx  Axy |
 *         | Ayx  Ayy | ,
 *
 * its first column holds the components of A|x> and its second column those of A|y>.  A is linear, so
 *
 *     |u> = A|v> = vx A|x> + vy A|y> = (Axx vx + Axy vy) |x> + (Ayx vx + Ayy vy) |y> :
 *
 * the coefficient of each basis vector multiplies the corresponding column.  This is what the page draws.
 *
 * Families of matrices (angles in degrees, counted counterclockwise from |x>):
 *
 *     multiple(c)          c times the identity
 *     diagonal(a, d)       a along |x>, d along |y>
 *     rotation(t)          cos t  -sin t ;  sin t   cos t
 *     reflection(p)        cos 2p  sin 2p ;  sin 2p  -cos 2p      mirror: the line through the origin at angle p
 *     projection(p)        cos^2 p  cos p sin p ;  cos p sin p  sin^2 p     orthogonal projection on that line
 *     shear(k)             1  k ;  0  1
 *     rotationScale(r, t)  r rotation(t): the matrix of the multiplication by the complex number r e^(i t),
 *                          a + i b written as  a  -b ;  b  a
 *     linearRotation(t)    1  -t ;  t  1 , with t in radians: the rotation by t to first order in t, that is, the
 *                          identity plus t times the rotation by 90 degrees (the generator of the rotations)
 *     spectral(l1, l2, p)  the symmetric matrix with eigenvalues l1 and l2 and unit eigenvectors at the angles p and
 *                          p + 90: rotation(p) diagonal(l1, l2) rotation(-p)
 *
 * What is here:
 *   apply(A, v), columns(A), terms(A, v)       |u>, the two columns, and the two terms vx A|x> and vy A|y>
 *   product(A, B)                              the matrix of "B first, then A"
 *   determinant(A), inverse(A), isSymmetric(A)
 *   length(v), angle(v, u), factor(v, u)       |v|, the angle from v to u, and c if u = c v
 *   eigen(A), decompose(A, near)               real eigenvalues and eigenvectors; the same for a symmetric matrix, as
 *                                              the angle of the first eigenvector and the two eigenvalues
 *   the families above, MENU (the matrices offered by the page) and entries() (the same, as one list)
 *   parse(text)                                a number typed by the user
 *
 * No browser objects are used: the file also loads in node, where tests/teste_matriz.js checks it.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Matriz = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Largest modulus accepted for a matrix element typed by the user. */
  const LIMIT = 10;
  /** Relative tolerance within which two directions count as the same, and a determinant as zero. */
  const TOLERANCE = 1e-9;

  /**
   * v rounded to twelve decimal places, with -0 turned into 0.  The sines and cosines of the families pass
   * through it, so that cos 90 deg is 0 and cos 60 deg is 0.5, and not a rounding error away from them.
   */
  const tidy = v => Math.round(v * 1e12) / 1e12 || 0;

  const cos = degrees => Math.cos(degrees * Math.PI / 180);
  const sin = degrees => Math.sin(degrees * Math.PI / 180);

  /** A matrix from its four elements, row by row. */
  const matrix = (xx, xy, yx, yy) => ({ xx: tidy(xx), xy: tidy(xy), yx: tidy(yx), yy: tidy(yy) });

  // ------------------------------------------------------------------------------------------ action

  /** |u> = A|v>. */
  function apply(A, v) {
    return { x: tidy(A.xx * v.x + A.xy * v.y), y: tidy(A.yx * v.x + A.yy * v.y) };
  }

  /** The two columns of A: {x: A|x>, y: A|y>}. */
  function columns(A) {
    return { x: { x: A.xx, y: A.yx }, y: { x: A.xy, y: A.yy } };
  }

  /** The two terms of A|v>: {x: vx A|x>, y: vy A|y>}.  Their sum is apply(A, v). */
  function terms(A, v) {
    return { x: { x: tidy(v.x * A.xx), y: tidy(v.x * A.yx) }, y: { x: tidy(v.y * A.xy), y: tidy(v.y * A.yy) } };
  }

  /** The matrix C = A B: C|v> = A(B|v>).  Its columns are A applied to the columns of B. */
  function product(A, B) {
    const c = columns(B), x = apply(A, c.x), y = apply(A, c.y);
    return matrix(x.x, y.x, x.y, y.y);
  }

  function determinant(A) {
    return tidy(A.xx * A.yy - A.xy * A.yx);
  }

  /** The inverse of A, or null if the determinant is zero within TOLERANCE of the size of its two terms. */
  function inverse(A) {
    const d = A.xx * A.yy - A.xy * A.yx;
    if (Math.abs(d) <= TOLERANCE * (Math.abs(A.xx * A.yy) + Math.abs(A.xy * A.yx)) || d === 0) return null;
    return matrix(A.yy / d, -A.xy / d, -A.yx / d, A.xx / d);
  }

  /** True if Axy = Ayx: in the basis |x>, |y> that is what makes a real matrix self-adjoint. */
  function isSymmetric(A) {
    return Math.abs(A.xy - A.yx) <= TOLERANCE * Math.max(1, Math.abs(A.xy), Math.abs(A.yx));
  }

  // ------------------------------------------------------------------------------------------ measures

  function length(v) {
    return Math.hypot(v.x, v.y);
  }

  /**
   * The angle from v to u in degrees, counterclockwise positive, in (-180, 180]; null if either is the zero vector.
   */
  function angle(v, u) {
    if (length(v) === 0 || length(u) === 0) return null;
    const degrees = Math.atan2(v.x * u.y - v.y * u.x, v.x * u.x + v.y * u.y) * 180 / Math.PI;
    return tidy(degrees === -180 ? 180 : degrees);
  }

  /**
   * The number c such that u = c v, or null if there is none (u is not on the line of v), or if v is zero.
   * u counts as being on the line of v when the area of the parallelogram of the two is below TOLERANCE times
   * the product of their lengths.
   */
  function factor(v, u) {
    const lv = length(v), lu = length(u);
    if (lv === 0) return null;
    if (Math.abs(v.x * u.y - v.y * u.x) > TOLERANCE * lv * Math.max(lu, lv)) return null;
    return tidy((v.x * u.x + v.y * u.y) / (lv * lv));
  }

  // ------------------------------------------------------------------------------------------ eigenvectors

  /** The unit vector e with (A - l) e = 0, pointing to the right (up, if it is vertical); l is an eigenvalue of A. */
  function eigenvector(A, l) {
    // e is perpendicular to both rows of A - l, (Axx - l, Axy) and (Ayx, Ayy - l); the longer row gives it best.
    const first = [A.xx - l, A.xy], second = [A.yx, A.yy - l];
    const row = Math.hypot(first[0], first[1]) >= Math.hypot(second[0], second[1]) ? first : second;
    const norm = Math.hypot(row[0], row[1]), sign = (-row[1] < 0 || (row[1] === 0 && row[0] < 0)) ? -1 : 1;
    return { x: tidy(sign * -row[1] / norm), y: tidy(sign * row[0] / norm) };
  }

  /**
   * The real eigenvalues and eigenvectors of A, that is, the numbers l and unit vectors e with A e = l e:
   *   {kind: 'two', values: [l1, l2], vectors: [e1, e2]}    two lines of eigenvectors, l1 > l2
   *   {kind: 'one', values: [l], vectors: [e]}              a double eigenvalue with a single line of eigenvectors
   *   {kind: 'all', values: [l], vectors: []}               A is l times the identity: every vector is an eigenvector
   *   {kind: 'none', values: [], vectors: []}               the eigenvalues are not real
   * The eigenvalues are the roots of l^2 - (Axx + Ayy) l + det A = 0, whose discriminant is
   * (Axx - Ayy)^2 + 4 Axy Ayx.  It counts as zero within TOLERANCE of the sum of the squares of the elements.
   */
  function eigen(A) {
    const trace = A.xx + A.yy, size = A.xx * A.xx + A.xy * A.xy + A.yx * A.yx + A.yy * A.yy;
    const discriminant = (A.xx - A.yy) * (A.xx - A.yy) + 4 * A.xy * A.yx;
    if (discriminant < -TOLERANCE * size) return { kind: 'none', values: [], vectors: [] };
    if (discriminant <= TOLERANCE * size) {
      const l = tidy(trace / 2), small = Math.sqrt(TOLERANCE * size);
      if (Math.abs(A.xy) <= small && Math.abs(A.yx) <= small) return { kind: 'all', values: [l], vectors: [] };
      return { kind: 'one', values: [l], vectors: [eigenvector(A, l)] };
    }
    const root = Math.sqrt(discriminant), l1 = (trace + root) / 2, l2 = (trace - root) / 2;
    return { kind: 'two', values: [tidy(l1), tidy(l2)], vectors: [eigenvector(A, l1), eigenvector(A, l2)] };
  }

  /** An angle in degrees brought to (-180, 180]. */
  const wrap = degrees => { const w = ((degrees % 360) + 540) % 360 - 180; return w === -180 ? 180 : w; };

  /**
   * A symmetric matrix as {phi, l1, l2}, with A = spectral(l1, l2, phi): l1 and l2 are its eigenvalues, and its
   * unit eigenvectors are at the angles phi and phi + 90 degrees.  phi is defined up to multiples of 90 degrees (a
   * turn of 90 degrees swaps l1 and l2).  With `near` (degrees), the one returned is the closest to it, so that the
   * two eigenvectors keep their names while the matrix changes little by little; without it, l1 is the larger
   * eigenvalue and phi is in (-90, 90].  When l1 = l2 every direction is an eigenvector, and phi = near (or 0).
   */
  function decompose(A, near) {
    const scale = Math.max(Math.abs(A.xx), Math.abs(A.yy), Math.abs(A.xy));
    if (Math.abs(A.xy) <= TOLERANCE * scale && Math.abs(A.xx - A.yy) <= TOLERANCE * scale) return { phi: wrap(near || 0), l1: A.xx, l2: A.yy };
    const base = 0.5 * Math.atan2(2 * A.xy, A.xx - A.yy) * 180 / Math.PI;      // the eigenvector of the larger eigenvalue
    let phi = base, least = Infinity;
    if (near !== undefined) for (const k of [0, -1, 1, -2]) {
      const distance = Math.abs(wrap(base + 90 * k - near));
      if (distance < least - 1e-9) { least = distance; phi = base + 90 * k; }
    }
    phi = tidy(wrap(phi));
    const c = cos(phi), sn = sin(phi), l1 = A.xx * c * c + 2 * A.xy * sn * c + A.yy * sn * sn;
    return { phi, l1: tidy(l1), l2: tidy(A.xx + A.yy - l1) };
  }

  // ------------------------------------------------------------------------------------------ families

  const identity = () => matrix(1, 0, 0, 1);
  const multiple = c => matrix(c, 0, 0, c);
  const diagonal = (a, d) => matrix(a, 0, 0, d);
  const rotation = t => matrix(cos(t), -sin(t), sin(t), cos(t));
  const reflection = p => matrix(cos(2 * p), sin(2 * p), sin(2 * p), -cos(2 * p));
  const projection = p => matrix(cos(p) * cos(p), cos(p) * sin(p), cos(p) * sin(p), sin(p) * sin(p));
  const shear = k => matrix(1, k, 0, 1);
  const rotationScale = (r, t) => matrix(r * cos(t), -r * sin(t), r * sin(t), r * cos(t));
  const linearRotation = t => matrix(1, -t, t, 1);
  const spectral = (l1, l2, p) => matrix(l1 * cos(p) * cos(p) + l2 * sin(p) * sin(p), (l1 - l2) * sin(p) * cos(p), (l1 - l2) * sin(p) * cos(p), l1 * sin(p) * sin(p) + l2 * cos(p) * cos(p));

  // ------------------------------------------------------------------------------------------ menu

  /** A parameter of a family: what the slider of the page needs.  `marks` are values the slider catches on. */
  const angleParameter = (id, symbol, name, min, max, value, marks) =>
    ({ id, symbol, name, unit: '°', min, max, step: 1, value, decimals: 0, marks });
  const numberParameter = (id, symbol, name, min, max, value, marks) =>
    ({ id, symbol, name, unit: '', min, max, step: 0.1, value, decimals: 1, marks });

  const TURN = [-135, -90, -45, 0, 45, 90, 135];      // marks of an angle of rotation
  const LINE = [0, 45, 90, 135];                      // marks of the angle of a line through the origin

  /**
   * The matrices offered by the page, in groups.  Each entry has
   *   name      as shown in the menu (Portuguese)
   *   params    the parameters of the family, if any (see angleParameter)
   *   matrix    p -> the matrix, p holding the value of each parameter by id
   *   line      p -> angle (degrees) of a line the page draws through the origin: the mirror of a reflection,
   *             the line of a projection; absent if there is none
   * Every matrix above the group 'Rotações' is symmetric; tests/teste_matriz.js checks that, and what each
   * name claims.
   */
  const MENU = [
    { group: 'Básicas', entries: [
      { name: 'Identidade', matrix: () => identity() },
      { name: 'Matriz nula', matrix: () => multiple(0) },
      { name: 'Multiplicação por um número c', params: [numberParameter('c', 'c', 'número', -2, 3, 2, [-1, 0, 1])], matrix: p => multiple(p.c) },
      { name: 'Escalas diferentes em x e em y', params: [numberParameter('a', 'a', 'escala em x', -3, 3, 2, [-1, 0, 1]), numberParameter('d', 'd', 'escala em y', -3, 3, 0.5, [-1, 0, 1])], matrix: p => diagonal(p.a, p.d) },
    ] },
    { group: 'Reflexões', entries: [
      { name: 'Reflexão no eixo x', matrix: () => reflection(0), line: () => 0 },
      { name: 'Reflexão no eixo y', matrix: () => reflection(90), line: () => 90 },
      { name: 'Reflexão na reta y = x', matrix: () => reflection(45), line: () => 45 },
      { name: 'Reflexão na reta de ângulo φ', params: [angleParameter('phi', '\\varphi', 'ângulo da reta', 0, 180, 30, LINE)], matrix: p => reflection(p.phi), line: p => p.phi },
    ] },
    { group: 'Projeções', entries: [
      { name: 'Projeção no eixo x', matrix: () => projection(0), line: () => 0 },
      { name: 'Projeção no eixo y', matrix: () => projection(90), line: () => 90 },
      { name: 'Projeção na reta de ângulo φ', params: [angleParameter('phi', '\\varphi', 'ângulo da reta', 0, 180, 30, LINE)], matrix: p => projection(p.phi), line: p => p.phi },
    ] },
    { group: 'Outras auto-adjuntas', entries: [
      { name: 'Auto-adjunta (2, 1; 1, 2)', matrix: () => matrix(2, 1, 1, 2) },
      { name: 'Auto-adjunta (1, 2; 2, 1)', matrix: () => matrix(1, 2, 2, 1) },
      { name: 'Auto-adjunta (2, 2; 2, −1)', matrix: () => matrix(2, 2, 2, -1) },
      { name: 'Auto-adjunta, por autovalores e autovetores', params: [numberParameter('l1', '\\lambda_1', 'primeiro autovalor', -3, 3, 2, [-1, 0, 1]), numberParameter('l2', '\\lambda_2', 'segundo autovalor', -3, 3, 0.5, [-1, 0, 1]), angleParameter('phi', '\\varphi', 'ângulo do primeiro autovetor', -90, 90, 30, [-45, 0, 45])], matrix: p => spectral(p.l1, p.l2, p.phi) },
    ] },
    { group: 'Rotações', entries: [
      { name: 'Rotação de 90°', matrix: () => rotation(90) },
      { name: 'Rotação de 180°', matrix: () => rotation(180) },
      { name: 'Rotação de um ângulo θ', params: [angleParameter('theta', '\\theta', 'ângulo', -180, 180, 30, TURN)], matrix: p => rotation(p.theta) },
      { name: 'Rotação linearizada (1ª ordem em θ)', params: [{ id: 'theta', symbol: '\\theta', name: 'ângulo', unit: 'rad', min: -1, max: 1, step: 0.01, value: 0.2, decimals: 2, marks: [0] }], matrix: p => linearRotation(p.theta) },
      { name: 'Rotação com escala (número complexo)', params: [numberParameter('r', 'r', 'escala', 0, 3, 1.5, [1]), angleParameter('theta', '\\theta', 'ângulo', -180, 180, 30, TURN)], matrix: p => rotationScale(p.r, p.theta) },
    ] },
    { group: 'Outras', entries: [
      { name: 'Cisalhamento', params: [numberParameter('k', 'k', 'inclinação', -2, 2, 1, [0])], matrix: p => shear(p.k) },
      { name: 'Colunas paralelas (2, 1; 2, 1)', matrix: () => matrix(2, 1, 2, 1) },
    ] },
  ];

  /** The entries of MENU as one list, each with the name of its group. */
  function entries() {
    const list = [];
    for (const { group, entries } of MENU) for (const entry of entries) list.push(Object.assign({ group }, entry));
    return list;
  }

  /** The values the parameters of an entry start with: {id: value}. */
  function defaults(entry) {
    const p = {};
    for (const parameter of entry.params || []) p[parameter.id] = parameter.value;
    return p;
  }

  // ------------------------------------------------------------------------------------------ input

  /**
   * A number typed by the user: decimal comma or point, optional sign (the minus sign the page prints is accepted
   * too), or a fraction of two such numbers ("1/2", "-3/4").  Returns null if the text is not one of these, if
   * the denominator is zero, or if the modulus exceeds LIMIT.
   */
  function parse(text) {
    const s = String(text).replace(/\s+/g, '').replace(/−/g, '-').replace(/,/g, '.');
    const number = /^[+-]?(\d+\.?\d*|\.\d+)$/;
    let value = null;
    if (number.test(s)) value = Number(s);
    else {
      const parts = s.split('/');
      if (parts.length === 2 && number.test(parts[0]) && number.test(parts[1]) && Number(parts[1]) !== 0) value = Number(parts[0]) / Number(parts[1]);
    }
    if (value === null || !isFinite(value) || Math.abs(value) > LIMIT) return null;
    return value || 0;
  }

  return {
    LIMIT, TOLERANCE, tidy, matrix, apply, columns, terms, product, determinant, inverse, isSymmetric,
    length, angle, factor, eigen, decompose, wrap,
    identity, multiple, diagonal, rotation, reflection, projection, shear, rotationScale, linearRotation, spectral,
    MENU, entries, defaults, parse,
  };
});
