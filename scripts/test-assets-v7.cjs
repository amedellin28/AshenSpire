const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file));
for (const id of ['drowned-reliquary', 'starless-citadel', 'emperor-final']) {
  const audio = read('dist/music/' + id + '.mp3');
  const isMP3 = audio.subarray(0, 3).toString() === 'ID3' || (audio[0] === 255 && (audio[1] & 224) === 224);
  assert.ok(isMP3 && audio.length > 100000, id + ' has substantial valid MP3 data');
  assert.ok(read('dist/ui.js').toString().includes(id + '.mp3'), id + ' is referenced by the UI');
}
for (const name of ['index.html','dist/index.html']) {
  const html = read(name).toString();
  assert.match(html, /data-build="main"/);
  const modules = ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js','ui.js'];
  const positions = modules.map(x => html.indexOf(x));
  assert.ok(positions.every((v, i) => v >= 0 && (i === 0 || v > positions[i-1])), name + ' loads the expansion modules before the game engine');
}
console.log('PASS Production entry points and all three expansion soundtrack assets');
