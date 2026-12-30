// Putting a match together takes a second or more. It is done in small parts, so the loading screen keeps moving.
import { $ } from './ui.js';
import { COMPS, look, say, markUrl } from './comps.js';
import { crestUrl } from './art.js';
import { ground } from './grounds.js';
import { TIMES } from './stadium.js';
import { shirt } from './teams.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** the next frame; a hidden tab gets no frames, so a short timer steps in */
export const breath = () => new Promise((ok) => { let d = 0; const f = () => { if (!d) { d = 1; ok(); } }; requestAnimationFrame(f); setTimeout(f, 60); });
/** step aside for whatever the browser wants to do next, without waiting for a frame */
const line = new MessageChannel(), queue = []; line.port1.onmessage = () => queue.shift()(); const aside = () => new Promise((ok) => { queue.push(ok); line.port2.postMessage(0); });
/** called between two parts of a long job: lets the browser draw once this slice of time is used up. False when the job was called off */
export function pacer(alive, ms = 14) { let t = performance.now(); return async (now) => { if (now) { await breath(); t = performance.now(); } else if (performance.now() - t > ms) { await aside(); t = performance.now(); } return alive(); }; }

const TIPS = ['Giữ nút càng lâu, cú sút hay đường chuyền càng mạnh. Thả trong vùng xanh là vừa lực.', 'Chọc khe khi đồng đội đã bắt đầu băng lên, đừng đợi họ dừng lại.', 'Chạy nhanh liên tục thì cầu thủ mau mệt. Để dành sức cho lúc bứt tốc.', 'Khi phòng ngự, giữ khoảng cách rồi mới tranh bóng. Lao vào sớm dễ bị vượt qua.', 'Hết hiệp một, xem lại chiến thuật và thay người đã mệt.', 'Bị ép sát thì chuyền về. Giữ được bóng là giữ được trận đấu.', 'Đang dẫn trước, chuyển sang lối chơi phòng ngự để giữ kết quả.', 'Tạt bóng khi trong vòng cấm đã có người của mình.', 'Có thể chỉnh vị trí và cỡ nút cảm ứng trong phần Điều khiển.', 'Bàn thắng đẹp có thể xem lại và lưu thành clip sau trận.'];
let tip = Math.floor(Math.random() * TIPS.length);
export const curtain = {
  /** T: home and away club, K: their shirts, o: {comp, stage, title, ground, time, names} */
  up(T, K, o) {
    const e = $('#ready'), D = ground(o.ground), side = (t, i) => `<div><img src="${crestUrl(t.id)}" alt=""><b>${esc(t.name)}</b></div>`; e.className = ''; e.hidden = false; tip = (tip + 1) % TIPS.length;
    e.style.cssText = `${o.comp ? look(o.comp) + ';' : ''}--k0:${shirt(K[0])};--k1:${shirt(K[1])}`; e.dataset.comp = o.comp || '';
    e.innerHTML = `<div class="bg"><u></u><u></u></div><div class="rh">${o.comp ? `<img src="${markUrl(o.comp)}" alt=""><b>${say(o.comp, COMPS[o.comp].word)}</b>` : ''}<span>${esc(o.stage || o.title || '')}</span></div><div class="rv">${side(T[0], 0)}${side(T[1], 1)}</div><div class="rs"><b>${esc(D.name)}</b><span>${esc(D.city)} · ${D.cap.toLocaleString('vi-VN')} chỗ · ${(TIMES[o.time] || TIMES.day).name}</span></div><div class="rb" role="progressbar" aria-label="Đang tải trận đấu"><u></u><i></i></div><p>${TIPS[tip]}</p>`; this.bar = e.querySelector('.rb'); this.set(.03);
  },
  set(v) { if (this.bar) { this.bar.firstChild.style.transform = `scaleX(${v})`; this.bar.setAttribute('aria-valuenow', Math.round(v * 100)); } },
  down() { const e = $('#ready'); this.bar = null; if (e.hidden) return; e.classList.add('out'); clearTimeout(this.t); this.t = setTimeout(() => { if (e.classList.contains('out')) { e.hidden = true; e.innerHTML = ''; } }, 320); },
};
