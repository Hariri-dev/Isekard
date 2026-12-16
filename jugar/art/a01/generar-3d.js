// Genera la capa transparente de Bellota a partir del arte base.
// Uso: node art/a01/generar-3d.js
const fs = require('fs');
const zlib = require('zlib');

const sourcePath = 'art/a01/base.png';
const outputPath = 'art/a01/pop.png';
const source = fs.readFileSync(sourcePath);
let pos = 8, width = 0, height = 0, bitDepth = 0, colorType = 0, interlace = 0;
const idat = [];

while (pos < source.length) {
  const size = source.readUInt32BE(pos);
  const type = source.toString('ascii', pos + 4, pos + 8);
  const data = source.subarray(pos + 8, pos + 8 + size);
  pos += size + 12;
  if (type === 'IHDR') {
    width = data.readUInt32BE(0);
    height = data.readUInt32BE(4);
    bitDepth = data[8];
    colorType = data[9];
    interlace = data[12];
  } else if (type === 'IDAT') idat.push(data);
  else if (type === 'IEND') break;
}
if (bitDepth !== 8 || colorType !== 2 || interlace !== 0) {
  throw new Error(`PNG no compatible: ${width}×${height}, depth=${bitDepth}, tipo=${colorType}, entrelazado=${interlace}`);
}

// Decodifica las filas RGB y los filtros PNG.
const packed = zlib.inflateSync(Buffer.concat(idat));
const bpp = 3, stride = width * bpp, rgb = Buffer.alloc(stride * height);
let read = 0;
const paeth = (a, b, c) => {
  const p = a + b - c, da = Math.abs(p - a), db = Math.abs(p - b), dc = Math.abs(p - c);
  return da <= db && da <= dc ? a : db <= dc ? b : c;
};
for (let y = 0; y < height; y++) {
  const filter = packed[read++], row = y * stride;
  for (let x = 0; x < stride; x++) {
    const value = packed[read++], left = x >= bpp ? rgb[row + x - bpp] : 0;
    const above = y ? rgb[row - stride + x] : 0;
    const upperLeft = y && x >= bpp ? rgb[row - stride + x - bpp] : 0;
    let result = value;
    if (filter === 1) result = (value + left) & 255;
    else if (filter === 2) result = (value + above) & 255;
    else if (filter === 3) result = (value + Math.floor((left + above) / 2)) & 255;
    else if (filter === 4) result = (value + paeth(left, above, upperLeft)) & 255;
    else if (filter !== 0) throw new Error(`Filtro PNG desconocido: ${filter}`);
    rgb[row + x] = result;
  }
}

// Hace transparente solo el fondo blanco conectado al borde del lienzo.
const pixels = width * height, background = new Uint8Array(pixels), queue = new Uint32Array(pixels);
let head = 0, tail = 0;
const nearWhite = i => {
  const k = i * 3, r = rgb[k], g = rgb[k + 1], b = rgb[k + 2];
  return Math.min(r, g, b) >= 235 && Math.max(r, g, b) - Math.min(r, g, b) <= 24;
};
const enqueue = i => {
  if (!background[i] && nearWhite(i)) { background[i] = 1; queue[tail++] = i; }
};
for (let x = 0; x < width; x++) { enqueue(x); enqueue((height - 1) * width + x); }
for (let y = 1; y < height - 1; y++) { enqueue(y * width); enqueue(y * width + width - 1); }
while (head < tail) {
  const i = queue[head++], x = i % width, y = (i - x) / width;
  if (x) enqueue(i - 1);
  if (x + 1 < width) enqueue(i + 1);
  if (y) enqueue(i - width);
  if (y + 1 < height) enqueue(i + width);
}
const edgeBackgroundPixels = tail;
// Los huecos blancos grandes entre ramas y la ardilla también son fondo;
// los brillos blancos pequeños de ojos y pelaje se conservan.
const visited = new Uint8Array(pixels), largeGapThreshold = 1800;
let largeGapPixels = 0;
for (let start = 0; start < pixels; start++) {
  if (background[start] || visited[start] || !nearWhite(start)) continue;
  head = 0; tail = 0; visited[start] = 1; queue[tail++] = start;
  while (head < tail) {
    const i = queue[head++], x = i % width, y = (i - x) / width;
    const addGap = j => { if (!background[j] && !visited[j] && nearWhite(j)) { visited[j] = 1; queue[tail++] = j; } };
    if (x) addGap(i - 1);
    if (x + 1 < width) addGap(i + 1);
    if (y) addGap(i - width);
    if (y + 1 < height) addGap(i + width);
  }
  if (tail >= largeGapThreshold) {
    largeGapPixels += tail;
    for (let i = 0; i < tail; i++) background[queue[i]] = 1;
  }
}

// Conserva la ilustración completa como capa; el fondo blanco ya se ha quitado.

// Escribe un PNG RGBA sin dependencias externas.
const rows = Buffer.alloc((width * 4 + 1) * height);
for (let y = 0; y < height; y++) {
  const outputRow = y * (width * 4 + 1);
  rows[outputRow] = 0;
  for (let x = 0; x < width; x++) {
    const i = y * width + x, from = i * 3, to = outputRow + 1 + x * 4;
    rows[to] = rgb[from]; rows[to + 1] = rgb[from + 1]; rows[to + 2] = rgb[from + 2];
    rows[to + 3] = background[i] ? 0 : 255;
  }
}
const crcTable = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[i] = c >>> 0;
}
function chunk(name, data) {
  const type = Buffer.from(name), block = Buffer.alloc(12 + data.length);
  block.writeUInt32BE(data.length, 0); type.copy(block, 4); data.copy(block, 8);
  let crc = 0xffffffff;
  for (let i = 4; i < 8 + data.length; i++) crc = crcTable[(crc ^ block[i]) & 255] ^ (crc >>> 8);
  block.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 8 + data.length);
  return block;
}
const header = Buffer.alloc(13);
header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4); header[8] = 8; header[9] = 6;
const png = Buffer.concat([
  Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header),
  chunk('IDAT', zlib.deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
]);
fs.writeFileSync(outputPath, png);
console.log(`${width}×${height}; fondo eliminado: ${edgeBackgroundPixels + largeGapPixels} píxeles; ${png.length} bytes`);
