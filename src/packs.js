// The broadcast look of each competition: which title card, team sheet and wipe it uses, and the character of its music.
// Colours and type come from comps.js; the scoreboards and the shapes of everything here are in tv.css, one block for each competition.
// title: halves, panel, blocks, poster, board, ticket, band, corner. sheet: pitch, list, cards, names. wipe: see #wipe in tv.css. tune: see music.js
const P = (title, sheet, wipe, tune, o) => ({ title, sheet, wipe, tune, ...o });
export const PACKS = {
  league: P('halves', 'pitch', 'peak', 'march', { gate: 'peak' }),
  second: P('board', 'list', 'blinds', 'drive', { gate: 'box' }),
  cup: P('ticket', 'cards', 'tear', 'march', { gate: 'arch', dim: 1 }),
  super: P('halves', 'names', 'split', 'drive', { gate: 'box', dim: 1 }),
  group: P('panel', 'pitch', 'iris', 'hymn', { gate: 'ring', dim: 1 }),
  wave: P('panel', 'list', 'wave', 'drive', { gate: 'ring' }),
  nations: P('poster', 'pitch', 'ribbon', 'hymn', { gate: 'box' }),
  asia: P('poster', 'cards', 'petal', 'hymn', { gate: 'arch', dim: 1 }),
  asean: P('poster', 'list', 'wave', 'bright', { gate: 'peak' }),
  summer: P('poster', 'names', 'sun', 'bright', { gate: 'ring' }),
  eng: P('band', 'cards', 'steps', 'march', { gate: 'box' }),
  esp: P('blocks', 'list', 'sun', 'bright', { gate: 'box' }),
  ita: P('band', 'pitch', 'slant', 'hymn', { gate: 'peak' }),
  ger: P('blocks', 'pitch', 'doors', 'drive', { gate: 'box' }),
  fra: P('corner', 'list', 'split', 'drive', { gate: 'box', dim: 1 }),
  bra: P('halves', 'cards', 'diamond', 'bright', { gate: 'arch' }),
  arg: P('band', 'names', 'ribbon', 'march', { gate: 'arch' }),
  usa: P('corner', 'cards', 'slant', 'drive', { gate: 'peak', dim: 1 }),
  ksa: P('panel', 'cards', 'arch', 'hymn', { gate: 'arch', dim: 1 }),
  jpn: P('corner', 'names', 'iris', 'bright', { gate: 'box' }),
  kor: P('board', 'pitch', 'steps', 'drive', { gate: 'peak', dim: 1 }),
};
/** two national sides in a friendly: no competition, the game's own colours */
export const OWN = P('corner', 'pitch', 'slant', 'hymn', { gate: 'box' });
export const packOf = (id) => PACKS[id] || OWN;
