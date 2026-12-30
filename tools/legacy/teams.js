// Fictional clubs and squads. Every club, player and sponsor here is invented.
const SK = ['#f0c9a6', '#e3b088', '#d29a70', '#b97d54', '#96603c', '#6f442a', '#4c2e1d'];
const HC = ['#15100d', '#241812', '#3b2617', '#5a3a1f', '#8a5a2b', '#c49a55', '#7a3318'];
// img: artwork in assets/kits and assets/shirts. The colours feed the radar, the studio lights, numbers and long sleeves.
const kit = (img, a, b, trim, num, sleeve, socks, shorts, shortsNum) => ({ img, a, b, trim, num, sleeve, socks, shorts, shortsNum });
export const REGIONS = ['Miền Biển', 'Miền Núi'];
export const TEAMS = [
  { id: 'hda', name: 'Hải Đăng', short: 'HDA', city: 'Vịnh Sương', ground: 'oldtown', region: 0, sponsor: 'NOVALIS',
    home: kit('hda-home', '#1648b8', '#0b2566', '#ff5a36', '#ffffff', '#1648b8', '#1648b8', '#ffffff', '#1648b8'), away: kit('hda-away', '#f7f3ea', '#1648b8', '#1648b8', '#1648b8', '#f7f3ea', '#f7f3ea', '#1648b8', '#ffffff'), gk: kit('hda-gk', '#35cf7a', '#0b2566', '#0b2566', '#0b2566', '#35cf7a', '#35cf7a', '#0b2566', '#ffffff'),
    form: '4-3-3', atk: 85, mid: 83, def: 81, names: 'Sorvane,Talvik,Obrane,Dagren,Quennar,Liskov,Marendi,Vuhai,Castrel,Ozeki,Brannor,Pellmar,Hoskar,Tribane,Kheldo,Yunari' },
  { id: 'dma', name: 'Đỉnh Mây', short: 'DMA', city: 'Cao nguyên Lạnh', ground: 'lantern', region: 1, sponsor: 'ALTARA',
    home: kit('dma-home', '#6f29ac', '#300a55', '#ffd23f', '#ffffff', '#6f29ac', '#6f29ac', '#300a55', '#ffd23f'), away: kit('dma-away', '#eef0f6', '#6f29ac', '#6f29ac', '#4f1783', '#eef0f6', '#eef0f6', '#6f29ac', '#ffffff'), gk: kit('dma-gk', '#ff8b24', '#1b1b1f', '#1b1b1f', '#1b1b1f', '#ff8b24', '#ff8b24', '#1b1b1f', '#ffffff'),
    form: '4-2-3-1', atk: 84, mid: 86, def: 80, names: 'Grisham,Novael,Tekkori,Ulmaro,Sefton,Barzani,Ilvar,Moreath,Cassiro,Jendrik,Halvorn,Rusko,Aldane,Finmar,Osoku,Wendric' },
  { id: 'rtg', name: 'Rừng Thông', short: 'RTG', city: 'Thung Lũng Xanh', ground: 'ring', region: 1, sponsor: 'FERNWELL',
    home: kit('rtg-home', '#0f7a45', '#ffffff', '#ffffff', '#08351f', '#0f7a45', '#0f7a45', '#ffffff', '#0f7a45'), away: kit('rtg-away', '#1b1e22', '#b8f05a', '#b8f05a', '#ffffff', '#1b1e22', '#1b1e22', '#1b1e22', '#b8f05a'), gk: kit('rtg-gk', '#f7d417', '#1b1e22', '#1b1e22', '#1b1e22', '#f7d417', '#f7d417', '#1b1e22', '#ffffff'),
    form: '4-4-2', atk: 79, mid: 80, def: 84, names: 'Vandemir,Lockren,Ashgrav,Tomaso,Eridan,Kolvane,Pruett,Samoro,Niquel,Drostan,Wayande,Hibiki,Corvan,Lemaro,Stellan,Otieku' },
  { id: 'tda', name: 'Thành Đá', short: 'TDA', city: 'Phố Cổng Nam', ground: 'towers', region: 1, sponsor: 'GRANIT',
    home: kit('tda-home', '#cf1530', '#17191e', '#ffffff', '#ffffff', '#17191e', '#17191e', '#17191e', '#ffffff'), away: kit('tda-away', '#fbfbf9', '#cf1530', '#17191e', '#17191e', '#fbfbf9', '#fbfbf9', '#fbfbf9', '#17191e'), gk: kit('tda-gk', '#24bfe6', '#17191e', '#17191e', '#17191e', '#24bfe6', '#24bfe6', '#24bfe6', '#17191e'),
    form: '3-5-2', atk: 82, mid: 81, def: 83, names: 'Kastner,Borigan,Ferrao,Mokwena,Delvaux,Isander,Trevane,Yoruki,Galmar,Zebriso,Armendal,Oskarin,Pavlen,Rethman,Dunmore,Sikara' },
  { id: 'cva', name: 'Cát Vàng', short: 'CVA', city: 'Bờ Nắng', ground: 'bowl', region: 0, sponsor: 'SOLENNE',
    home: kit('cva-home', '#f9ba0a', '#7a1f12', '#7a1f12', '#5a120a', '#f9ba0a', '#f9ba0a', '#7a1f12', '#f9ba0a'), away: kit('cva-away', '#76c3f0', '#ffffff', '#7a1f12', '#5a120a', '#ffffff', '#76c3f0', '#ffffff', '#5a120a'), gk: kit('cva-gk', '#8d949e', '#f9ba0a', '#f9ba0a', '#1b1e22', '#8d949e', '#8d949e', '#8d949e', '#1b1e22'),
    form: '4-3-3', atk: 86, mid: 82, def: 77, names: 'Ravello,Cintar,Umbassa,Dalmiro,Ortenzi,Jakande,Belisar,Nakoda,Tiberan,Esparol,Kimathi,Rostand,Verane,Alcazen,Moravo,Quilan' },
  { id: 'ctp', name: 'Cảng Thép', short: 'CTP', city: 'Đảo Hàn', ground: 'cliff', region: 0, sponsor: 'KRONMAR',
    home: kit('ctp-home', '#11343d', '#4fe0c8', '#4fe0c8', '#ffffff', '#11343d', '#11343d', '#11343d', '#4fe0c8'), away: kit('ctp-away', '#59e6cf', '#11343d', '#11343d', '#11343d', '#59e6cf', '#59e6cf', '#11343d', '#59e6cf'), gk: kit('ctp-gk', '#f2558f', '#11343d', '#11343d', '#11343d', '#f2558f', '#f2558f', '#f2558f', '#11343d'),
    form: '4-2-3-1', atk: 80, mid: 82, def: 82, names: 'Hallgrim,Tjorven,Adeyomi,Brekken,Suvanto,Lazarek,Inoguchi,Maddern,Orsolo,Venneker,Kjeldar,Ruzgar,Sandovik,Petronel,Umeki,Farrod' },
  { id: 'set', name: 'Sét Đỏ', short: 'SET', city: 'Đồng Bằng Gió', ground: 'wall', region: 0, sponsor: 'VOLTERA',
    home: kit('set-home', '#191b22', '#ff3d5a', '#ff3d5a', '#ffffff', '#191b22', '#ff3d5a', '#191b22', '#ffffff'), away: kit('set-away', '#ff3d5a', '#191b22', '#191b22', '#ffffff', '#ff3d5a', '#191b22', '#ff3d5a', '#ffffff'), gk: kit('set-gk', '#c6f03a', '#191b22', '#191b22', '#191b22', '#c6f03a', '#c6f03a', '#191b22', '#c6f03a'),
    form: '4-4-2', atk: 83, mid: 79, def: 78, names: 'Zelenar,Mbakori,Strovan,Hennick,Calderi,Yavuzen,Dorane,Pietrov,Lunqvar,Azimov,Kestrel,Bonnaro,Teshin,Warrick,Olande,Sorrel' },
  { id: 'skh', name: 'Sao Khuya', short: 'SKH', city: 'Kinh Đô Trắng', ground: 'arch', region: 1, sponsor: 'LUMENOR',
    home: kit('skh-home', '#fcfcfa', '#c9a24a', '#16285c', '#16285c', '#fcfcfa', '#fcfcfa', '#fcfcfa', '#16285c'), away: kit('skh-away', '#14245a', '#c9a24a', '#c9a24a', '#e8c878', '#14245a', '#14245a', '#14245a', '#e8c878'), gk: kit('skh-gk', '#22a39a', '#fcfcfa', '#fcfcfa', '#ffffff', '#22a39a', '#22a39a', '#22a39a', '#ffffff'),
    form: '4-3-3', atk: 88, mid: 87, def: 85, names: 'Aurelin,Montfere,Diakoro,Salvane,Weissmar,Contera,Bellander,Ishimaru,Vascoren,Lamberth,Okonjer,Reinaldt,Costigan,Mirande,Tauber,Eskilde' },
  { id: 'lch', name: 'Lúa Chín', short: 'LCH', city: 'Đồng Bằng Lớn', ground: 'village', region: 1, sponsor: 'AGROVEN', div: 1,
    home: kit('lch-home', '#f2c230', '#0f6b3a', '#0f6b3a', '#0c4a28', '#0f6b3a', '#f2c230', '#0f6b3a', '#f2c230'), away: kit('lch-away', '#ffffff', '#0f6b3a', '#0f6b3a', '#0c4a28', '#ffffff', '#ffffff', '#ffffff', '#0f6b3a'), gk: kit('lch-gk', '#9b8cf0', '#22205a', '#22205a', '#22205a', '#9b8cf0', '#9b8cf0', '#9b8cf0', '#22205a'),
    form: '4-4-2', atk: 74, mid: 75, def: 74 },
  { id: 'hvn', name: 'Hổ Vằn', short: 'HVN', city: 'Rừng Ngập', ground: 'oldtown', region: 0, sponsor: 'TYGRAX', div: 1,
    home: kit('hvn-home', '#ff8a1c', '#15161a', '#15161a', '#15161a', '#ff8a1c', '#ff8a1c', '#15161a', '#ff8a1c'), away: kit('hvn-away', '#15161a', '#ff8a1c', '#ff8a1c', '#ffffff', '#15161a', '#15161a', '#15161a', '#ff8a1c'), gk: kit('hvn-gk', '#4fd3ff', '#15161a', '#15161a', '#15161a', '#4fd3ff', '#4fd3ff', '#4fd3ff', '#15161a'),
    form: '4-3-3', atk: 78, mid: 74, def: 73 },
  { id: 'cdi', name: 'Cánh Diều', short: 'CDI', city: 'Triền Đê', ground: 'ring', region: 1, sponsor: 'ZEPHYLL', div: 1,
    home: kit('cdi-home', '#7cc8f2', '#e0263c', '#e0263c', '#8d1022', '#e0263c', '#7cc8f2', '#ffffff', '#e0263c'), away: kit('cdi-away', '#e0263c', '#ffffff', '#ffffff', '#ffffff', '#e0263c', '#e0263c', '#e0263c', '#ffffff'), gk: kit('cdi-gk', '#2b2f3a', '#7cc8f2', '#7cc8f2', '#ffffff', '#2b2f3a', '#2b2f3a', '#2b2f3a', '#7cc8f2'),
    form: '4-2-3-1', atk: 75, mid: 77, def: 72 },
  { id: 'trd', name: 'Trống Đồng', short: 'TRD', city: 'Cố Đô', ground: 'gold', region: 1, sponsor: 'BRONZIA', div: 1,
    home: kit('trd-home', '#6b3e17', '#d08a35', '#d08a35', '#ffe9c4', '#6b3e17', '#6b3e17', '#3c210b', '#d08a35'), away: kit('trd-away', '#0f5f63', '#d08a35', '#d08a35', '#ffe9c4', '#0f5f63', '#0f5f63', '#0f5f63', '#d08a35'), gk: kit('trd-gk', '#e8e2d4', '#3c210b', '#3c210b', '#3c210b', '#e8e2d4', '#e8e2d4', '#e8e2d4', '#3c210b'),
    form: '3-5-2', atk: 74, mid: 77, def: 76 },
  { id: 'bsa', name: 'Băng Sơn', short: 'BSA', city: 'Eo Trắng', ground: 'lantern', region: 1, sponsor: 'GLACIVO', div: 1,
    home: kit('bsa-home', '#cfeaf6', '#0e2f57', '#0e2f57', '#0e2f57', '#0e2f57', '#cfeaf6', '#0e2f57', '#cfeaf6'), away: kit('bsa-away', '#0e2f57', '#5fb7de', '#5fb7de', '#ffffff', '#0e2f57', '#0e2f57', '#0e2f57', '#5fb7de'), gk: kit('bsa-gk', '#ffd23f', '#0e2f57', '#0e2f57', '#0e2f57', '#ffd23f', '#ffd23f', '#ffd23f', '#0e2f57'),
    form: '4-4-2', atk: 72, mid: 73, def: 78 },
  { id: 'vru', name: 'Vịnh Rùa', short: 'VRU', city: 'Mũi Xanh', ground: 'bowl', region: 0, sponsor: 'TORTUNA', div: 1,
    home: kit('vru-home', '#1f8f5c', '#0c4c5c', '#e8f7c8', '#ffffff', '#0c4c5c', '#0c4c5c', '#0c4c5c', '#e8f7c8'), away: kit('vru-away', '#e8f7c8', '#0c4c5c', '#0c4c5c', '#0c4c5c', '#e8f7c8', '#e8f7c8', '#e8f7c8', '#0c4c5c'), gk: kit('vru-gk', '#ff6fa3', '#0c4c5c', '#0c4c5c', '#0c4c5c', '#ff6fa3', '#ff6fa3', '#ff6fa3', '#0c4c5c'),
    form: '4-2-3-1', atk: 73, mid: 74, def: 77 },
  { id: 'ltr', name: 'Lửa Trại', short: 'LTR', city: 'Phố Lò', ground: 'wall', region: 0, sponsor: 'EMBRIX', div: 1,
    home: kit('ltr-home', '#a81226', '#ffb21f', '#ffb21f', '#ffffff', '#a81226', '#a81226', '#6b0a16', '#ffb21f'), away: kit('ltr-away', '#f4efe8', '#a81226', '#a81226', '#a81226', '#f4efe8', '#f4efe8', '#f4efe8', '#a81226'), gk: kit('ltr-gk', '#5a6470', '#ffb21f', '#ffb21f', '#ffffff', '#5a6470', '#5a6470', '#5a6470', '#ffb21f'),
    form: '4-3-3', atk: 79, mid: 73, def: 72 },
  { id: 'nga', name: 'Ngân Hà', short: 'NGA', city: 'Đài Thiên Văn', ground: 'towers', region: 0, sponsor: 'ORBIVAL', div: 1,
    home: kit('nga-home', '#3a1c80', '#ff7ac8', '#ff7ac8', '#ffffff', '#241056', '#3a1c80', '#241056', '#ff7ac8'), away: kit('nga-away', '#ffd3ec', '#3a1c80', '#3a1c80', '#3a1c80', '#ffd3ec', '#ffd3ec', '#3a1c80', '#ff7ac8'), gk: kit('nga-gk', '#c9f0e4', '#241056', '#241056', '#241056', '#c9f0e4', '#c9f0e4', '#c9f0e4', '#241056'),
    form: '4-3-3', atk: 77, mid: 76, def: 71 },
];
/** The club a player builds in the card mode. */
export const OWN = { id: 'own', name: 'Đội Hình 90', short: 'DH9', city: 'Sân nhà của bạn', ground: 'village', region: -1, sponsor: 'CHÍN MƯƠI',
  home: kit('own-home', '#101a15', '#c9f73f', '#c9f73f', '#ffffff', '#101a15', '#101a15', '#101a15', '#c9f73f'), away: kit('own-away', '#fbfcf7', '#7fa80f', '#101a15', '#101a15', '#fbfcf7', '#fbfcf7', '#fbfcf7', '#101a15'), gk: kit('own-gk', '#ff7a3c', '#101a15', '#101a15', '#101a15', '#ff7a3c', '#ff7a3c', '#ff7a3c', '#101a15') };
