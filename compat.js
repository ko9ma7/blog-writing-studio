'use strict';
// Keep the original clipboard fragment inert. Only text fields enter the live page.
let working=null;
function parseSource(html){
 const tpl=el('template');tpl.innerHTML=html;
 const root=tpl.content;
 if(!root.querySelector('[data-input-buffer^="INPUT_BUFFER_DATA;"]')||!root.querySelector('.se-component'))throw Error('네이버 글쓰기 본문에서 전체 선택 후 복사하세요.');
 for(const n of root.querySelectorAll('*')){
  // SmartEditor sometimes copies a placeholder instead of the visible photo.
  if(n.matches('img.se-image-resource,img.se-inline-image-resource,img.se-oglink-thumbnail-resource')&&/^data:image\/svg\+xml;base64,/i.test(n.getAttribute('src')))n.removeAttribute('src');
  if(!/^(DIV|P|SPAN|B|STRONG|I|U|S|EM|DEL|STRIKE|SUB|SUP|BR|HR|A|UL|OL|LI|TABLE|THEAD|TBODY|TFOOT|TR|TH|TD|COLGROUP|COL|BUTTON|BLOCKQUOTE|CITE|IMG|FIGURE|FIGCAPTION|PRE|CODE|LABEL|SECTION|ARTICLE|H[1-6]|MARK|SMALL|FONT)$/.test(n.tagName))throw Error('지원되지 않는 요소가 있습니다 · '+n.tagName);
  for(const a of n.attributes){
   if(/^on|^srcdoc$|^formaction$|^srcset$|^action$|^xlink/i.test(a.name)||(/^(href|src|data-href)$/i.test(a.name)&&a.value&&!/^(https?:\/\/|\/\/|#)/i.test(a.value))||(/style/i.test(a.name)&&/url\s*\(|expression\s*\(/i.test(a.value)))throw Error('허용할 수 없는 속성이 있어 가져오지 않았습니다.')
  }
 }
 return tpl
}
function textRuns(root){
 const list=[],walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const n=walker.currentNode,p=n.parentElement;
  if(!p?.closest('.__se-node')||p.closest('button,.se-blind,.se-placeholder,.__se_placeholder')||!n.data.replace(/[\u200b\ufeff]/g,'').trim())continue;
  list.push(n)
 }
 return list
}
// The input-buffer marker tells SmartEditor to reuse its own previous copy.
// Export only the document content, never the marker or toolbar controls.
function portable(tpl,editing=false){
 const out=el('div');
 let photoNumber=0;
 function photoNode(source,slot){
  const url=source.getAttribute('src'),name=source.alt||'사진 '+(++photoNumber);
  const wrapper=el('div');
  if(!photoAddress(url)){
   if(!editing)throw Error('원본 사진에 웹 주소가 없습니다. 네이버 글 끝까지 내려 사진을 불러온 뒤 다시 복사하세요.');
   wrapper.dataset.slot=name;return wrapper
  }
  const img=el('img');img.referrerPolicy='no-referrer';img.src=url;img.alt=name;
  if(!slot)return img;
  wrapper.dataset.slot=name;wrapper.append(img);return wrapper
 }
 for(const block of tpl.content.querySelectorAll('.se-component')){
  if(block.parentElement?.closest('.se-component'))continue;
  if(block.matches('.se-documentTitle'))continue;
  if(block.matches('.se-oglink')){
   const card=el('div'),thumb=block.querySelector('img.se-oglink-thumbnail-resource');
   card.style.cssText='width:100%;margin:20px auto;border:1px solid #ddd;padding:14px';
   if(thumb)card.append(photoNode(thumb,false));
   const heading=block.querySelector('.se-oglink-title')?.textContent||'링크';
   const url=block.querySelector('a[href]')?.getAttribute('href')||block.querySelector('.se-oglink-url')?.textContent.trim();
   const name=el(web(url)?'a':'b',heading);
   if(web(url))name.href=url;
   card.append(el('br'),name,el('p',block.querySelector('.se-oglink-summary')?.textContent||''),el('p',url||''));
   out.append(card);continue
  }
  if(block.matches('.se-horizontalLine')){out.append(el('hr'));continue}
  if(block.matches('.se-image,.se-imageStrip')){
   const photos=[...block.querySelectorAll('img.se-image-resource')];
   if(!photos.length)throw Error('원본 사진에 웹 주소가 없습니다. 네이버에서 따로 첨부하세요.');
   if(photos.length===1)out.append(photoNode(photos[0],false));
   else for(let i=0;i<photos.length;i+=3){
    const row=el('div'),group=photos.slice(i,i+3);row.dataset.photos=group.length;
    for(const photo of group)row.append(photoNode(photo,true));
    out.append(row)
   }
   for(const caption of block.querySelectorAll('.se-caption:not(.se-is-empty)'))out.insertAdjacentHTML('beforeend',clean(caption.innerHTML));
   continue
  }
  const part=block.cloneNode(true);
  part.querySelectorAll('button,.se-cell-controlbar,.se-placeholder,.se-blind,.se-is-empty.se-cite').forEach(n=>n.remove());
  for(const img of part.querySelectorAll('img.se-inline-image-resource'))img.replaceWith(photoNode(img,false));
  for(const n of part.querySelectorAll('.__se-node')){
   const font=n.className.match(/se-ff-([a-z]+)/)?.[1];
   const family={nanumgothic:'나눔고딕',nanummyeongjo:'나눔명조',malgungothic:'맑은 고딕'}[font];
   if(family)n.style.fontFamily=family
  }
  const chunks=part.matches('.se-table')?part.querySelectorAll('table'):
   part.matches('.se-quotation')?part.querySelectorAll('.se-quote,.se-cite'):
   part.querySelectorAll('.se-module-text');
  if(!chunks.length)throw Error('이 양식에 네이버 전용 요소가 있습니다. 네이버에서 해당 요소를 따로 추가하세요.');
  for(const chunk of chunks){
   let html=clean(chunk.tagName==='TABLE'?chunk.outerHTML:chunk.innerHTML);
   if(chunk.matches('.se-quote'))html='<blockquote>'+html+'</blockquote>';
   if(chunk.matches('.se-cite'))html='<p>'+esc(chunk.textContent)+'</p>';
   out.insertAdjacentHTML('beforeend',html)
  }
 }
 out.innerHTML=clean(out.innerHTML);
 if(!editing){transferFormatting(out);layoutExport(out)}
 return out.innerHTML
}
function pasteBox(label,accept){
 const input=el('textarea');input.placeholder=label;input.setAttribute('aria-label',label);input.className='pastebox';
 input.onpaste=e=>{
  e.preventDefault();
  try{accept(e.clipboardData.getData('text/html'),e.clipboardData.getData('text/plain'))}
  catch(err){notify(err.message)}
 };
 panel.append(input);input.focus();return input
}
function nativeEditor(){
 modal('네이버 원본 양식');
 panel.append(el('p','네이버 본문을 끝까지 스크롤해 모든 사진을 먼저 불러오세요. 본문에서 Ctrl+A, Ctrl+C 후 아래에 붙여넣으세요. 제목은 별도로 입력합니다.'));
 pasteBox('네이버에서 복사한 양식을 여기에 붙여넣기',(html,plain)=>{
  const tpl=parseSource(html);
  working={html,plain,tpl,values:textRuns(tpl.content).map(n=>n.data)};nativeEditor()
 });
 const shelf=state.originals||[];
 btn(panel,'저장한 원본 '+shelf.length+'개',()=>{
  modal('저장한 원본 양식');
  for(const item of shelf){
   const row=el('div');panel.append(row);
   btn(row,item.name,()=>{
    try{const tpl=parseSource(item.html);working={...item,tpl};nativeEditor()}catch(e){notify(e.message)}
   });
   btn(row,'삭제',()=>{if(confirm('저장한 양식을 삭제할까요?')){shelf.splice(shelf.indexOf(item),1);save();nativeEditor()}})
  }
  btn(panel,'돌아가기',nativeEditor)
 });
 if(!working)return;
 const {tpl}=working,root=tpl.content,runs=textRuns(root);
 const names={text:'본문',table:'표',quotation:'인용',horizontalLine:'구분선',image:'사진',imageStrip:'사진 묶음',oglink:'링크 카드',code:'코드'};
 const blocks=[...root.querySelectorAll('.se-component')];
 panel.append(el('p',blocks.map(n=>names[Object.keys(names).find(k=>n.classList.contains('se-'+k))]||'전용 요소').join(' → ')));
 panel.append(el('p','같은 브라우저의 네이버 편집기에 붙여넣으세요. 사진과 외부 서비스 요소의 유효성은 네이버에서 확인하세요. 변경 후에는 양식을 다시 저장하세요.'));
 const images=[...root.querySelectorAll('img.se-image-resource,img.se-inline-image-resource,img.se-oglink-thumbnail-resource')];
 const missing=images.filter(img=>!photoAddress(img.getAttribute('src')));
 function output(){
  const changed=missing.length>0||runs.some((n,i)=>n.data!==working.values?.[i]);
  return {html:changed?tpl.innerHTML:working.html,plain:changed?runs.map(n=>n.data).join('\n'):working.plain}
 }
 const actions=el('div');actions.className='native-actions';panel.append(actions);
 panel.append(el('p','사진 '+images.length+'장 · 주소 누락 '+missing.length+'장 · 사진 묶음 '+root.querySelectorAll('.se-imageStrip').length+'개'));
 btn(actions,'편집기로 열기',()=>{
  try{
   const html=portable(tpl,true);
   if(!html||!archive())return;
   load({title:root.querySelector('.se-documentTitle')?.textContent.trim()||'',html});
   side.hidden=true;dialog.close();
   if(root.querySelector('.se-oglink'))notify('링크 카드는 표시용으로 변환했습니다. 연결 주소를 확인하세요.')
  }catch(err){notify(err.message)}
 });
 for(const img of missing){
  const label=el('label','사진 '+(images.indexOf(img)+1)+' · 네이버가 원본 주소를 보내지 않았습니다. 같은 사진의 공개 HTTPS 주소를 넣으세요.');
  const input=el('input');input.type='url';input.placeholder='https://…';input.style.width='100%';
  input.oninput=()=>{
   if(photoAddress(input.value))img.setAttribute('src',input.value);
   else img.removeAttribute('src')
  };
  label.append(input);panel.append(label)
 }
 const hasGroups=root.querySelector('.se-imageStrip');
 if(hasGroups)panel.append(el('p','복사할 때 사진 묶음은 나란히 배치한 표로 변환됩니다. 네이버 사진 묶음 편집은 지원되지 않습니다.'));
 btn(actions,'호환 복사',()=>{
  try{writeClipboard(portable(tpl),runs.map(n=>n.data).join('\n'),hasGroups?'호환 복사 완료 · 사진 묶음은 표로 변환됩니다':'호환 복사 완료 · 네이버에 붙여넣으세요')}
  catch(e){notify(e.message)}
 }).className='green';
 const nameBox=el('input');nameBox.placeholder='원본 양식 이름';nameBox.setAttribute('aria-label',nameBox.placeholder);
 nameBox.value=working.name||title.value;nameBox.maxLength=120;actions.append(nameBox);
 btn(actions,'양식 저장',()=>{
  const name=nameBox.value.trim();if(!name){nameBox.focus();return notify('원본 양식 이름을 입력하세요')}
  state.originals=[{name,...output()},...shelf];save();
  if(failed){state.originals=shelf;notify('저장 공간을 확인하세요');return}
  nativeEditor()
 });
 btn(actions,'결과 비교',()=>comparePaste(output().html));
 const fields=el('div');fields.className='fields';panel.append(fields);
 runs.forEach((n,i)=>{
  const label=el('label',(i+1)+' · '+(n.parentElement.closest('td,th')?'표':n.parentElement.closest('.se-quotation')?'인용':'문구'));
  const input=el('input');input.value=n.data;input.oninput=()=>n.data=input.value;
  label.append(input);fields.append(label)
 });
 const keyboard=el('textarea');keyboard.className='pastebox';keyboard.readOnly=true;
 keyboard.value='키보드 복사 · 여기를 클릭한 뒤 Ctrl+A, Ctrl+C';keyboard.onclick=()=>keyboard.select();
 keyboard.oncopy=e=>{
  e.preventDefault();
  try{e.clipboardData.setData('text/html',portable(tpl));e.clipboardData.setData('text/plain',runs.map(n=>n.data).join('\n'))}
  catch(err){notify(err.message)}
 };
 panel.append(keyboard)
}
function describe(html){
 const tpl=el('template');tpl.innerHTML=html;const r=tpl.content;
 const native=!!r.querySelector('.se-component');
 const all=s=>[...r.querySelectorAll(s)];
 const text=n=>n.textContent.replace(/[\u200b\ufeff]/g,'');
 const compact=v=>v.replace(/\s+/g,' ').trim();
 const list=(a,b)=>all(native?a:b);
 const summary={
  '글자 순서':(native?textRuns(r).map(n=>n.data).join(''):text(r)).replace(/\s/g,''),
  '인용구':list('.se-quotation','blockquote').length,
  '구분선':list('.se-horizontalLine','hr').length,
  '표 구조':list('.se-table table','table').map(t=>[...t.rows].map(row=>row.cells.length).join('/')).join(', '),
  '목록 항목':list('.se-text-list-item','li').length,
  '링크':list('.se-link[data-href]','a[href]').map(n=>n.dataset.href||n.getAttribute('href')).join(' '),
  '사진':list('img.se-image-resource,img.se-inline-image-resource,img.se-oglink-thumbnail-resource','img').length,
  '코드 블록':list('.se-code','pre').length
 };
 const stream=[],walk=document.createTreeWalker(r,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
 let position=0;
 while(walk.nextNode()){
  const n=walk.currentNode;
  if(n.nodeType===3){
   if(native&&(!n.parentElement?.closest('.__se-node')||n.parentElement.closest('.se-placeholder,button,.se-blind')))continue;
   position+=text(n).replace(/\s/g,'').length
  }else if(n.matches(native?'img.se-image-resource,img.se-inline-image-resource,img.se-oglink-thumbnail-resource':'img')){
   const src=n.getAttribute('src');
   stream.push(position+'자 뒤 · '+(photoAddress(src)?new URL(src).pathname:'로컬 사진'))
  }
 }
 if(stream.length)summary['사진 위치와 경로']=stream.join('\n');
 if(native){
  summary['요소 순서']=all('.se-component').map(n=>[...n.classList].filter(c=>c!=='se-component'&&c.startsWith('se-')).join('.')).join(' → ');
  summary['문단과 서식']=all('.se-text-paragraph').map(n=>[...n.classList].filter(c=>c.includes('align-')).join()+n.style.lineHeight+':'+textRuns(n).map(t=>{
   const span=t.parentElement.closest('.__se-node');
   return [compact(t.data),span.className,span.style.cssText,t.parentElement.tagName].join('/')
  }).join('|')).join('\n')
 }
 return summary
}
function comparePaste(expected=exportHtml()){
 modal('네이버 붙여넣기 결과 비교');
 panel.append(el('p','붙여넣은 네이버 본문을 Ctrl+A, Ctrl+C로 다시 복사한 뒤 아래에 붙여넣으세요. 현재 원고는 바뀌지 않습니다.'));
 const original=describe(expected);
 if(!original['요소 순서'])original['사진']=body.querySelectorAll('img').length;
 const results=el('section');
 pasteBox('네이버에서 다시 복사한 결과 붙여넣기',html=>{
  parseSource(html);const actual=describe(html);results.replaceChildren();
  let differences=0;
  for(const [key,value] of Object.entries(original)){
   const same=value===actual[key];if(!same)differences++;
   const line=el('details'),heading=el('summary',(same?'일치 · ':'차이 · ')+key);
   line.append(heading,el('pre','원고\n'+(value||'없음')+'\n\n네이버\n'+(actual[key]||'없음')));
   results.append(line)
  }
  results.prepend(el('h3',differences?differences+'개 항목에 차이가 있습니다':'검사한 항목에서 차이를 찾지 못했습니다'));
  results.append(el('p','글자 순서는 공백을 제외합니다. 화면 간격, 실제 파일, 링크 접근 권한은 별도로 확인하세요.'))
 });
 panel.append(results)
}
