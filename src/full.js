// Whole screen: entered on the first tap or key after loading, because browsers refuse it without one.
import { device } from './install.js';
const d = document, el = d.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen, out = d.exitFullscreen || d.webkitExitFullscreen;
const flag = d.fullscreenEnabled ?? d.webkitFullscreenEnabled;
export const full = {
  /** false where the browser has no such mode for pages (iPhone) or the frame around the page refuses it */
  can: !!req && flag !== false && !device.home, armed: true, fails: 0, onchange: null,
  on: () => !!(d.fullscreenElement || d.webkitFullscreenElement),
  async enter() {
    if (!this.can || this.on()) return this.on();
    try { await req.call(el, { navigationUI: 'hide' }); this.armed = false; try { const k = navigator.keyboard && navigator.keyboard.lock && navigator.keyboard.lock(['Escape']); k && k.catch(() => {}); } catch {} return true; } // Esc keeps meaning "pause"; holding it still leaves
    catch { if (++this.fails > 1) { this.can = false; this.onchange && this.onchange(false); } return false; }
  },
  leave() { this.armed = false; try { const p = out.call(d); p && p.catch && p.catch(() => {}); } catch {} },
  toggle() { return this.on() ? this.leave() : this.enter(); },
  /** want(): may the page go full by itself right now */
  start(want) {
    const go = (e) => { if (!e.isTrusted || !this.armed || !this.can || this.on() || !want()) return; if (e.type === 'keydown' && /^(Escape|Tab|F\d+|Shift|Control|Alt|Meta)/.test(e.key)) return; if (e.target.closest && e.target.closest('[data-act=full]')) return; this.enter(); };
    for (const t of ['touchend', 'click', 'keydown']) addEventListener(t, go, { capture: true, passive: true });
    // sent away by another app or tab: come back full. Left on purpose: stay out.
    let gone = 0; d.addEventListener('visibilitychange', () => { gone = performance.now(); if (!d.hidden && !this.on() && this.lost) this.armed = true; });
    const ch = () => { const on = this.on(); if (!on) { this.lost = d.hidden || performance.now() - gone < 1200; if (this.lost) this.armed = true; } this.onchange && this.onchange(on); };
    d.addEventListener('fullscreenchange', ch); d.addEventListener('webkitfullscreenchange', ch);
  },
};
