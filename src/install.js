// iPhone and iPad: a page only fills the screen when it is opened from its own icon, so show how to make one before the game starts.
const n = navigator, ua = n.userAgent || '', mq = (m) => !!globalThis.matchMedia && matchMedia(`(display-mode:${m})`).matches, pad = /iPad/.test(ua) || n.platform === 'MacIntel' && n.maxTouchPoints > 1; // an iPad calls itself a Mac, but no Mac has a touch screen
export const device = {
  ios: pad || /iPhone|iPod/.test(ua), ipad: pad,
  /** opened from its own icon */
  home: n.standalone === true || mq('standalone') || mq('fullscreen') && n.maxTouchPoints > 0,
  /** a browser inside another app: it cannot make icons */
  inapp: /FBAN|FBAV|FB_IAB|Instagram|Zalo|TikTok|musical_ly|BytedanceWebview|Line\/|MicroMessenger|Messenger/i.test(ua),
  chrome: /CriOS|EdgiOS|FxiOS/.test(ua),
};
const I = {
  share: '<path d="M12 15V3.4M8.2 6.8L12 3l3.8 3.8M8 10H6.4A1.4 1.4 0 0 0 5 11.400v8.200A1.400 1.400 0 0 0 6.400 21h11.200a1.400 1.400 0 0 0 1.400-1.400v-8.200A1.400 1.400 0 0 0 17.600 10H16"/>', dots: '<path d="M5.500 12h.01M12 12h.01M18.500 12h.01" stroke-width="3.200"/>',
  add: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.400v7.200M8.400 12h7.200"/>', open: '<circle cx="12" cy="12" r="9"/><path d="M15.700 8.300l-2.200 5.200-5.200 2.200 2.200-5.200z"/>', link: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6.500A2.500 2.500 0 0 0 13.500 4h-7A2.500 2.500 0 0 0 4 6.500v7A2.500 2.500 0 0 0 6.500 16H8"/>',
}, ic = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`, key = (k, t) => `<b class="k">${ic(k)}${t}</b>`;
/** [picture, words] for each step */
export function steps(d = device) {
  if (d.inapp) return [['dots', `Bấm ${key('dots', '')} ở góc màn hình của ứng dụng này`], ['open', `Chọn ${key('open', 'Mở bằng trình duyệt')} hoặc Safari`], ['add', 'Trang mở lại sẽ chỉ tiếp cách đưa ra màn hình chính']];
  const where = d.chrome ? 'ở thanh địa chỉ' : d.ipad ? 'ở góc trên bên phải' : 'ở cạnh dưới';
  return [['share', `Bấm ${key('share', 'Chia sẻ')} ${where}. Không thấy thì bấm ${key('dots', '')} trước`], ['add', `Kéo xuống, chọn ${key('add', 'Thêm vào Màn hình chính')}<small>Máy tiếng Anh: Add to Home Screen</small>`], ['icon', 'Bấm <b>Thêm</b>, rồi mở game từ icon mới']];
}
/** shows the guide over everything; settles when the player would rather go on in the browser */
export function guide(stage) {
  const e = document.createElement('section'); e.id = 'inst'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Đưa game ra màn hình chính'); const L = steps();
  e.innerHTML = `<div class="ibox"><header><img src="icons/icon-192.png" alt="" width="84" height="84"><div><h2>${device.inapp ? 'Mở bằng Safari' : 'Đưa ra màn hình chính'}</h2><p>${device.inapp ? 'Trình duyệt trong ứng dụng này không chơi toàn màn hình được.' : 'Để chơi toàn màn hình như một ứng dụng.'}</p></div></header><ol>${L.map(([k, t]) => `<li><i>${k === 'icon' ? '<img src="icons/icon-192.png" alt="">' : ic(k)}</i><span>${t}</span></li>`).join('')}</ol><footer>${device.inapp ? `<button class="cta" data-i="copy">Chép địa chỉ</button>` : ''}<button class="cta alt" data-i="go">Chơi luôn trên trình duyệt</button>${device.inapp ? '' : '<p>Nên thêm trước khi chơi: tiến trình trên icon và trong trình duyệt được lưu riêng.</p>'}</footer></div>`;
  stage.append(e); return new Promise((ok) => e.addEventListener('click', async (ev) => {
    const b = ev.target.closest('[data-i]'); if (!b) return; if (b.dataset.i === 'copy') { try { await n.clipboard.writeText(location.href); b.textContent = 'Đã chép, dán vào Safari'; } catch { b.textContent = location.host; } return; }
    e.classList.add('out'); setTimeout(() => e.remove(), 300); ok();
  }));
}
