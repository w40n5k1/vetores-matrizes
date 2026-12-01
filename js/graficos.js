// By Bruno Mota - METAbio
/**
 * The two plots of the page, drawn on canvas elements:
 *
 *   Graficos.Input     the plane of |v>: the basis vectors |x> and |y>, the two terms vx |x> and vy |y>, and |v>
 *   Graficos.Output    the plane of |u> = A|v>: the columns A|x> and A|y>, the two terms vx A|x> and vy A|y>, |u>
 *
 * The two plots are the same picture drawn with different building blocks.  On the left |v> is reached by walking
 * vx times |x> and then vy times |y>; on the right |u> is reached by walking vx times A|x> and then vy times
 * A|y>.  Both planes have the same scale on the two axes and the same scale as each other, so that lengths and
 * angles can be compared by eye.
 *
 * `draw(model)` redraws a plot whole.  `area` is the Plane of the plot: its scale, margins, and `area.at(event)`
 * for the coordinates of a pointer.
 *
 * The model is the object assembled by app.js:
 *   A, v, u       the matrix, the vector and the result (see matriz.js)
 *   columns       {x: A|x>, y: A|y>}
 *   half          half-width of the square both planes show (a wider canvas shows more along x)
 *   grid          true to draw, in the plane of |u>, where A takes the grid lines of the plane of |v>
 *   ghost         true to draw |v> in the plane of |u>, for comparison
 *   line          angle (degrees) of a line through the origin drawn in both planes (the mirror of a reflection,
 *                 the line of a projection), or null
 *   eigen         null, or the eigenvectors to draw: {values, vectors, movable}, unit eigenvectors and their
 *                 eigenvalues; with `movable` their heads carry a dot, which app.js lets the pointer drag
 *
 * Colors are read from the CSS custom properties of the page, so the plots follow the light and dark themes.
 */