export const FORMS = {
  '4-3-3': [['GK', -1, 0], ['LB', -.62, -.74], ['CB', -.72, -.25], ['CB', -.72, .25], ['RB', -.62, .74], ['CM', -.18, -.38], ['CDM', -.36, 0], ['CM', -.18, .38], ['LW', .42, -.70], ['ST', .56, 0], ['RW', .42, .70]],
  '4-4-2': [['GK', -1, 0], ['LB', -.62, -.72], ['CB', -.72, -.24], ['CB', -.72, .24], ['RB', -.62, .72], ['LM', -.05, -.76], ['CM', -.24, -.24], ['CM', -.24, .24], ['RM', -.05, .76], ['ST', .52, -.20], ['ST', .52, .20]],
  '4-2-3-1': [['GK', -1, 0], ['LB', -.62, -.74], ['CB', -.72, -.25], ['CB', -.72, .25], ['RB', -.62, .74], ['CDM', -.36, -.26], ['CDM', -.36, .26], ['LW', .22, -.68], ['CAM', .12, 0], ['RW', .22, .68], ['ST', .56, 0]],
  '3-5-2': [['GK', -1, 0], ['CB', -.70, -.42], ['CB', -.74, 0], ['CB', -.70, .42], ['LM', -.10, -.84], ['CM', -.20, -.34], ['CDM', -.38, 0], ['CM', -.20, .34], ['RM', -.10, .84], ['ST', .52, -.20], ['ST', .52, .20]],
};
const HAIRS = ['crop', 'quiff', 'curly', 'afro', 'long', 'buzz', 'bald', 'crop', 'quiff', 'buzz'];
export const rng = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const BOOT = ['#f6f6f4', '#ff4a2b', '#17181b', '#23d5ab', '#ffe14a', '#3d7bff', '#f6f6f4', '#17181b'];
const cl = (v) => Math.max(30, Math.min(97, Math.round(v)));
export const STATS = ['pace', 'sho', 'pas', 'dri', 'def', 'phy'];
export const POS = ['GK', 'LB', 'CB', 'RB', 'CDM', 'CM', 'CAM', 'LM', 'RM', 'LW', 'RW', 'ST'];
const KIND = { GK: 'g', LB: 'f', RB: 'f', CB: 'c', CDM: 'd', CM: 'm', CAM: 'a', LM: 'w', RM: 'w', LW: 'w', RW: 'w', ST: 's' };
// how much each attribute counts for a position: pace, shooting, passing, dribbling, defending, physical
const W = { f: [.24, .02, .20, .16, .28, .10], c: [.10, .02, .12, .06, .46, .24], d: [.08, .05, .26, .14, .29, .18], m: [.10, .14, .32, .24, .10, .10], a: [.14, .20, .29, .29, .02, .06], w: [.26, .21, .17, .28, .02, .06], s: [.21, .36, .09, .20, .01, .13] };
/** Overall rating of a player in a position (his own by default). */
export function ovr(p, pos = p.pos) {
  if (pos === 'GK') return p.pos === 'GK' ? p.gk : 25; if (p.pos === 'GK') return 30; const w = W[KIND[pos]]; let v = 0; STATS.forEach((k, i) => { v += p[k] * w[i]; }); v = v * 1.06 - 3; if (pos !== p.pos) { const f = KIND[pos], g = p.pos, near = ALT[g] && ALT[g].includes(pos); v -= near ? 0 : f === KIND[g] ? 1 : 5; } return cl(v);
}
export const ALT = { LB: ['LM'], RB: ['RM'], CB: ['CDM'], CDM: ['CM', 'CB'], CM: ['CDM', 'CAM'], CAM: ['CM', 'ST'], LM: ['LW', 'LB'], RM: ['RW', 'RB'], LW: ['LM', 'ST'], RW: ['RM', 'ST'], ST: ['CAM', 'LW', 'RW'] };
/** Face, hair, boots and build. */
export function look(R, pos) {
  const sk = Math.min(6, Math.floor(Math.pow(R(), .9) * 7)), dark = sk > 3, D = KIND[pos];
  return { foot: R() < .24 || pos[0] === 'L' ? 'L' : 'R', skin: SK[sk], hairStyle: dark ? ['buzz', 'curly', 'afro', 'crop', 'bald', 'curly', 'buzz'][Math.floor(R() * 7)] : HAIRS[Math.floor(R() * 10)], hairColor: dark ? HC[Math.floor(R() * 2)] : HC[Math.floor(R() * 7)], beard: R() < .45 ? .25 + R() * .7 : 0, boots: BOOT[Math.floor(R() * 8)], scale: (pos === 'GK' || pos === 'CB' ? 1.03 : D === 'w' || D === 'f' ? .975 : 1) + (R() - .5) * .05, longSleeve: pos === 'GK' || R() < .16 };
}
/** six faces and three builds, fixed by the seed unless chosen */
export const faceOf = (p) => p.face ?? Math.abs((p.seed || 1) * 13 + 5) % 6, buildOf = (p) => p.build ?? (/GK|CB/.test(p.pos) ? [1, 2, 2, 1][(p.seed || 0) % 4] : [0, 1, 1, 0, 2][(p.seed || 0) % 5]);
export const LOOKS = { skin: SK, hair: HC, style: ['crop', 'quiff', 'curly', 'afro', 'long', 'buzz', 'bald'], boots: BOOT.slice(0, 6) };
/** Attributes for a position, given a club's attack, midfield and defence level. */
export function attrs(R, pos, A, M, De, drop = 0, spread = 9) {
  const D = KIND[pos], S = { g: [50, 30, 62, 50, 40, 78], f: [De + 1, 55, M - 5, M - 5, De - 3, De - 6], c: [De - 11, 45, M - 13, De - 18, De + 2, De + 3], d: [M - 8, M - 11, M, M - 3, De - 2, M + 1], m: [M - 5, M - 5, M + 3, M + 1, M - 12, M - 5], a: [M - 2, A - 4, M + 4, A + 2, M - 30, M - 14], w: [A + 5, A - 5, M - 3, A + 3, 44, A - 17], s: [A + 1, A + 4, M - 11, A - 1, 38, A - 5] }[D], o = {}; STATS.forEach((k, i) => { o[k] = cl(S[i] + (R() - .5) * spread - drop); }); o.gk = cl(pos === 'GK' ? De + 2 + (R() - .5) * 5 - drop : 20); return o;
}
/** Signature skills: at most two, fixed by the player's seed and what his position asks for. */
export const TRAITS = { far: 'Sút xa', curl: 'Cứa lòng', head: 'Đánh đầu', fk: 'Đá phạt', drib: 'Rê dắt', speed: 'Bứt tốc', long: 'Chuyền dài', vision: 'Chọc khe', wall: 'Tắc bóng', engine: 'Sung sức', reflex: 'Phản xạ', spot: 'Bắt phạt đền' };
const TPOS = { g: ['reflex', 'spot', 'long'], f: ['speed', 'engine', 'wall', 'long'], c: ['wall', 'head', 'long', 'engine'], d: ['wall', 'engine', 'long', 'far'], m: ['vision', 'long', 'far', 'engine', 'fk'], a: ['vision', 'curl', 'drib', 'fk'], w: ['speed', 'drib', 'curl', 'fk'], s: ['far', 'head', 'curl', 'speed'] };
export function traits(p) { const v = p.pos === 'GK' ? p.gk : (p.sho + p.dri + p.pas + p.def + p.pace) / 5, best = p.pos === 'GK' ? v : Math.max(p.sho, p.dri, p.pas, p.def, p.pace), n = p.t === 'i' || best >= 86 ? 2 : best >= 74 ? 1 : 0; if (!n) return []; const L = TPOS[KIND[p.pos]].slice(), r = rng((p.seed || 7) * 31 + 7), o = []; r(); while (o.length < n) o.push(L.splice(Math.floor(r() * L.length), 1)[0]); return o; }
const NUM = { GK: [1], LB: [3, 15], RB: [2, 22], CB: [4, 5, 6, 13], CDM: [6, 16, 18], CM: [8, 14, 20], CAM: [10], LM: [11, 17], RM: [7, 19], LW: [11, 17], RW: [7, 23], ST: [9, 21, 10] };
const A1 = 'Al,Bre,Cor,Dan,El,Fer,Gal,Hal,Is,Jor,Kas,Lor,Mar,Nor,Or,Pel,Quin,Ras,Sor,Tal,Um,Var,Wel,Yar,Zan,Bel,Dro,Kel,Mir,Ros'.split(','), A2 = 'a,e,i,o,u,an,en,or,ur,al,el,ag,av'.split(','), A3 = 'dor,vik,mar,ren,ric,ton,lis,nov,rin,seth,mund,ko,ri,wen,dal,ber,gan,tis,ro,shi,ven,lan,res,mo'.split(',');
/** An invented surname. */
export const surname = (R) => { for (;;) { const n = A1[Math.floor(R() * 30)] + (R() < .6 ? A2[Math.floor(R() * 13)] : '') + A3[Math.floor(R() * 24)]; if (n.length < 10 && !/(.)\1\1/.test(n)) return n; } };
export function freeNumber(used, pos) { let n = (NUM[pos] || []).find((x) => !used.has(x)); if (!n) { n = pos === 'GK' ? 12 : 24; while (used.has(n)) n++; } used.add(n); return n; }
// ---- the rest of the continent: twelve clubs and eight national sides. nat is the index in NATIONS (cards.js)
const kx = (id, h, a, g) => ({ home: kit(id + '-home', ...h), away: kit(id + '-away', ...a), gk: kit(id + '-gk', ...g) });
export const WORLD = [
  { id: 'vkg', name: 'Vakteren', short: 'VKG', nat: 0, arena: 'Vakthall, Vesterland', ground: 'wall', form: '4-3-3', atk: 85, mid: 84, def: 85, ...kx('vkg', ['#ffc21c', '#0c1d3f', '#0c1d3f', '#0c1d3f', '#0c1d3f', '#ffc21c', '#0c1d3f', '#ffc21c'], ['#f5f7fb', '#0c1d3f', '#0c1d3f', '#0c1d3f', '#f5f7fb', '#f5f7fb', '#f5f7fb', '#0c1d3f'], ['#29c08a', '#0c1d3f', '#0c1d3f', '#0c1d3f', '#29c08a', '#29c08a', '#29c08a', '#0c1d3f']) },
  { id: 'hjo', name: 'Hjortvang', short: 'HJO', nat: 0, arena: 'Hjortpark, Vesterland', ground: 'ring', form: '4-4-2', atk: 79, mid: 81, def: 82, ...kx('hjo', ['#7a1230', '#fff6e6', '#fff6e6', '#fff6e6', '#7a1230', '#7a1230', '#fff6e6', '#7a1230'], ['#fff6e6', '#7a1230', '#7a1230', '#7a1230', '#fff6e6', '#fff6e6', '#7a1230', '#fff6e6'], ['#f08a24', '#3a0a18', '#3a0a18', '#3a0a18', '#f08a24', '#f08a24', '#f08a24', '#3a0a18']) },
  { id: 'cbr', name: 'Costa Brisa', short: 'CBR', nat: 1, arena: 'Estadio del Mar, Costara', ground: 'bowl', form: '4-3-3', atk: 87, mid: 86, def: 80, ...kx('cbr', ['#17c2b2', '#ffffff', '#0a5c56', '#0a5c56', '#ffffff', '#ffffff', '#ffffff', '#0a5c56'], ['#ff8f5a', '#0a5c56', '#0a5c56', '#0a3f3b', '#ff8f5a', '#ff8f5a', '#0a5c56', '#ffffff'], ['#3a3f8f', '#ffffff', '#ffffff', '#ffffff', '#3a3f8f', '#3a3f8f', '#3a3f8f', '#ffffff']) },
  { id: 'tor', name: 'Torreal', short: 'TOR', nat: 1, arena: 'La Corrida, Costara', ground: 'towers', form: '4-2-3-1', atk: 88, mid: 85, def: 84, ...kx('tor', ['#c2182c', '#f4e9d2', '#17120f', '#17120f', '#c2182c', '#17120f', '#17120f', '#ffffff'], ['#17120f', '#e8b23a', '#e8b23a', '#ffffff', '#17120f', '#17120f', '#17120f', '#e8b23a'], ['#6fc3e8', '#17120f', '#17120f', '#17120f', '#6fc3e8', '#6fc3e8', '#6fc3e8', '#17120f']) },
  { id: 'sim', name: 'Simbara', short: 'SIM', nat: 2, arena: 'Uwanja wa Simba, Zambeku', ground: 'bowl', form: '4-3-3', atk: 84, mid: 79, def: 78, ...kx('sim', ['#f3a51d', '#0e5a3a', '#0e5a3a', '#17120f', '#0e5a3a', '#f3a51d', '#0e5a3a', '#f3a51d'], ['#0e5a3a', '#f3a51d', '#f3a51d', '#ffffff', '#0e5a3a', '#0e5a3a', '#0e5a3a', '#f3a51d'], ['#c9ced8', '#17120f', '#17120f', '#17120f', '#c9ced8', '#c9ced8', '#c9ced8', '#17120f']) },
  { id: 'tem', name: 'Tembari', short: 'TEM', nat: 2, arena: 'Tembari Oval, Zambeku', ground: 'village', form: '3-5-2', atk: 78, mid: 80, def: 80, ...kx('tem', ['#58b7e8', '#ffffff', '#1a1c22', '#1a1c22', '#58b7e8', '#58b7e8', '#1a1c22', '#58b7e8'], ['#1a1c22', '#58b7e8', '#58b7e8', '#ffffff', '#1a1c22', '#1a1c22', '#1a1c22', '#58b7e8'], ['#ff6f4a', '#1a1c22', '#1a1c22', '#1a1c22', '#ff6f4a', '#ff6f4a', '#ff6f4a', '#1a1c22']) },
  { id: 'tsu', name: 'Tsukiora', short: 'TSU', nat: 3, arena: 'Sân Trăng Tròn, Hoshima', ground: 'lantern', form: '4-2-3-1', atk: 83, mid: 85, def: 81, ...kx('tsu', ['#24266b', '#e8384f', '#e8384f', '#fdf6ea', '#24266b', '#24266b', '#fdf6ea', '#24266b'], ['#fdf6ea', '#e8384f', '#24266b', '#24266b', '#fdf6ea', '#fdf6ea', '#fdf6ea', '#e8384f'], ['#7fd36b', '#24266b', '#24266b', '#24266b', '#7fd36b', '#7fd36b', '#7fd36b', '#24266b']) },
  { id: 'ryu', name: 'Ryugawa', short: 'RYU', nat: 3, arena: 'Ryugawa Dome, Hoshima', ground: 'arch', form: '4-4-2', atk: 80, mid: 79, def: 81, ...kx('ryu', ['#2a1318', '#b3182e', '#f2c14e', '#f2c14e', '#1c1c20', '#b3182e', '#1c1c20', '#f2c14e'], ['#f2c14e', '#1c1c20', '#1c1c20', '#1c1c20', '#f2c14e', '#f2c14e', '#1c1c20', '#f2c14e'], ['#5fd0c0', '#1c1c20', '#1c1c20', '#1c1c20', '#5fd0c0', '#5fd0c0', '#5fd0c0', '#1c1c20']) },
  { id: 'val', name: 'Valcour', short: 'VAL', nat: 4, arena: 'Parc Valcour, Merovia', ground: 'oldtown', form: '4-3-3', atk: 86, mid: 87, def: 82, ...kx('val', ['#1f2c63', '#f7b7c9', '#f7b7c9', '#ffffff', '#f7b7c9', '#f7b7c9', '#1f2c63', '#f7b7c9'], ['#ffffff', '#f28aa8', '#1f2c63', '#1f2c63', '#ffffff', '#ffffff', '#ffffff', '#1f2c63'], ['#e6d23c', '#1f2c63', '#1f2c63', '#1f2c63', '#e6d23c', '#e6d23c', '#e6d23c', '#1f2c63']) },
  { id: 'bri', name: 'Brisemont', short: 'BRI', nat: 4, arena: 'Stade du Moulin, Merovia', ground: 'ring', form: '4-4-2', atk: 77, mid: 78, def: 80, ...kx('bri', ['#8fa63a', '#fffbe9', '#4c5a1f', '#33400f', '#4c5a1f', '#4c5a1f', '#fffbe9', '#33400f'], ['#d9452b', '#fffbe9', '#fffbe9', '#fffbe9', '#d9452b', '#d9452b', '#33400f', '#fffbe9'], ['#26262c', '#d9e36b', '#d9e36b', '#d9e36b', '#26262c', '#26262c', '#26262c', '#d9e36b']) },
  { id: 'gau', name: 'Gauchara', short: 'GAU', nat: 5, arena: 'El Cóndor, Pampora', ground: 'gold', form: '3-5-2', atk: 85, mid: 82, def: 79, ...kx('gau', ['#ffffff', '#1b1d24', '#f6c945', '#1b1d24', '#1b1d24', '#ffffff', '#1b1d24', '#f6c945'], ['#f6c945', '#1b1d24', '#1b1d24', '#1b1d24', '#f6c945', '#1b1d24', '#1b1d24', '#f6c945'], ['#b04ad0', '#ffffff', '#ffffff', '#ffffff', '#b04ad0', '#b04ad0', '#b04ad0', '#ffffff']) },
  { id: 'gal', name: 'Galeon', short: 'GAL', nat: 6, arena: 'Bến Thuyền Buồm, Karavell', ground: 'cliff', form: '4-3-3', atk: 82, mid: 83, def: 83, ...kx('gal', ['#0b6b5c', '#f0c465', '#f0c465', '#ffffff', '#0b6b5c', '#0b6b5c', '#ffffff', '#0b6b5c'], ['#ffffff', '#e2453c', '#0b6b5c', '#0b6b5c', '#ffffff', '#ffffff', '#0b6b5c', '#ffffff'], ['#ff9ac0', '#0b3f36', '#0b3f36', '#0b3f36', '#ff9ac0', '#ff9ac0', '#ff9ac0', '#0b3f36']) },
];
export const NATS = [
  { id: 'ves', name: 'Vesterland', short: 'VES', nat: 0, form: '4-3-3', atk: 85, mid: 85, def: 87, ground: 'wall', arena: 'Sân quốc gia Vesterland', ...kx('ves', ['#1f4fa8', '#ffd23f', '#ffd23f', '#ffffff', '#1f4fa8', '#1f4fa8', '#ffffff', '#1f4fa8'], ['#ffffff', '#1f4fa8', '#1f4fa8', '#1f4fa8', '#ffffff', '#ffffff', '#1f4fa8', '#ffffff'], ['#f2f24a', '#122f68', '#122f68', '#122f68', '#f2f24a', '#f2f24a', '#f2f24a', '#122f68']) },
  { id: 'cos', name: 'Costara', short: 'COS', nat: 1, form: '4-3-3', atk: 89, mid: 87, def: 84, ground: 'towers', arena: 'Sân quốc gia Costara', ...kx('cos', ['#ffd23f', '#138a4b', '#138a4b', '#0b4a2a', '#ffd23f', '#ffffff', '#138a4b', '#ffd23f'], ['#138a4b', '#ffd23f', '#ffd23f', '#ffd23f', '#138a4b', '#138a4b', '#ffffff', '#138a4b'], ['#4a5564', '#ffd23f', '#ffd23f', '#ffd23f', '#4a5564', '#4a5564', '#4a5564', '#ffd23f']) },
  { id: 'zam', name: 'Zambeku', short: 'ZAM', nat: 2, form: '4-4-2', atk: 86, mid: 81, def: 81, ground: 'bowl', arena: 'Sân quốc gia Zambeku', ...kx('zam', ['#e0601c', '#138a4b', '#17181b', '#ffffff', '#e0601c', '#e0601c', '#17181b', '#e0601c'], ['#ffffff', '#138a4b', '#138a4b', '#17181b', '#ffffff', '#ffffff', '#ffffff', '#138a4b'], ['#58c8f0', '#17181b', '#17181b', '#17181b', '#58c8f0', '#58c8f0', '#58c8f0', '#17181b']) },
  { id: 'hos', name: 'Hoshima', short: 'HOS', nat: 3, form: '4-2-3-1', atk: 83, mid: 87, def: 82, ground: 'lantern', arena: 'Sân quốc gia Hoshima', ...kx('hos', ['#26215e', '#ff8a7a', '#ff8a7a', '#ffffff', '#26215e', '#26215e', '#ffffff', '#26215e'], ['#ffffff', '#ff8a7a', '#26215e', '#26215e', '#ffffff', '#ffffff', '#26215e', '#ffffff'], ['#b8e04a', '#15123c', '#15123c', '#15123c', '#b8e04a', '#b8e04a', '#b8e04a', '#15123c']) },
  { id: 'mer', name: 'Merovia', short: 'MER', nat: 4, form: '4-3-3', atk: 88, mid: 88, def: 86, ground: 'oldtown', arena: 'Sân quốc gia Merovia', ...kx('mer', ['#6b1f5c', '#ffd9a0', '#ffd9a0', '#ffffff', '#6b1f5c', '#6b1f5c', '#ffffff', '#6b1f5c'], ['#ffd9a0', '#6b1f5c', '#6b1f5c', '#6b1f5c', '#ffd9a0', '#ffd9a0', '#6b1f5c', '#ffd9a0'], ['#2f9be0', '#ffffff', '#ffffff', '#ffffff', '#2f9be0', '#2f9be0', '#2f9be0', '#ffffff']) },
  { id: 'pam', name: 'Pampora', short: 'PAM', nat: 5, form: '4-4-2', atk: 88, mid: 84, def: 83, ground: 'gold', arena: 'Sân quốc gia Pampora', ...kx('pam', ['#6cc0ee', '#ffffff', '#1d2f6f', '#1d2f6f', '#6cc0ee', '#ffffff', '#1d2f6f', '#ffffff'], ['#1d2f6f', '#6cc0ee', '#6cc0ee', '#ffffff', '#1d2f6f', '#1d2f6f', '#1d2f6f', '#6cc0ee'], ['#ffb13d', '#1d2f6f', '#1d2f6f', '#1d2f6f', '#ffb13d', '#ffb13d', '#ffb13d', '#1d2f6f']) },
  { id: 'kar', name: 'Karavell', short: 'KAR', nat: 6, form: '4-2-3-1', atk: 81, mid: 82, def: 85, ground: 'cliff', arena: 'Sân quốc gia Karavell', ...kx('kar', ['#0b6b5c', '#ffffff', '#ffffff', '#f0c465', '#0b6b5c', '#0b6b5c', '#ffffff', '#0b6b5c'], ['#f0c465', '#0b6b5c', '#0b6b5c', '#0b6b5c', '#f0c465', '#f0c465', '#0b6b5c', '#f0c465'], ['#e2453c', '#ffffff', '#ffffff', '#ffffff', '#e2453c', '#e2453c', '#e2453c', '#ffffff']) },
  { id: 'lac', name: 'Lạc Hải', short: 'LAC', nat: 7, form: '4-3-3', atk: 82, mid: 83, def: 80, ground: 'arch', arena: 'Sân quốc gia Lạc Hải', ...kx('lac', ['#0e7490', '#ffd23f', '#ffd23f', '#ffffff', '#0e7490', '#0e7490', '#0e7490', '#ffd23f'], ['#ffffff', '#ffd23f', '#0e7490', '#0e7490', '#ffffff', '#ffffff', '#ffffff', '#0e7490'], ['#e85a8a', '#ffffff', '#ffffff', '#ffffff', '#e85a8a', '#e85a8a', '#e85a8a', '#ffffff']) },
];
// invented surnames with a flavour of each country, and what its people tend to look like: [skin from, skin to, hair colours]
const NAMES = [['Hal,Sten,Bjor,Ek,Lind,Torv,Ask,Nor,Ulf,Dal', 'sen,gaard,strand,vik,holm,rud,berg,lund'], ['Mar,Al,Cor,Ver,San,Bel,Cas,Ro,Del,Tor', 'tero,dez,quina,varo,rales,mira,nado,cano'], ['Ka,Mo,Oba,Nde,Zu,Ta,Ama,Ko,Chi,Lu', 'lunga,banda,kwesi,tembo,juma,ndiro,soka,zuri'], ['Haya,Mori,Taka,Shi,Kuro,Ao,Nishi,Fuji,Oka,Mizu', 'moto,shima,kawa,da,hara,no,mura,zaki'], ['Bel,Mar,Du,La,Vau,Cha,Fon,Gir,Le,Pre', 'mont,lier,rand,vigne,dreau,court,tier,noir'], ['Bar,Fer,Gua,Lu,Mor,Pi,Qui,Sil,Va,Zu'  , 'reira,noso,lucci,gado,raldi,netti,roga,vero'], ['Anto,Kos,Dra,Mil,Pet,Sta,Vla,Yan,Ste,Mar', 'nakis,dis,vic,ros,lakis,nov,melis,tiris'], ['Văn ,Minh ,Quang ,Đức ,Hữu ,Tuấn ,Công ,Xuân ,Hoàng ,Thanh ', 'Khôi,Lâm,Tài,Dũng,Phong,Sơn,Bình,Hậu,Thắng,Đạt']].map((x) => x.map((y) => y.split(',')));
const TONE = [[0, 1, [2, 3, 4, 5, 6]], [1, 4, [0, 1, 2]], [4, 6, [0, 1]], [0, 2, [0, 1]], [0, 5, [0, 1, 2, 3]], [0, 4, [0, 1, 2, 3]], [0, 3, [0, 1, 2]], [1, 3, [0, 1]]];
const used2 = new Set();
function nameOf(Q, n) { const [a, b] = NAMES[n]; for (;;) { const s = a[Math.floor(Q() * a.length)] + b[Math.floor(Q() * b.length)]; if (!used2.has(s) || used2.size > 600) { used2.add(s); return s; } } }
function looks(R, n) { const [a, b, h] = TONE[n], sk = a + Math.floor(R() * (b - a + 1)), o = { skin: SK[sk], hairColor: HC[h[Math.floor(R() * h.length)]] }; if (sk < 4) o.hairStyle = HAIRS[Math.floor(R() * 10)]; return o; }
function build(t, ti) {
  t.div = t.div || 0; const R = rng(ti * 977 + 31), Q = rng(ti * 131 + 5), N = t.names ? t.names.split(',') : Array.from({ length: 16 }, () => t.nat === undefined ? surname(Q) : nameOf(Q, t.nat)), F = FORMS[t.form], used = new Set(), bench = ['GK', 'CB', 'CM', 'LW', 'ST'];
  const mk = (pos, name, i, drop) => ({ number: freeNumber(used, pos), name, pos, ...attrs(R, pos, t.atk, t.mid, t.def, drop), ...look(R, pos), ...(t.nat === undefined ? {} : looks(R, t.nat)), seed: ti * 100 + i + 1 });
  t.squad = F.map((f, i) => mk(f[0], N[i], i, 0)); t.bench = bench.map((b, i) => mk(b, N[11 + i], 11 + i, 5));
  t.squad[6].armband = true; t.tac = { line: [1, 1, 0, 1, 2, 0, 2, 1, 0, 2, 1, 1, 0, 0, 2, 1][ti % 16], press: [1, 1, 1, 0, 2, 1, 2, 1, 1, 2, 1, 1, 0, 1, 2, 0][ti % 16], width: [2, 1, 1, 0, 2, 1, 1, 1, 1, 2, 2, 0, 1, 1, 1, 0][ti % 16], build: [1, 0, 2, 1, 1, 1, 2, 0, 1, 2, 0, 1, 2, 1, 1, 0][ti % 16] }; t.ovr = Math.round((t.atk + t.mid + t.def) / 3); t.stars = Math.max(2.5, Math.min(5, Math.round((t.ovr - 62) / 5 * 2) / 2));
}
TEAMS.forEach(build); WORLD.forEach((t, i) => { t.div = 2; build(t, 16 + i); }); NATS.forEach((t, i) => { t.div = 3; build(t, 28 + i); });
export const D1 = TEAMS.filter((t) => !t.div).map((t) => t.id), D2 = TEAMS.filter((t) => t.div).map((t) => t.id);
/** every side that can be picked for a friendly: home clubs, foreign clubs, countries */
export const ALL = [...TEAMS, ...WORLD, ...NATS];
const BY = Object.fromEntries([OWN, ...ALL].map((t) => [t.id, t]));
export const teamById = (id) => BY[id];
