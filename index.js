/**
 * Module to show Toast notifications on website. Uses Shadow DOM.
 * @example
 * import { Toasty } from "./index.js"
 * const toast = new Toasty(Toasty.POSITIONS.bottommiddle, 2)
 * toast.info('Starting Toast Test')
 * toast.success('Saved')
 * toast.warn('Low disk space')
 * toast.error('Request failed')
 */
export class Toasty {
  static POSITIONS = {
    topleft: 'top-left',
    topmiddle: 'top-middle',
    topright: 'top-right',
    bottomleft: 'bottom-left',
    bottommiddle: 'bottom-middle',
    bottomright: 'bottom-right'
  };

  static TYPES = {
    info: { bg: '#d6eaff', bar: '#6aa9e9', log: 'info' },
    success: { bg: '#e4f7c2', bar: '#9ccc4f', log: 'log' },
    warn: { bg: '#fff5b3', bar: '#e0c02f', log: 'warn' },
    error: { bg: '#ffc9cd', bar: '#e8737d', log: 'error' },
  };

  #position;
  #durationMs;
  #list;

  /**
   * @param {Toasty.POSITIONS} position One of Toasty.POSITIONS Default Toasty.POSITIONS.topright
   * @param {number} duration Auto-dismiss time in seconds Default 4sec
   */
  constructor(position = Toasty.POSITIONS.topright, duration = 4) {
    if (!Object.values(Toasty.POSITIONS).includes(position))
      throw new RangeError(`Invalid position "${position}". Use the POSITIONS object, one of: ${Object.keys(Toasty.POSITIONS).join(', ')}`);

    if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0)
      throw new RangeError('duration must be a positive number (seconds).');

    this.#position = position;
    this.#durationMs = duration * 1000;
    this.#list = this.#mount();
  }

  info(message) { return this.#show('info', message); }
  success(message) { return this.#show('success', message); }
  warn(message) { return this.#show('warn', message); }
  error(message) { return this.#show('error', message); }

  /** Remove this instance's container from the DOM. */
  destroy() {
    this.#list.getRootNode().host.remove();
  }

  // ---------- internals ----------
  /** Host element is a child of <html>, a sibling of <body>. Shadow DOM isolates styles. */
  #mount() {
    const [vert, horiz] = this.#position.split('-');
    const host = document.createElement('div');
    host.setAttribute('data-toast-host', this.#position);
    const root = host.attachShadow({ mode: 'open' });

    // Slide-in direction depends on where the toast lives
    const from = horiz === 'left' ? 'translateX(-120%)'
      : horiz === 'right' ? 'translateX(120%)'
        : vert === 'top' ? 'translateY(-120%)'
          : 'translateY(120%)';
    const align = horiz === 'left' ? 'flex-start' : horiz === 'right' ? 'flex-end' : 'center';

    const style = document.createElement('style');
    style.textContent = `
      :host { all: initial; }
      .list {
        position: fixed; z-index: 2147483647;
        ${vert}: 16px;
        ${horiz === 'middle' ? 'left: 50%; transform: translateX(-50%);' : `${horiz}: 16px;`}
        display: flex; flex-direction: column; gap: 10px; align-items: ${align};
        pointer-events: none; max-width: calc(100vw - 32px);
        font: 14px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      }
      .toast {
        --from: ${from};
        pointer-events: auto; cursor: pointer; user-select: none;
        position: relative; overflow: hidden;
        min-width: 220px; max-width: 360px; padding: 12px 14px 16px;
        background: var(--bg); color: #222;
        border: 1px solid var(--bar); border-radius: 4px;
        animation: in .35s cubic-bezier(.2,.9,.3,1.2) both;
      }
      .toast.leaving { animation: out .25s ease-in both; }
      .bar {
        position: absolute; left: 0; bottom: 0; width: 100%; height: 4px;
        background: var(--bar); transform-origin: left;
        animation: shrink linear both;
      }
      .toast.paused .bar { animation-play-state: paused; }
      .msg { word-break: break-word; }
      @keyframes in  { from { opacity: 0; transform: var(--from); } to { opacity: 1; transform: none; } }
      @keyframes out { from { opacity: 1; transform: none; } to { opacity: 0; transform: var(--from); } }
      @keyframes shrink { from { transform: scaleX(1); } to { transform: scaleX(0); } }
      @media (prefers-reduced-motion: reduce) {
        .toast, .toast.leaving { animation-duration: .01s; }
      }
    `;

    const list = document.createElement('div');
    list.className = 'list';
    root.append(style, list);

    // Attach to <html>, outside <body>
    document.documentElement.appendChild(host);
    return list;
  }

  #show(type, message) {
    const cfg = Toasty.TYPES[type];
    const text = String(message);

    // Console log with type + timestamp
    console[cfg.log](`[${new Date().toISOString()}] [${type.toUpperCase()}] ${text}`);

    // Build element (textContent only -> no HTML injection)
    const el = document.createElement('div');
    el.className = 'toast';
    el.style.setProperty('--bg', cfg.bg);
    el.style.setProperty('--bar', cfg.bar);
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');

    const msg = document.createElement('span');
    msg.className = 'msg';
    msg.textContent = text;

    // Time-left bar: runs for the same length as the timer
    const bar = document.createElement('div');
    bar.className = 'bar';
    bar.style.animationDuration = `${this.#durationMs}ms`;
    el.append(msg, bar);

    // Per-toast timer state (pausable)
    let remaining = this.#durationMs;
    let startedAt = 0;
    let timerId = null;
    let done = false;

    const start = () => {
      el.classList.remove('paused');
      startedAt = Date.now();
      timerId = setTimeout(dismiss, remaining);
    };
    const pause = () => {
      el.classList.add('paused');
      clearTimeout(timerId);
      remaining = Math.max(0, remaining - (Date.now() - startedAt));
    };
    const removeNow = () => {
      if (done) return;
      done = true;
      clearTimeout(timerId);
      el.remove();
    };
    const dismiss = () => {            // animated exit on timeout
      if (done) return;
      el.classList.add('leaving');
      // bar's animationend bubbles up too, so react only to the toast's own
      el.addEventListener('animationend', (e) => { if (e.target === el) removeNow(); });
      setTimeout(removeNow, 400);      // safety net
    };

    el.addEventListener('mouseenter', () => { if (!done && !el.classList.contains('leaving')) pause(); });
    el.addEventListener('mouseleave', () => { if (!done && !el.classList.contains('leaving')) start(); });
    el.addEventListener('click', removeNow);   // immediate removal

    this.#list.appendChild(el);
    start();
    return el;
  }
}