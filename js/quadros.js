// By Bruno Mota - METAbio
/**
 * The boxes of the equation A|v> = |u> at the top of the page.  A box holds one number: a field where the number
 * can be typed and, inside the same box, a small vertical bar that changes it continuously when dragged up or
 * down.
 *
 *     const b = new Quadros.Box(hostElement, spec, onChange);
 *     b.value            current value
 *     b.set(v)           sets the value without calling onChange
 *     b.el               the element of the box
 *     Quadros.fit(element, text)    sets the size of the writing of a box by the length of its number
 *
 * spec:  {id, label, classes}     id of the field, its accessible name, and the CSS classes of the box (which
 *                                 give its color and its place in the grid of the equation)
 * onChange(value): called when the user types a number, presses an arrow key in the field, or drags the bar.
 *
 * The field.  While it is typed in, the value follows whenever the text is a number (see Matriz.parse); a text
 * that is not one is marked and changes nothing.  On Enter, or when the field is left, the text goes back to the
 * value.  The arrow keys change the value by KEY_STEP (ten times as much with Shift).
 *
 * The bar.  The box is far too small for a slider whose position gives the value, so the bar works by
 * displacement: while the pointer holds it, the value changes by RATE for each pixel the pointer moves up (five
 * times as much with Shift), however far the pointer goes.  The value moves over a grid of GRID, and takes a
 * multiple of one half exactly when it comes within CATCH of it, so that round values can be selected.  The
 * mark on the bar shows where the value is between -SPAN and +SPAN (it stops at the ends beyond them).
 *
 *     Quadros.slid(start, pixels, fast)     the value after such a drag: this is the part without browser objects,
 *                                           which tests/teste_matriz.js checks in node
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./matriz.js'), null);
  else root.Quadros = factory(root.Matriz, root.Formulas);
})(typeof self !== 'undefined' ? self : this, function (M, Fm) {
  'use strict';

  const RATE = 0.02;        // change of the value per pixel dragged
  const FAST = 5;           // factor of the Shift key
  const GRID = 0.01;        // the bar moves the value over multiples of this
  const CATCH = 0.03;       // distance within which a multiple of one half is taken exactly
  const SPAN = 4;           // the mark of the bar shows the value between -SPAN and +SPAN
  const KEY_STEP = 0.1;     // what an arrow key adds to the value

  const clamp = v => Math.min(M.LIMIT, Math.max(-M.LIMIT, v));

  /** The value reached from `start` after the pointer moved `pixels` up (down if negative) holding the bar. */
  function slid(start, pixels, fast) {
    const raw = clamp(start + pixels * RATE * (fast ? FAST : 1)), half = Math.round(raw * 2) / 2;
    return M.tidy(Math.abs(raw - half) <= CATCH ? half : Math.round(raw / GRID) * GRID);
  }

  /** The value after an arrow key: one step of the grid of the keys up or down (ten with `fast`). */
  function stepped(value, direction, fast) {
    return clamp(M.tidy(Math.round((value + direction * KEY_STEP * (fast ? 10 : 1)) / KEY_STEP) * KEY_STEP));
  }

  /** A longer number is written smaller, so that it fits in its box: the classes "longo" and "muito-longo". */
  function fit(element, text) {
    element.classList.toggle('longo', text.length === 5);
    element.classList.toggle('muito-longo', text.length > 5);
  }

  class Box {
    constructor(host, spec, onChange) {
      this.value = 0;
      this.onChange = onChange;
      this.typing = false;                  // the text of the field is being edited

      const el = document.createElement('div');
      el.className = 'quadro ' + spec.classes;
      el.innerHTML = '<input type="text" inputmode="decimal" autocomplete="off" spellcheck="false"><i class="haste" aria-hidden="true"><b></b></i>';
      host.appendChild(el);
      this.el = el;
      this.field = el.querySelector('input');
      this.bar = el.querySelector('.haste');
      this.mark = el.querySelector('.haste b');
      this.field.id = spec.id;
      this.field.setAttribute('aria-label', spec.label);
      this.bar.title = 'Arraste para cima ou para baixo para variar o valor (mais depressa com Shift).';

      const finish = () => { this.typing = false; this.show(); };
      this.field.addEventListener('focus', () => this.field.select());
      this.field.addEventListener('input', () => {
        this.typing = true;
        const value = M.parse(this.field.value);
        if (value === null) { this.field.setAttribute('aria-invalid', 'true'); return; }
        this.field.removeAttribute('aria-invalid');
        this.commit(value);
      });
      this.field.addEventListener('blur', finish);
      this.field.addEventListener('keydown', event => {
        if (event.key === 'Enter') { finish(); this.field.select(); return; }
        const direction = { ArrowUp: 1, ArrowDown: -1 }[event.key];
        if (!direction) return;
        this.typing = false;
        this.commit(stepped(this.value, direction, event.shiftKey));
        event.preventDefault();
      });

      let held = null;                      // {y, value} where the pointer took the bar
      this.bar.addEventListener('pointerdown', event => {
        this.bar.setPointerCapture(event.pointerId);
        held = { y: event.clientY, value: this.value };
        this.typing = false;
        el.classList.add('arrastando');
        event.preventDefault();
      });
      this.bar.addEventListener('pointermove', event => { if (held) this.commit(slid(held.value, held.y - event.clientY, event.shiftKey)); });
      const release = () => { held = null; el.classList.remove('arrastando'); };
      this.bar.addEventListener('pointerup', release);
      this.bar.addEventListener('pointercancel', release);
    }

    /** The user changed the value. */
    commit(value) {
      this.value = value;
      this.show();
      this.onChange(value);
    }

    /** Sets the value and shows it. */
    set(value) {
      this.value = value;
      this.show();
    }

    /** Writes the value into the field (unless it is being typed in) and moves the mark of the bar. */
    show() {
      if (!this.typing) {
        const text = Fm.field(this.value);
        if (this.field.value !== text) this.field.value = text;
        this.field.removeAttribute('aria-invalid');
        fit(this.el, text);
      }
      const fraction = Math.min(1, Math.max(0, (this.value + SPAN) / (2 * SPAN)));
      this.mark.style.bottom = 'calc(' + fraction + ' * (100% - 5px))';
    }
  }

  return { RATE, FAST, GRID, CATCH, SPAN, KEY_STEP, slid, stepped, fit, Box };
});
