// Cuts the crowd sounds in public/assets/sound out of six field recordings that their authors placed in the public domain
// (radio aporee, kept by the Internet Archive). Needs ffmpeg and a folder for the originals, about 165 MB:
//   node tools/crowd.mjs <folder>          downloads what is missing, then writes the short files
import { spawnSync } from 'node:child_process'; import { createWriteStream, existsSync, mkdirSync, renameSync, statSync } from 'node:fs'; import { Readable } from 'node:stream'; import { pipeline } from 'node:stream/promises'; import { fileURLToPath } from 'node:url';
const DIR = process.argv[2], OUT = fileURLToPath(new URL('../public/assets/sound/', import.meta.url)), SR = 32000; if (!DIR) throw new Error('node tools/crowd.mjs <folder for the originals>'); mkdirSync(DIR, { recursive: true }); mkdirSync(OUT, { recursive: true });
/** name: [Internet Archive item, kind of file, who recorded it] */
export const FROM = {
  benfica: ['aporee_22905_26605', 'flac', 'Carlos Felgueiras'], leeds: ['aporee_31056_35699', 'flac', 'Alessandro Altavilla'], napoli: ['aporee_67254_77805', 'flac', 'timmermans.noa'],
  madrid: ['aporee_70612_82348', 'mp3', 'Sono Mayrit'], gala: ['aporee_22882_26577', 'mp3', 'emreyucelen'], munich: ['aporee_60840_69926', 'flac', 'Gerhard Wicho'],
};
/** file: layers of [recording, from, length, gain, low cut, high cut], then what is done with them. loop: seconds that repeat without a seam; in, out: fades; rms: loudness in dB; blur: late copies that turn sung words into a distant hum, so that no real club is named */
export const CUT = {
  bed: { mix: [['benfica', 62, 25, 1, 90, 9000]], loop: 21, rms: -20, kb: '48k' },
  hot: { mix: [['gala', 173.4, 10.8, 1, 110, 9000]], loop: 8.6, rms: -20, kb: '48k' },
  goal1: { mix: [['benfica', 109.75, 10.5, 1, 80, 11000]], in: .05, out: 4.5, rms: -14 },
  goal2: { mix: [['napoli', 11.55, 8.2, 1, 90, 11000]], in: .02, out: 5, rms: -15 },
  ooh1: { mix: [['leeds', 84.72, 3, 1, 110, 9000]], in: .04, out: 1.6, rms: -16 },
  ooh2: { mix: [['leeds', 12.98, 3.6, 1, 110, 3200]], in: .04, out: 2, rms: -16 },
  ooh3: { mix: [['madrid', 28.3, 4.6, 1, 110, 9000]], in: .25, out: 2.2, rms: -16 },
  clap: { mix: [['benfica', 18.6, 7, 1, 160, 12000], ['leeds', 186.1, 5.6, .5, 250, 12000]], in: .25, out: 3, rms: -18 },
  boo: { mix: [['gala', 35.9, 7.4, 1, 110, 7000], ['munich', 141.2, 7, .7, 200, 7000]], in: .3, out: 2.4, rms: -17 },
  chant1: { mix: [['madrid', 262, 16, 1, 60, 1900]], in: 2, out: 3, rms: -20, blur: [.07, .16], kb: '32k' },
  chant2: { mix: [['munich', 157.8, 14.5, 1, 60, 1500]], in: 1.2, out: 3, rms: -20, blur: [.06, .13, .21], kb: '32k' },
};
async function fetchAll() { await Promise.all(Object.entries(FROM).map(async ([n, [id, ext]]) => { const to = `${DIR}/${n}.${ext}`; if (existsSync(to) && statSync(to).size > 1e6) return; const j = await (await fetch('https://archive.org/metadata/' + id)).json(); if (!/publicdomain/.test(j.metadata.licenseurl)) throw new Error(n + ': no longer in the public domain'); const f = j.files.find((x) => x.name.endsWith('.' + ext)), r = await fetch(`https://archive.org/download/${id}/${encodeURIComponent(f.name)}`); if (!r.ok) throw new Error(n + ' ' + r.status); await pipeline(Readable.fromWeb(r.body), createWriteStream(to + '.part')); renameSync(to + '.part', to); console.log('downloaded', n); })); }
const run = (a, input) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { input, maxBuffer: 1 << 30 }); if (r.status) throw new Error(String(r.stderr)); return r.stdout; };
function read([n, from, len, , lo, hi]) { const b = run(['-ss', String(from), '-t', String(len), '-i', `${DIR}/${n}.${FROM[n][1]}`, '-af', `aformat=channel_layouts=mono,highpass=f=${lo},highpass=f=${lo},lowpass=f=${hi},aresample=${SR}`, '-f', 'f32le', '-']); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length >> 2 << 2))); }
const db = (v) => 20 * Math.log10(v), un = (d) => 10 ** (d / 20), rms = (x) => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / x.length), peak = (x) => x.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
/** a slow gain ride, so that a loop does not swell and sink every time round */
function even(x) { const w = SR * 1.5, e = new Float32Array(x.length); let s = 0; for (let i = 0; i < x.length + w / 2; i++) { if (i < x.length) s += x[i] ** 2; if (i >= w) s -= x[i - w] ** 2; const c = i - w / 2; if (c >= 0) e[c] = Math.sqrt(s / Math.min(w, i + 1, x.length - i + w)); } const m = rms(x); return x.map((v, i) => v * Math.min(2, (m / (e[i] || m)) ** .8)); }
function make(name, c) {
  const L = c.mix.map(read), n = Math.max(...L.map((x) => x.length)); let x = new Float32Array(n); L.forEach((y, i) => { const g = c.mix[i][3] / rms(y); for (let k = 0; k < y.length; k++) x[k] += y[k] * g; });
  if (c.blur) { const y = x.slice(); c.blur.forEach((s, i) => { const d = Math.round(s * SR); for (let k = d; k < x.length; k++) x[k] += y[k - d] * (.9 - i * .15); }); }
  if (c.loop) { x = even(x); const l = Math.round(c.loop * SR), f = x.length - l, y = new Float32Array(l); for (let k = 0; k < l; k++) y[k] = k < f ? x[k] * Math.sin(k / f * Math.PI / 2) + x[l + k] * Math.cos(k / f * Math.PI / 2) : x[k]; const p = SR / 4; x = new Float32Array(l + 2 * p); for (let k = 0; k < x.length; k++) x[k] = y[(k - p + l) % l]; } // a quarter of a second more at both ends: the seam then falls inside the file, whatever the decoder adds
  else { const a = (c.in || .01) * SR, z = (c.out || 1) * SR; for (let k = 0; k < x.length; k++) x[k] *= Math.min(1, k / a) * Math.min(1, ((x.length - k) / z) ** 1.6); }
  const mid = c.loop ? x : x.slice(0, x.length * .6), g = un(c.rms) / rms(mid); for (let k = 0; k < x.length; k++) x[k] *= g;
  run(['-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-af', 'alimiter=limit=.8:attack=4:release=90:level=disabled', '-c:a', 'libmp3lame', '-b:a', c.kb || '56k', '-map_metadata', '-1', `${OUT}${name}.mp3`], Buffer.from(x.buffer)); console.log(name.padEnd(7), (x.length / SR).toFixed(1) + ' s', 'rms', db(rms(x)).toFixed(1), 'over', db(peak(x) / .8).toFixed(1), Math.round(statSync(`${OUT}${name}.mp3`).size / 1024) + ' KB'); return statSync(`${OUT}${name}.mp3`).size;
}
await fetchAll(); let sum = 0; const only = (process.argv[3] || '').split(',').filter(Boolean); for (const k in CUT) if (!only.length || only.includes(k)) sum += make(k, CUT[k]); console.log('total', Math.round(sum / 1024) + ' KB');
