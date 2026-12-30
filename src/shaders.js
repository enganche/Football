// The graphics driver needs a second or two to translate all shaders of a match. three.js drops them with the last
// material that uses them, so one bare material of every kind stays behind and the next match starts from there.
const kept = new Map(); let R = null;
export const keepFor = (renderer) => { R = renderer; };
/** use instead of material.dispose() */
export function retire(m) {
  const q = R && R.properties.has(m) && R.properties.get(m), P = q && q.programs; let fresh = false; if (P) for (const k of P.keys()) if (!kept.has(k)) fresh = true;
  if (!fresh || kept.size > 160) { m.dispose(); return; } for (const k of P.keys()) if (!kept.has(k)) kept.set(k, m);
  for (const k in m) if (m[k] && m[k].isTexture) m[k] = null; for (const u of Object.values(q.uniforms || {})) if (u && u.value && u.value.isTexture) u.value = null; // the shader stays, pictures go
}
