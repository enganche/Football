// Pictures of gamepad buttons in their real shapes and colours. A slot is a place on the pad: d r l u (the four face buttons), l1 r1 l2 sprint (shoulders and triggers), move side (left stick), skill (right stick).
/** which family a pad belongs to, from the name the browser gives it. Anything unknown reports itself as an Xbox pad on Windows. */
export const padKind = (id = '') => /054c|sony|dualsense|dualshock|playstation|^wireless controller/i.test(id) ? 'ps' : /057e|nintendo|switch|joy-?con|^pro controller/i.test(id) ? 'switch' : 'xbox';
export const KINDS = { auto: 'Tự nhận', xbox: 'Xbox', ps: 'PlayStation', switch: 'Switch' };
const INK = '#10151e', LIGHT = '#fff', svg = (w, name, x) => `<svg class="pi" viewBox="0 0 ${w} 24" role="img" aria-label="${name}">${x}</svg>`, text = (t, x, y, size, fill = INK) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}">${t}</text>`;
const disc = (fill, rim) => `<circle cx="12" cy="12" r="10.6" fill="${fill}" stroke="${rim}" stroke-width="1.4"/>`;
// Xbox: a coloured button with its letter
const XB = { d: ['A', '#3c9f2f'], r: ['B', '#d9232e'], l: ['X', '#1f6fd6'], u: ['Y', '#f5b800', INK] };
// PlayStation: a dark button with a coloured sign
const PS = { d: ['chéo', '#7fb0ff', 'M7.6 7.6l8.8 8.8M16.4 7.6l-8.8 8.8'], r: ['tròn', '#ff5f66', 'M12 6.7a5.3 5.3 0 1 0 .01 0z'], l: ['vuông', '#f48bd6', 'M7.4 7.4h9.2v9.2H7.4z'], u: ['tam giác', '#3fe0a0', 'M12 6.1l5.6 9.7H6.4z'] };
// Switch: the letters sit the other way round
const SW = { d: 'B', r: 'A', l: 'Y', u: 'X' };
const SHOULDER = { xbox: { l1: 'LB', r1: 'RB', l2: 'LT', sprint: 'RT' }, ps: { l1: 'L1', r1: 'R1', l2: 'L2', sprint: 'R2' }, switch: { l1: 'L', r1: 'R', l2: 'ZL', sprint: 'ZR' } };
const face = (s, kind) => kind === 'ps' ? svg(24, PS[s][0], disc('#1a2030', '#c9d2e0') + `<path d="${PS[s][2]}" fill="none" stroke="${PS[s][1]}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`) : kind === 'switch' ? svg(24, SW[s], disc('#1a2030', '#c9d2e0') + text(SW[s], 12, 17, 14.5, LIGHT)) : svg(24, XB[s][0], disc(XB[s][1], 'rgba(255,255,255,.55)') + text(XB[s][0], 12, 17.1, 14.8, XB[s][2] || LIGHT));
// bumper: long and low, the outer corner sweeps down. Trigger: a tall dome that leans out and flares at the foot.
const flip = (w, right, d) => `<path d="${d}" fill="${LIGHT}" stroke="${INK}" stroke-opacity=".45" stroke-width=".8"${right ? ` transform="matrix(-1 0 0 1 ${w} 0)"` : ''}/>`;
const bumper = (t, right) => svg(32, t, flip(32, right, 'M4 20.5h24.4a2.6 2.6 0 0 0 2.6-2.6V7.1a2.6 2.6 0 0 0-2.6-2.6H14.5C7 4.5 1.5 9.6 1.5 17.6c0 1.9.8 2.9 2.5 2.9z') + text(t, right ? 14.6 : 17.4, 17, 12.4));
const trigger = (t, right) => svg(26, t, flip(26, right, 'M4.2 22.6h18a1.9 1.9 0 0 0 1.9-1.9V8.6A7.2 7.2 0 0 0 16.9 1.4h-2.1C8.6 1.4 5.6 5 4.4 10.4L2.1 19.8c-.5 1.8.4 2.8 2.1 2.8z') + text(t, right ? 12.2 : 13.8, 17.6, 12.2));
// stick: a cap with its letter in a ring; arrows show which way to push
const ARROW = { up: 'M12-.6l2.9 3.1H9.1z', down: 'M12 24.6l-2.9-3.1h5.8z', left: 'M-.6 12l3.1-2.9v5.8z', right: 'M24.6 12l-3.1 2.9V9.1z' };
const stick = (t, name, ways) => svg(24, name, `<circle cx="12" cy="12" r="8.4" fill="${LIGHT}" stroke="${INK}" stroke-opacity=".45" stroke-width=".8"/>` + text(t, 12, 16.7, 13.4) + `<path d="${ways.map((w) => ARROW[w]).join('')}" fill="${LIGHT}" stroke="${INK}" stroke-opacity=".55" stroke-width=".5"/>`);
/** the picture for a slot on this family of pad */
export function padIcon(slot, kind = 'xbox') {
  if (slot === 'start') return svg(24, kind === 'ps' ? 'Options' : kind === 'switch' ? 'cộng' : 'Menu', disc('#e9edf3', INK) + `<path d="${kind === 'switch' ? 'M12 7v10M7 12h10' : 'M7.5 8.500h9M7.5 12h9M7.5 15.500h9'}" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`); if (slot === 'r2') slot = 'sprint';
  if (XB[slot]) return face(slot, kind); const n = SHOULDER[kind][slot]; if (n) return (slot[1] === '1' ? bumper : trigger)(n, slot === 'r1' || slot === 'sprint');
  if (slot === 'move' || slot === 'side') return stick('L', 'cần trái', slot === 'side' ? ['left', 'right'] : Object.keys(ARROW)); return stick('R', 'cần phải', Object.keys(ARROW));
}
