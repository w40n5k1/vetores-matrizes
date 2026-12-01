// By Bruno Mota - METAbio
/**
 * The vector, the columns of the matrix and the result written out as LaTeX strings (rendered by KaTeX in the
 * page), and the number formatting used everywhere in the page.
 *
 *   text(v), tex(v), field(v)     a number as plain text, as LaTeX, and as the text of an input field:
 *                                 decimal comma, three decimal places at most, trailing zeros dropped
 *   fixed(v, decimals)            a number with a fixed number of decimal places (the values beside the sliders)
 *   combination(c1, k1, c2, k2)   LaTeX of  c1 k1 + c2 k2 , k1 and k2 being kets
 *   vector(v, colors)             |v> in the basis |x>, |y>, with symbols and with values
 *   columns(A, colors)            {x, y}: A|x> and A|y>, each in its color
 *   result(A, v, u, colors)       |u> = A|v> term by term, as an aligned block
 *   factor(c)                     |u> = c |v>, shown when |u> is on the line of |v>
 *   eigen(e, color)               eigenvalues and eigenvectors
 *   spoken(name, v)               a vector in words, for those who cannot see the plots
 *
 * A is {xx, xy, yx, yy} and vectors are {x, y} (see matriz.js).  colors is {x, y, u}: the colors (as "#rrggbb")
 * of what belongs to |x>, to |y> and to |u>; the page reads them from its style sheet.  The texts are in
 * Portuguese.  The numbers shown are rounded; the page computes with the values themselves.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Formulas = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Decimal places shown, at most. */
  const DECIMALS = 3;

  /** v rounded to the decimal places shown (or to `decimals`), with -0 turned into 0. */
  function round(v, decimals) {
    return Number(v.toFixed(decimals === undefined ? DECIMALS : decimals)) || 0;
  }

  /** v as the text of an input field: "-0,866", "2", "0,5". */
  function field(v, decimals) {
    return String(round(v, decimals)).replace('.', ',');
  }

  /** v as plain text, with a true minus sign. */
  function text(v, decimals) {
    return field(v, decimals).replace('-', '−');
  }

  /** v as LaTeX. */
  function tex(v, decimals) {
    return String(round(v, decimals)).replace('.', '{,}');
  }

  /** v with a fixed number of decimal places, as plain text. */
  function fixed(v, decimals) {
    return (Number(v.toFixed(decimals)) || 0).toFixed(decimals).replace('.', ',').replace('-', '−');
  }

  const KET = { x: '\\ket{x}', y: '\\ket{y}', v: '\\ket{v}', u: '\\ket{u}' };
  const colored = (color, source) => (color ? '\\textcolor{' + color + '}{' + source + '}' : source);

  /**
   * c1 k1 + c2 k2 as LaTeX.  The sign of c2 goes into the operator: "2 |x> - 1 |y>".  The signs are those of
   * the rounded numbers, so that a coefficient shown as 0 never carries a minus sign.
   */
  function combination(c1, k1, c2, k2) {
    const second = round(c2);
    return tex(c1) + '\\,' + k1 + (second < 0 ? ' - ' : ' + ') + tex(Math.abs(second)) + '\\,' + k2;
  }

  /**
   * |v> in the basis, on two lines: with the symbols vx and vy of its coefficients, and with their values.  The
   * term along |x> is in the color of |x> and the term along |y> in the color of |y>.
   */
  function vector(v, colors) {
    const second = round(v.y), sign = second < 0 ? ' - ' : ' + ';
    return '\\begin{aligned}' +
      KET.v + ' &= ' + colored(colors.x, 'v_x\\,' + KET.x) + ' + ' + colored(colors.y, 'v_y\\,' + KET.y) + ' \\\\[2pt]' +
      ' &= ' + colored(colors.x, tex(v.x) + '\\,' + KET.x) + sign + colored(colors.y, tex(Math.abs(second)) + '\\,' + KET.y) +
      '\\end{aligned}';
  }

  /** What A does to each basis vector: the two columns of the matrix, each in the color of its basis vector. */
  function columns(A, colors) {
    return {
      x: colored(colors.x, 'A' + KET.x + ' = ' + combination(A.xx, KET.x, A.yx, KET.y)),
      y: colored(colors.y, 'A' + KET.y + ' = ' + combination(A.xy, KET.x, A.yy, KET.y)),
    };
  }

  /**
   * |u> = A|v>, term by term: the rule, then each coefficient of |v> times the corresponding column of A (each
   * term in the color of its basis vector, on a line of its own), then the sum.
   */
  function result(A, v, u, colors) {
    const second = round(v.y);
    const column = (first, last) => '\\bigl(' + combination(first, KET.x, last, KET.y) + '\\bigr)';
    return '\\begin{aligned}' +
      KET.u + ' &= A' + KET.v + ' = ' + colored(colors.x, 'v_x\\,A' + KET.x) + ' + ' + colored(colors.y, 'v_y\\,A' + KET.y) + ' \\\\[3pt]' +
      ' &= ' + colored(colors.x, tex(v.x) + '\\,' + column(A.xx, A.yx)) + ' \\\\' +
      ' &\\quad ' + colored(colors.y, (second < 0 ? '- ' : '+ ') + tex(Math.abs(second)) + '\\,' + column(A.xy, A.yy)) + ' \\\\[3pt]' +
      ' &= ' + colored(colors.u, combination(u.x, KET.x, u.y, KET.y)) +
      '\\end{aligned}';
  }

  /** |u> = c |v>. */
  function factor(c) {
    return KET.u + ' = ' + tex(c) + '\\,' + KET.v;
  }

  /**
   * Eigenvalues and eigenvectors, for display: {rule, pairs}.  `rule` is what defines them, A|e_i> = l_i |e_i>;
   * `pairs` has one line for each eigenvector, with its eigenvalue and its coefficients in the basis (empty if
   * there is none).  e is {kind, values, vectors} as given by Matriz.eigen; both formulas come in `color`.
   */
  function eigen(e, color) {
    const rule = colored(color, 'A\\ket{e_i} = \\lambda_i\\,\\ket{e_i}');
    let rows = e.vectors.map((v, i) => '\\lambda_' + (i + 1) + ' &= ' + tex(e.values[i]) + ' & \\ket{e_' + (i + 1) + '} &= ' + combination(v.x, KET.x, v.y, KET.y));
    if (e.kind === 'all' && !rows.length) rows = ['\\lambda &= ' + tex(e.values[0])];
    return { rule, pairs: rows.length ? colored(color, '\\begin{aligned}' + rows.join(' \\\\[2pt] ') + '\\end{aligned}') : '' };
  }

  /** A vector in words: "v, com 2 em x e −1 em y". */
  function spoken(name, v) {
    return name + ', com ' + text(v.x) + ' em x e ' + text(v.y) + ' em y';
  }

  return { DECIMALS, round, text, tex, field, fixed, combination, vector, columns, result, factor, eigen, spoken, KET };
});
