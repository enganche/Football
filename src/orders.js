// Orders shouted from the pitch: things a side can be told while the ball is rolling, on top of the tactics board, which they never change.
// Mixed into Match.prototype; no rendering or DOM code.
/** side: when it makes sense; time: how long it lasts in seconds, none = until it is called off; not: the orders it cancels */
export const ORDERS = {
  run: { name: 'Chạy chỗ', say: 'Đồng đội băng lên', side: 'att' },
  lap: { name: 'Chồng biên', say: 'Hậu vệ biên lên tham gia tấn công', side: 'att', time: 20 },
  box: { name: 'Tràn vòng cấm', say: 'Thêm người vào vòng cấm', side: 'att', time: 20 },
  press: { name: 'Áp sát', say: 'Cả đội lên ép, tốn sức hơn', side: 'def', time: 20, not: ['deep'] },
  high: { name: 'Dâng cao', say: 'Hàng thủ đẩy lên, coi chừng bóng sau lưng', side: 'def', not: ['deep'] },
  deep: { name: 'Lùi sâu', say: 'Cả khối lùi về che khung thành', side: 'def', not: ['high', 'press'] },
};
export const Orders = {
  /** seconds an order still has to run, 0 when it is not in force */
  ordered(T, id) { const u = T.ord && T.ord[id]; return u > this.t ? u - this.t : 0; },
  /** give an order, or call it off when it is already in force. true: given, false: called off, null: not possible now */
  order(T, id) {
    const O = ORDERS[id], o = this.owner; if (!O || T.lock || this.pens || this.phase === 'full') return null; const L = T.ord || (T.ord = {});
    if (id === 'run') { if (!o || o.T !== T || this.phase !== 'play') return null; this.triggerRun(T); return true; }
    if (this.ordered(T, id)) { L[id] = 0; return false; } L[id] = O.time ? this.t + O.time : Infinity; for (const n of O.not || []) L[n] = 0; return true;
  },
  /** how hard this side closes down, 0 to 2, and how high its back line stands, 1 is normal */
  pressing(T) { return this.ordered(T, 'press') ? 2 : this.ordered(T, 'deep') ? Math.max(0, T.tac.press - 1) : T.tac.press; },
  depth(T) { return T.tac.line + (this.ordered(T, 'high') ? 1.4 : this.ordered(T, 'deep') ? -1.4 : 0); },
};