(function (root) {
  'use strict';
  const M = root.Matriz, Fm = root.Formulas;

  /** Value of a CSS custom property of the page. */
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const FONT = '12px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  /** Fonts of the labels of the arrows, by kind of part: letters, and digits and delimiters (those of KaTeX). */
  const LABEL = { i: 'italic 15px "KaTeX_Math", "Times New Roman", serif', m: '15px "KaTeX_Main", "Times New Roman", serif', s: '10.5px "KaTeX_Main", "Times New Roman", serif' };
  const ITALIC = 'italic 14px "KaTeX_Math", "Times New Roman", serif';

  /** Parts of the label of a ket: |name>, or |name_index> (the index is set as a subscript). */
  const ket = (name, index) => [['|', 'm'], [name, 'i']].concat(index ? [[String(index), 's']] : [], [['⟩', 'm']]);
  /** Parts of a number followed by a thin space. */
  const times = value => [[Fm.text(value), 'm'], [' ', 'm']];
  const sum = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
  const scaled = (c, a) => ({ x: c * a.x, y: c * a.y });
  const ZERO = { x: 0, y: 0 };

  /**
   * A canvas showing the plane around the origin, with the same number of pixels per unit on both axes.
   */
  class Plane {
    constructor(canvas) {
      this.canvas = canvas;
      this.m = { l: 28, r: 8, t: 8, b: 22 };
      this.half = 6;
      this.w = this.h = 0;
    }

    /** Matches the pixel size of the canvas to the size of the element.  True if the size changed. */
    resize() {
      const box = this.canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      const w = Math.round(box.width), h = Math.round(box.height);
      if (w === this.w && h === this.h && dpr === this.dpr) return false;
      this.w = w; this.h = h; this.dpr = dpr;
      this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
      return true;
    }

    get left() { return this.m.l; }
    get right() { return this.w - this.m.r; }
    get top() { return this.m.t; }
    get bottom() { return this.h - this.m.b; }
    /** Pixels per unit: the shorter side of the plot area shows from -half to +half. */
    get unit() { return Math.max(1, Math.min(this.right - this.left, this.bottom - this.top)) / (2 * this.half); }
    /** Half-widths of what is shown along x and along y. */
    get xr() { return (this.right - this.left) / (2 * this.unit); }
    get yr() { return (this.bottom - this.top) / (2 * this.unit); }

    X(v) { return (this.left + this.right) / 2 + v * this.unit; }
    Y(v) { return (this.top + this.bottom) / 2 - v * this.unit; }
    /** Coordinates of a pointer event. */
    at(event) {
      const box = this.canvas.getBoundingClientRect();
      return {
        x: (event.clientX - box.left - (this.left + this.right) / 2) / this.unit,
        y: ((this.top + this.bottom) / 2 - (event.clientY - box.top)) / this.unit,
      };
    }
    /** True if the point is inside what is shown. */
    shows(p) { return Math.abs(p.x) <= this.xr * (1 + 1e-9) && Math.abs(p.y) <= this.yr * (1 + 1e-9); }

    /** Context of the canvas, cleared and scaled to CSS pixels. */
    begin() {
      const ctx = this.canvas.getContext('2d');
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.w, this.h);
      return ctx;
    }

    /** Restricts drawing to the plot area, until ctx.restore(). */
    clip(ctx) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(this.left, this.top, this.right - this.left, this.bottom - this.top);
      ctx.clip();
    }

    /** Grid lines at the integers, their values along the left and bottom edges, the frame, the two axes and their names. */
    axes(ctx) {
      const { left, right, top, bottom, unit } = this;
      const every = unit >= 26 ? 1 : unit >= 13 ? 2 : 5;                // one value written every so many lines
      ctx.lineWidth = 1; ctx.font = FONT; ctx.fillStyle = css('--tinta-2'); ctx.setLineDash([]);
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (let k = Math.ceil(-this.xr - 1e-9); k <= this.xr + 1e-9; k++) {
        const px = Math.round(this.X(k)) + 0.5;
        ctx.strokeStyle = k === 0 ? css('--eixo') : css('--grade');
        ctx.beginPath(); ctx.moveTo(px, top); ctx.lineTo(px, bottom); ctx.stroke();
        if (k % every === 0) ctx.fillText(Fm.text(k), px, bottom + 5);
      }
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      for (let k = Math.ceil(-this.yr - 1e-9); k <= this.yr + 1e-9; k++) {
        const py = Math.round(this.Y(k)) + 0.5;
        ctx.strokeStyle = k === 0 ? css('--eixo') : css('--grade');
        ctx.beginPath(); ctx.moveTo(left, py); ctx.lineTo(right, py); ctx.stroke();
        if (k % every === 0) ctx.fillText(Fm.text(k), left - 6, py);
      }
      ctx.strokeStyle = css('--eixo');
      ctx.strokeRect(left + 0.5, top + 0.5, right - left, bottom - top);
      ctx.font = ITALIC; ctx.fillStyle = css('--tinta-2');
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText('x', right - 6, this.Y(0) - 3);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('y', this.X(0) + 6, top + 4);
    }

    /** A straight line through the origin at the given angle (degrees), across the whole plot. */
    lineThroughOrigin(ctx, degrees, style) {
      const reach = 2 * (this.xr + this.yr), c = Math.cos(degrees * Math.PI / 180), s = Math.sin(degrees * Math.PI / 180);
      ctx.strokeStyle = style.color; ctx.lineWidth = style.width; ctx.setLineDash(style.dash || []);
      ctx.beginPath(); ctx.moveTo(this.X(-reach * c), this.Y(-reach * s)); ctx.lineTo(this.X(reach * c), this.Y(reach * s)); ctx.stroke();
      ctx.setLineDash([]);
    }

    /** A straight segment between two points of the plane. */
    segment(ctx, a, b, style) {
      ctx.strokeStyle = style.color; ctx.lineWidth = style.width; ctx.setLineDash(style.dash || []); ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(this.X(a.x), this.Y(a.y)); ctx.lineTo(this.X(b.x), this.Y(b.y)); ctx.stroke();
      ctx.setLineDash([]);
    }

    /** An arrow between two points of the plane.  style: {color, width, alpha, dash}. */
    arrow(ctx, a, b, style) {
      ctx.save();
      ctx.globalAlpha = style.alpha === undefined ? 1 : style.alpha;
      arrow(ctx, this.X(a.x), this.Y(a.y), this.X(b.x), this.Y(b.y), style.color, style.width, style.dash);
      ctx.restore();
    }
  }

  /**
   * An arrow from (ax, ay) to (bx, by), in pixels.  A solid arrow is filled as one shape, shaft and head, so
   * that a translucent one has the same tone all over; a dashed one has a stroked shaft.  Nothing is drawn for
   * less than two pixels.
   */
  function arrow(ctx, ax, ay, bx, by, color, width, dash) {
    const dx = bx - ax, dy = by - ay, length = Math.hypot(dx, dy);
    if (!(length >= 2)) return;
    const head = Math.min(2.6 * width + 4.5, 0.6 * length), ux = dx / length, uy = dy / length;
    const half = Math.max(0.42 * head, 0.9 * width + 1);              // the head stays wider than the shaft when the arrow is short
    const nx = -uy, ny = ux, cx = bx - head * ux, cy = by - head * uy;  // (cx, cy): where the shaft meets the head
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.beginPath();
    if (dash) {
      ctx.lineWidth = width; ctx.lineCap = 'butt'; ctx.setLineDash(dash);
      ctx.moveTo(ax, ay); ctx.lineTo(cx, cy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(bx, by); ctx.lineTo(cx + half * nx, cy + half * ny); ctx.lineTo(cx - half * nx, cy - half * ny);
    } else {
      const w = width / 2;
      ctx.moveTo(ax + w * nx, ay + w * ny); ctx.lineTo(cx + w * nx, cy + w * ny); ctx.lineTo(cx + half * nx, cy + half * ny);
      ctx.lineTo(bx, by);
      ctx.lineTo(cx - half * nx, cy - half * ny); ctx.lineTo(cx - w * nx, cy - w * ny); ctx.lineTo(ax - w * nx, ay - w * ny);
    }
    ctx.closePath(); ctx.fill();
  }

  /**
   * The labels of the arrows of one plot.  Each label comes with a list of places where it may go; the labels
   * are placed one at a time, in the order they were added, each at the place that keeps it inside the plot and
   * away from the labels already placed and from the arrows.
   */
  class Labels {
    constructor(ctx, plane) {
      this.ctx = ctx; this.plane = plane;
      this.arrows = [];                     // [ax, ay, bx, by] in pixels
      this.queue = [];
      this.placed = [];                     // boxes [left, top, right, bottom] of the labels drawn
    }

    /** Width in pixels of a label given as parts [text, kind]. */
    width(parts) {
      let w = 0;
      for (const [text, kind] of parts) { if (text === ' ') { w += 2.5; continue; } this.ctx.font = LABEL[kind]; w += this.ctx.measureText(text).width; }
      return w;
    }

    /**
     * Queues the label of the arrow from a to b (points of the plane).
     *   spots    where the label may go, best first: ['beyond'] is past the head, along the arrow;
     *            ['side', f, s] is beside the point at the fraction f of the arrow, on the side s (+1 or -1)
     *   away     a point of the plane: the side +1 is the one that faces away from it (null: the left of the arrow)
     *   alpha    opacity of the text (1 if absent)
     */
    add(parts, color, a, b, spots, away, alpha) {
      const P = this.plane, ax = P.X(a.x), ay = P.Y(a.y), bx = P.X(b.x), by = P.Y(b.y);
      const length = Math.hypot(bx - ax, by - ay);
      if (length < 12) return;                                          // too short an arrow to carry a label
      const ux = (bx - ax) / length, uy = (by - ay) / length;
      let nx = -uy, ny = ux;                                            // unit normal towards the side +1
      if (away && (P.X(away.x) - ax) * nx + (P.Y(away.y) - ay) * ny > 0) { nx = -nx; ny = -ny; }
      const w = this.width(parts) + 6, h = 18;
      // Distance from a point of the arrow to the center of a label that clears it by `gap` in the direction (dx, dy).
      const reach = (dx, dy, gap) => gap + Math.abs(dx) * w / 2 + Math.abs(dy) * h / 2;
      const places = spots.map(([kind, f, side]) => (kind === 'beyond'
        ? [bx + ux * reach(ux, uy, 5), by + uy * reach(ux, uy, 5)]
        : [ax + f * (bx - ax) + side * nx * reach(nx, ny, 5), ay + f * (by - ay) + side * ny * reach(nx, ny, 5)]));
      this.queue.push({ parts, color, places, w, h, alpha: alpha === undefined ? 1 : alpha });
    }

    /** Registers an arrow (points of the plane) the labels should not cover. */
    avoid(a, b) {
      const P = this.plane;
      this.arrows.push([P.X(a.x), P.Y(a.y), P.X(b.x), P.Y(b.y)]);
    }

    /** How bad it is to put a box centered at (cx, cy) there: the place chosen is the one with the lowest cost. */
    cost(cx, cy, w, h) {
      const P = this.plane, box = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
      let cost = 0;
      if (box[0] < P.left + 1 || box[2] > P.right - 1 || box[1] < P.top + 1 || box[3] > P.bottom - 1) cost += 1000;
      const margin = 5;                                                 // labels keep this distance from each other
      for (const other of this.placed) if (box[0] < other[2] + margin && box[2] > other[0] - margin && box[1] < other[3] + 1 && box[3] > other[1] - 1) cost += 400;
      for (const [ax, ay, bx, by] of this.arrows) {
        const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 3));
        for (let i = 0; i <= steps; i++) {
          const x = ax + (bx - ax) * i / steps, y = ay + (by - ay) * i / steps;
          if (x > box[0] && x < box[2] && y > box[1] && y < box[3]) { cost += 60; break; }
        }
      }
      return cost;
    }

    /** Places and draws the queued labels. */
    draw() {
      const ctx = this.ctx, surface = css('--painel');
      for (const label of this.queue) {
        let best = null, lowest = Infinity;
        label.places.forEach(([cx, cy], i) => {
          const cost = this.cost(cx, cy, label.w, label.h) + i;         // earlier places win a tie
          if (cost < lowest) { lowest = cost; best = [cx, cy]; }
        });
        if (lowest >= 1000) continue;                                   // no place inside the plot: the label is left out
        const [cx, cy] = best, left = cx - label.w / 2;
        this.placed.push([left, cy - label.h / 2, left + label.w, cy + label.h / 2]);
        ctx.save();
        ctx.globalAlpha = 0.8; ctx.fillStyle = surface;
        ctx.fillRect(left, cy - label.h / 2 + 1, label.w, label.h - 2);
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = label.alpha;
        ctx.fillStyle = label.color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        let x = left + 3;
        for (const [text, kind] of label.parts) {
          if (text === ' ') { x += 2.5; continue; }
          ctx.font = LABEL[kind]; ctx.fillText(text, x, cy + (kind === 's' ? 8 : 5));
          x += ctx.measureText(text).width;
        }
        ctx.restore();
      }
    }
  }

  /** Where the labels of the arrows of a combination may go, best first (see Labels.add). */
  const SPOTS = {
    sum: [['beyond'], ['side', 0.92, 1], ['side', 0.92, -1], ['side', 0.6, 1], ['side', 0.6, -1]],
    term: [['side', 0.5, 1], ['side', 0.5, -1], ['side', 0.75, 1], ['side', 0.25, 1], ['beyond']],
    block: [['beyond'], ['side', 0.55, -1], ['side', 0.55, 1], ['side', 0.9, -1], ['side', 0.9, 1]],
  };

  /**
   * Draws a vector as a combination of two others: the two building blocks a and b (wide, translucent arrows
   * from the origin), the two terms cx a and cy b put one after the other, the other two sides of the
   * parallelogram (dotted), and the sum.
   *
   *   blocks   {x: a, y: b}                         the two vectors combined
   *   c        {x: cx, y: cy}                       the coefficients
   *   names    {x, y, sum}                          parts of the labels of a, of b and of the sum
   *   color    color of the sum
   */
  function combination(ctx, plane, labels, blocks, c, names, color) {
    const first = scaled(c.x, blocks.x), second = scaled(c.y, blocks.y), total = sum(first, second);
    const blue = css('--serie-1'), orange = css('--serie-2'), faint = css('--tinta-3');

    plane.segment(ctx, ZERO, second, { color: faint, width: 1, dash: [2, 3] });
    plane.segment(ctx, second, total, { color: faint, width: 1, dash: [2, 3] });
    plane.arrow(ctx, ZERO, blocks.x, { color: blue, width: 6, alpha: 0.36 });
    plane.arrow(ctx, ZERO, blocks.y, { color: orange, width: 6, alpha: 0.36 });
    // The sum goes under the two terms: when the three are on one line, the terms stay visible over it.
    plane.arrow(ctx, ZERO, total, { color, width: 3.5 });
    plane.arrow(ctx, ZERO, first, { color: blue, width: 2 });
    plane.arrow(ctx, first, total, { color: orange, width: 2 });

    for (const [a, b] of [[ZERO, total], [ZERO, first], [first, total], [ZERO, blocks.x], [ZERO, blocks.y]]) labels.avoid(a, b);
    // The sum first, then the two terms, each on the outer side of the triangle they make with the sum.  The label
    // of the first term goes beside the stretch that sticks out of the block it is a multiple of, when there is one.
    const out = c.x > 1.4 ? (1 + c.x) / (2 * c.x) : 0.5;
    labels.add(names.sum, color, ZERO, total, SPOTS.sum, first);
    labels.add(times(c.x).concat(names.x), blue, ZERO, first, [['side', out, 1], ['side', out, -1], ['side', 0.3, 1], ['beyond']], total);
    labels.add(times(c.y).concat(names.y), orange, first, total, SPOTS.term, ZERO);
    // The two blocks, in a paler tone like their arrows.
    labels.add(names.x, blue, ZERO, blocks.x, SPOTS.block, total, 0.72);
    labels.add(names.y, orange, ZERO, blocks.y, SPOTS.block, total, 0.72);
    return { first, total };
  }

  /**
   * The eigenvectors of the matrix, when the model has them (model.eigen): in the plane of |v> the unit
   * eigenvectors |e_i>, in the plane of |u> (`stretched`) their images l_i |e_i>.  Under each arrow, faintly, the
   * line it is on.  Returns the heads of the arrows, for the labels and the handles.
   */
  function eigenArrows(ctx, plane, model, stretched) {
    const e = model.eigen, color = css('--auto');
    if (!e) return [];
    return e.vectors.map((vector, i) => {
      const tip = stretched ? scaled(e.values[i], vector) : vector;
      ctx.save(); ctx.globalAlpha = 0.3;
      plane.lineThroughOrigin(ctx, Math.atan2(vector.y, vector.x) * 180 / Math.PI, { color, width: 1 });
      ctx.restore();
      plane.arrow(ctx, ZERO, tip, { color, width: 2.5 });
      return tip;
    });
  }

  /** The labels of the eigenvectors, and, if the pointer can move them, a dot at each head. */
  function eigenMarks(ctx, plane, labels, model, tips, stretched) {
    const e = model.eigen, color = css('--auto');
    tips.forEach((tip, i) => {
      labels.avoid(ZERO, tip);
      labels.add((stretched ? times(e.values[i]) : []).concat(ket('e', e.vectors.length > 1 ? i + 1 : 0)), color, ZERO, tip, SPOTS.sum, null);
      if (!e.movable) return;
      const px = plane.X(tip.x), py = plane.Y(tip.y);
      ctx.beginPath(); ctx.arc(px, py, 6.5, 0, 2 * Math.PI); ctx.fillStyle = css('--painel'); ctx.fill();
      ctx.beginPath(); ctx.arc(px, py, 4.5, 0, 2 * Math.PI); ctx.fillStyle = color; ctx.fill();
    });
  }

  /** The line of a reflection or of a projection, if the matrix of the menu has one. */
  function guide(ctx, plane, model) {
    if (model.line === null || model.line === undefined) return;
    plane.lineThroughOrigin(ctx, model.line, { color: css('--tinta-2'), width: 1, dash: [7, 4] });
  }

  class Input {
    constructor(canvas) {
      this.area = new Plane(canvas);
    }

    draw(model) {
      const area = this.area, ctx = area.begin(), labels = new Labels(ctx, area);
      area.half = model.half;
      area.axes(ctx);
      area.clip(ctx);
      guide(ctx, area, model);
      const tips = eigenArrows(ctx, area, model, false);
      const { total } = combination(ctx, area, labels, { x: { x: 1, y: 0 }, y: { x: 0, y: 1 } }, model.v,
        { x: ket('x'), y: ket('y'), sum: ket('v') }, css('--tinta'));
      // A ring around the head of |v>: what the pointer drags.
      ctx.strokeStyle = css('--tinta'); ctx.globalAlpha = 0.4; ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.arc(area.X(total.x), area.Y(total.y), 9, 0, 2 * Math.PI); ctx.stroke();
      ctx.globalAlpha = 1;
      eigenMarks(ctx, area, labels, model, tips, false);
      labels.draw();
      ctx.restore();
    }
  }

  class Output {
    constructor(canvas) {
      this.area = new Plane(canvas);
    }

    /**
     * Where A takes the grid lines of the plane of |v>.  The lines x = k go to the lines through k A|x> along
     * A|y>, and the lines y = k to the lines through k A|y> along A|x>.  If the two columns are parallel every
     * line lands on one and the same line through the origin, which is drawn; if both are zero, everything
     * lands on the origin.
     */
    grid(ctx, model) {
      const area = this.area, a = model.columns.x, b = model.columns.y, inverse = M.inverse(model.A);
      const style = { color: css('--tinta-3'), width: 1 };
      ctx.save();
      ctx.globalAlpha = 0.42;
      if (inverse) {
        // The corners of what is shown, brought back to the plane of |v>, bound the lines that can be seen.
        const back = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => M.apply(inverse, { x: sx * area.xr, y: sy * area.yr }));
        const range = key => { const values = back.map(p => p[key]); return [Math.min(...values), Math.max(...values)]; };
        const [x0, x1] = range('x'), [y0, y1] = range('y'), most = 150;        // at most 2 x 150 + 1 lines of each family
        for (let k = Math.max(-most, Math.ceil(x0)); k <= Math.min(most, Math.floor(x1)); k++) area.segment(ctx, sum(scaled(k, a), scaled(y0, b)), sum(scaled(k, a), scaled(y1, b)), style);
        for (let k = Math.max(-most, Math.ceil(y0)); k <= Math.min(most, Math.floor(y1)); k++) area.segment(ctx, sum(scaled(x0, a), scaled(k, b)), sum(scaled(x1, a), scaled(k, b)), style);
      } else {
        const along = M.length(a) >= M.length(b) ? a : b;
        if (M.length(along) > 0) area.lineThroughOrigin(ctx, Math.atan2(along.y, along.x) * 180 / Math.PI, { color: style.color, width: 2 });
        else { ctx.fillStyle = style.color; ctx.beginPath(); ctx.arc(area.X(0), area.Y(0), 4, 0, 2 * Math.PI); ctx.fill(); }
      }
      ctx.restore();
    }

    draw(model) {
      const area = this.area, ctx = area.begin(), labels = new Labels(ctx, area);
      area.half = model.half;
      area.axes(ctx);
      area.clip(ctx);
      if (model.grid) this.grid(ctx, model);
      guide(ctx, area, model);
      if (model.ghost) {
        area.arrow(ctx, ZERO, model.v, { color: css('--tinta-3'), width: 1.5, dash: [5, 3] });
        labels.avoid(ZERO, model.v);
      }
      const tips = eigenArrows(ctx, area, model, true);
      combination(ctx, area, labels, model.columns, model.v,
        { x: [['A', 'i']].concat(ket('x')), y: [['A', 'i']].concat(ket('y')), sum: ket('u') }, css('--serie-3'));
      if (model.ghost) labels.add(ket('v'), css('--tinta-3'), ZERO, model.v, SPOTS.sum, model.u);
      eigenMarks(ctx, area, labels, model, tips, true);
      labels.draw();
      ctx.restore();
    }
  }

  root.Graficos = { Plane, Input, Output };
})(window);
