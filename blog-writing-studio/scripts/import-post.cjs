'use strict';
// Convert a local post.json and its sibling images/ into an offline studio draft.
const fs = require('node:fs');
const path = require('node:path');

function escape(value) {
  if (typeof value !== 'string') throw Error('문자열 항목이 필요합니다.');
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}
function rich(value) {
  return escape(value)
    .replace(/==(.+?)==/g, '<mark style="background-color:#FFF388;color:#111827;font-weight:700">$1</mark>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\r?\n/g, '<br>');
}
function photo(folder, block) {
  const local = block.localFile;
  if (typeof local !== 'string' || !/^(?:\.\/)?images\/[^/\\:]+\.(?:jpe?g|png|gif|webp)$/i.test(local))
    throw Error('images 폴더 바로 아래의 사진이 필요합니다.');
  const file = fs.realpathSync(path.join(folder, local));
  if (path.dirname(file) !== path.join(folder, 'images')) throw Error('사진 경로가 원고 폴더를 벗어납니다.');
  const mime = path.extname(file).slice(1).toLowerCase().replace(/^jpg$/, 'jpeg');
  const data = fs.readFileSync(file).toString('base64');
  const image = '<p style="text-align:center"><img referrerpolicy="no-referrer" alt="' +
    escape(block.alt ?? '') + '" src="data:image/' + mime + ';base64,' + data + '"></p>';
  return image + (block.caption ? '<p style="text-align:center;font-size:13px;color:#64748B">' +
    rich(block.caption) + '</p>' : '');
}
function box(title, content, color) {
  return '<table><tbody><tr><td style="background-color:' + color +
    ';vertical-align:top"><p><b style="color:#1E3A8A">' + rich(title) +
    '</b></p>' + content + '</td></tr></tbody></table>';
}
function convert(input) {
  const file = fs.realpathSync(input);
  const post = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  if (typeof post.title !== 'string' || !post.title.trim() || !Array.isArray(post.blocks) || !post.blocks.length)
    throw Error('제목과 blocks 배열이 있는 post.json이 필요합니다.');
  const accent = /^#[a-f\d]{6}$/i.test(post.accent) ? post.accent : '#4F46E5';
  function render(b) {
    switch (b.t) {
      case 'lead': return '<p style="font-size:17.5px;line-height:1.85;color:#0F172A;font-weight:500">' + rich(b.text) + '</p>';
      case 'p': return '<p style="font-size:16px;line-height:1.82;color:#1E293B">' + rich(b.text) + '</p>';
      case 'image': return photo(path.dirname(file), b);
      case 'divider': return '<hr>';
      case 'h2': return '<h2 style="font-size:21px;text-align:center;line-height:1.45;background-color:#F8FAFC;color:' +
        accent + '">' + (b.variant === 'quote' ? '“ ' + rich(b.text) + ' ”' : rich(b.text)) + '</h2>';
      case 'summary': return box('📌 ' + b.title, b.items.map(x => '<p>· ' + rich(x) + '</p>').join(''), '#F8FAFC');
      case 'list': return '<ul>' + b.items.map(x => '<li>' + rich(x) + '</li>').join('') + '</ul>';
      case 'tip': return box('💡 TIP · ' + b.title, '<p>' + rich(b.text) + '</p>', '#EFF6FF');
      case 'sticker': return '<p style="text-align:center"><b>' + rich(b.emoji) + ' ' + rich(b.title) +
        '</b><br>' + rich(b.desc) + '</p>';
      case 'faq': return '<blockquote><p><b style="color:' + accent + '">Q. ' + rich(b.q) +
        '</b></p><p><b>A.</b> ' + rich(b.a) + '</p></blockquote>';
      default: throw Error('지원하지 않는 블록입니다. ' + b.t);
    }
  }
  const blocks = post.blocks.map((block, index) => {
    try { return render(block); }
    catch (e) { throw Error((index + 1) + '번째 블록 · ' + e.message); }
  });
  if (post.tags?.length) blocks.push('<p style="color:#2563EB;font-size:15px">' +
    post.tags.map(tag => '#' + escape(tag).replace(/^#/, '')).join(' ') + '</p>');
  return {format:'writing-studio/1', title:post.title, html:blocks.join('')};
}

if (require.main === module) {
  const [input, output] = process.argv.slice(2);
  if (!input || !output?.endsWith('.writing.json')) throw Error('node import-post.cjs post.json 원고.writing.json');
  const draft = convert(input);
  fs.mkdirSync(path.dirname(output), {recursive:true});
  fs.writeFileSync(output, JSON.stringify(draft), {flag:'wx'});
  console.log(path.resolve(output));
}
module.exports = convert;
