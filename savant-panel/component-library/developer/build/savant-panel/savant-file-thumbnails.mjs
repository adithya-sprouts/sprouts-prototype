/* Local, bounded content excerpts. Never changes or revokes an attachment's URL.
   Return a data URL on success; null keeps the existing type-icon fallback. */
const WIDTH = 320;
const TEXT_BYTES = 64 * 1024;
const VIDEO_BYTES = 80 * 1024 * 1024;
const VIDEO_TIMEOUT = 8000;

function surface() {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH; canvas.height = WIDTH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, WIDTH, WIDTH);
  ctx.textBaseline = 'top';
  return {canvas, ctx};
}
function result(view) { return view.canvas.toDataURL('image/jpeg', .84); }
function clipped(ctx, value, width) {
  const points = Array.from(String(value ?? '').slice(0, 256));
  if (ctx.measureText(points.join('')).width <= width) return points.join('');
  while (points.length && ctx.measureText(points.join('') + '…').width > width) points.pop();
  return points.join('') + '…';
}
function textThumbnail(text, {code = false} = {}) {
  if (!String(text || '').trim()) return null;
  const view = surface(); if (!view) return null;
  const {ctx} = view, padding = 22, lineHeight = 21, width = WIDTH - padding * 2;
  ctx.font = code ? '13px ui-monospace, monospace' : '15px system-ui, sans-serif';
  ctx.fillStyle = '#303743';
  let y = padding;
  // Literal text only: no HTML parsing, links, formulas, or scripts are executed.
  for (const paragraph of String(text).slice(0, TEXT_BYTES).replace(/\r\n?/g, '\n').split('\n')) {
    if (y + lineHeight > WIDTH - padding) break;
    if (!paragraph.trim()) { y += lineHeight / 2; continue; }
    let line = '';
    for (const point of Array.from(paragraph.replace(/\t/g, '    '))) {
      if (line && ctx.measureText(line + point).width > width) {
        ctx.fillText(line, padding, y); y += lineHeight; line = '';
        if (y + lineHeight > WIDTH - padding) return result(view);
      }
      line += point;
    }
    if (line) { ctx.fillText(line, padding, y); y += lineHeight; }
  }
  return result(view);
}
function sheetThumbnail(sheets) {
  const sheet = sheets.find(item => item.rows?.some(row => row.some(cell => String(cell ?? '').trim())));
  if (!sheet) return null;
  const first = sheet.rows.findIndex(row => row.some(cell => String(cell ?? '').trim()));
  const rows = sheet.rows.slice(first, first + 8);
  const columns = [...new Set(rows.flatMap(row => Object.keys(row).map(Number).filter(i => String(row[i] ?? '').trim())))].sort((a, b) => a - b).slice(0, 3);
  if (!columns.length) return null;
  const view = surface(); if (!view) return null;
  const {ctx} = view, left = 14, top = 40, width = 292, rowHeight = 31, colWidth = width / columns.length;
  ctx.font = '600 12px system-ui, sans-serif'; ctx.fillStyle = '#555c68';
  ctx.fillText(clipped(ctx, sheet.name || '', width), left, 16);
  ctx.font = '12px system-ui, sans-serif'; ctx.strokeStyle = '#e7eaf0'; ctx.lineWidth = 1;
  rows.forEach((row, r) => {
    const y = top + r * rowHeight;
    if (!r) { ctx.fillStyle = '#f1f3f6'; ctx.fillRect(left, y, width, rowHeight); }
    columns.forEach((col, c) => {
      const x = left + c * colWidth;
      ctx.strokeRect(x, y, colWidth, rowHeight); ctx.fillStyle = '#303743';
      ctx.fillText(clipped(ctx, String(row[col] ?? '').replace(/\s+/g, ' '), colWidth - 12), x + 6, y + 9);
    });
  });
  return result(view);
}
async function boundedVideoSource(file, helpers) {
  return new Promise(resolve => {
    let done = false, timer;
    const finish = value => { if (done) return; done = true; clearTimeout(timer); helpers.signal?.removeEventListener('abort', abort); resolve(value); };
    const abort = () => finish(null);
    timer = setTimeout(abort, VIDEO_TIMEOUT);
    helpers.signal?.addEventListener('abort', abort, {once: true});
    if (helpers.signal?.aborted) { finish(null); return; }
    Promise.resolve().then(() => helpers.bytes(file)).then(finish, () => finish(null));
  });
}
async function videoThumbnail(file, helpers) {
  const started = Date.now();
  const blob = await boundedVideoSource(file, helpers);
  if (!blob || blob.size > VIDEO_BYTES || helpers.signal?.aborted) return null;
  const video = document.createElement('video');
  video.preload = 'auto'; video.muted = true; video.playsInline = true;
  const url = URL.createObjectURL(blob);
  return new Promise(resolve => {
    let settled = false, timer, awaitingSeek = false, metadata = false;
    const listeners = [];
    const listen = (name, fn) => { video.addEventListener(name, fn); listeners.push([name, fn]); };
    const abort = () => finish(null);
    function finish(value) {
      if (settled) return; settled = true;
      clearTimeout(timer); listeners.forEach(([name, fn]) => video.removeEventListener(name, fn));
      helpers.signal?.removeEventListener('abort', abort);
      try { video.pause(); video.removeAttribute('src'); video.load(); } catch (_) {}
      URL.revokeObjectURL(url); resolve(value);
    }
    function paint() {
      if (settled || !metadata || awaitingSeek || video.readyState < 2) return;
      const w = video.videoWidth, h = video.videoHeight;
      if (!(w > 0 && h > 0) || w > 8192 || h > 8192 || w * h > 32000000) { finish(null); return; }
      try {
        const view = surface(); if (!view) { finish(null); return; }
        const scale = Math.min(WIDTH / w, WIDTH / h), dw = w * scale, dh = h * scale;
        view.ctx.drawImage(video, (WIDTH - dw) / 2, (WIDTH - dh) / 2, dw, dh);
        finish(result(view));
      } catch (_) { finish(null); }
    }
    listen('loadedmetadata', () => {
      metadata = true;
      const time = Number.isFinite(video.duration) && video.duration > 0 ? Math.min(1, video.duration / 10) : 0;
      if (time > .01) {
        awaitingSeek = true;
        try { video.currentTime = time; } catch (_) { finish(null); }
      } else paint();
    });
    listen('seeked', () => { awaitingSeek = false; paint(); });
    listen('loadeddata', paint); listen('canplay', paint); listen('error', () => finish(null));
    timer = setTimeout(() => finish(null), Math.max(1, VIDEO_TIMEOUT - (Date.now() - started)));
    helpers.signal?.addEventListener('abort', abort, {once: true});
    if (helpers.signal?.aborted) { finish(null); return; }
    try { video.src = url; video.load(); } catch (_) { finish(null); }
  });
}
async function documentText(file, helpers, ext) {
  const zip = await helpers.zip(file);
  if (helpers.signal?.aborted) return '';
  if (ext === 'docx') {
    const source = await zip.read('word/document.xml'); if (!source) return '';
    return helpers.nodes(helpers.xml(source), 'p').slice(0, 80).map(helpers.content).join('\n');
  }
  if (ext === 'pptx') {
    // ZIP helper exposes text, not binary bytes. Read the actual first slide,
    // respecting presentation order, rather than decoding embedded image data.
    let first;
    const presentation = await zip.read('ppt/presentation.xml');
    const relationships = await zip.read('ppt/_rels/presentation.xml.rels');
    if (presentation && relationships) {
      const slide = helpers.nodes(helpers.xml(presentation), 'sldId')[0];
      const id = slide?.getAttribute('r:id') || slide?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      const relation = helpers.nodes(helpers.xml(relationships), 'Relationship').find(node => node.getAttribute('Id') === id);
      const target = relation?.getAttribute('Target');
      if (target && relation.getAttribute('TargetMode') !== 'External') {
        const resolved = new URL(target, 'https://local/ppt/');
        if (resolved.origin === 'https://local') first = resolved.pathname.slice(1);
      }
    }
    if (!first) first = [...zip.entries.keys()].filter(name => /^ppt\/slides\/slide\d+\.xml$/.test(name)).sort((a, b) => Number(a.match(/(\d+)\.xml$/)[1]) - Number(b.match(/(\d+)\.xml$/)[1]))[0];
    if (!first) return '';
    const source = await zip.read(first); if (!source) return '';
    return helpers.nodes(helpers.xml(source), 'p').slice(0, 80).map(helpers.content).join('\n');
  }
  return '';
}

export async function renderThumbnail(file, helpers) {
  try {
    if (!file || helpers.signal?.aborted) return null;
    const kind = helpers.kind(file), ext = helpers.extension(file.name);
    if (kind === 'video') return await videoThumbnail(file, helpers);
    if (kind === 'sheet') {
      if (!['xlsx', 'xlsm', 'csv', 'tsv'].includes(ext)) return null;
      const sheets = await helpers.workbook(file);
      return helpers.signal?.aborted ? null : sheetThumbnail(sheets);
    }
    if (kind === 'text') {
      const blob = await helpers.bytes(file);
      if (!blob || helpers.signal?.aborted) return null;
      const text = await blob.slice(0, TEXT_BYTES).text();
      return helpers.signal?.aborted ? null : textThumbnail(text, {code: !['txt', 'md'].includes(ext)});
    }
    if ((kind === 'document' && ext === 'docx') || (kind === 'slides' && ext === 'pptx')) {
      const text = await documentText(file, helpers, ext);
      return helpers.signal?.aborted ? null : textThumbnail(text);
    }
    return null;
  } catch (_) { return null; }
}
