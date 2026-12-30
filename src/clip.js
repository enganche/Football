// Saves a goal replay as an upright video: the match canvas cropped around the ball, with the scorer underneath.
import { crestImg } from './art.js';
import { Sound } from './audio.js';
const W = 720, H = 1280, TYPES = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.64001F,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
export const canClip = () => typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream;
export class ClipRecorder {
  constructor(gl, g) { this.gl = gl; this.g = g; const c = this.c = document.createElement('canvas'); c.width = W; c.height = H; this.x = c.getContext('2d'); const s = c.captureStream(30), a = Sound.stream && Sound.stream(); if (a) a.getAudioTracks().forEach((t) => s.addTrack(t)); const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t)) || ''; this.ext = type.includes('mp4') ? 'mp4' : 'webm'; this.r = new MediaRecorder(s, type ? { mimeType: type, videoBitsPerSecond: 7e6 } : {}); this.D = []; this.r.ondataavailable = (e) => { if (e.data.size) this.D.push(e.data); }; this.r.start(500); this.t = 0; }
  frame(dt) {
    this.t += dt; const x = this.x, gw = this.gl.width, gh = this.gl.height, sw = Math.min(gw, gh * W / H), g = this.g; x.drawImage(this.gl, (gw - sw) / 2, 0, sw, gh, 0, 0, W, H); const s = x.createLinearGradient(0, H - 420, 0, H); s.addColorStop(0, 'rgba(8,11,17,0)'); s.addColorStop(1, 'rgba(8,11,17,.88)'); x.fillStyle = s; x.fillRect(0, H - 420, W, 420);
    const F = (z, w = 800) => { x.font = `${w} ${z}px Archivo, Arial Black, sans-serif`; try { x.fontStretch = 'expanded'; } catch {} }; x.textAlign = 'center'; x.fillStyle = '#fff'; F(66); x.fillText(g.name.toUpperCase(), W / 2, H - 190, W - 60); x.font = '600 30px "Be Vietnam Pro", sans-serif'; x.fillStyle = '#c9f73f'; x.fillText(`Phút ${g.min}`, W / 2, H - 140); const a = crestImg(g.ids[0]), b = crestImg(g.ids[1]); if (a) x.drawImage(a, W / 2 - 190, H - 118, 74, 74); if (b) x.drawImage(b, W / 2 + 116, H - 118, 74, 74); x.fillStyle = '#fff'; F(54); x.fillText(g.score.join(' : '), W / 2, H - 62); x.textAlign = 'left'; F(26); x.fillText('CHÍN MƯƠI', 34, 58);
  }
  stop() { return new Promise((ok) => { this.r.onstop = () => ok(new Blob(this.D, { type: this.r.mimeType })); this.r.stop(); }); }
}
/** hand the file over as a normal download */
export async function saveFile(name, blob) { try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); return 'ok'; } catch { return 'err'; } }
