'use strict';
const $=s=>document.querySelector(s), body=$('#body'), title=$('#title'), side=$('aside'), dialog=$('dialog'), panel=$('#panel');
const el=(tag,text)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;return n};
const btn=(parent,text,fn,hint=text)=>{const b=el('button',text);b.title=hint;b.setAttribute('aria-label',hint);b.onclick=fn;parent.append(b);return b};
const esc=text=>el('span',text).innerHTML;
const web=url=>/^https?:\/\/[^\s]+$/i.test(url||'');
let timer,range,tab='전체',state={drafts:[],mine:[]},saved='',failed=false;
function notify(msg){
 const n=dialog.open?$('#heading'):$('#toast'); n.textContent=msg;n.hidden=false;
 clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,3600)
}
function modal(label){
 panel.replaceChildren();$('#heading').textContent=label;
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
$('#close').onclick=()=>dialog.close();
function clean(html){
 const tmp=el('template');tmp.innerHTML=html;
 const out=el('div');
 function add(parent,node){
  if(node.nodeType===3){
   if(/^\s*\n\s*$/.test(node.data)&&node.parentNode===tmp.content&&node.previousSibling?.matches?.('p,h2,h3,blockquote,table,ul,ol,hr,div,pre'))return;
   parent.append(node.data);return
  }
  if(node.nodeType!==1||node.namespaceURI!=='http://www.w3.org/1999/xhtml')return;
  let tag=node.localName;
  if(/^(script|style|button|object|iframe|noscript|template)$/.test(tag)||node.matches('.se-blind,.se-placeholder'))return;
  if(node.matches('.se-quotation'))tag='blockquote';
  if(node.matches('.se-horizontalLine'))tag='hr';
  if(node.matches('.se-link'))tag='a';
  if(tag==='div'&&node.className)tag='section';
  if(!/^(p|div|h[1-6]|br|hr|b|strong|i|em|u|s|strike|sub|sup|span|font|blockquote|ul|ol|li|table|tbody|thead|tr|th|td|a|img|pre|code|mark)$/.test(tag)){
   node.childNodes.forEach(c=>add(parent,c));return
  }
  const n=el(tag==='font'?'span':tag);
  if(tag==='a'){
   const url=node.getAttribute('href')||node.dataset.href;
   if(web(url))n.href=url;
  }
  if(tag==='img'){
   const src=node.getAttribute('src')||'';
   if(!photoAddress(src)&&!/^data:image\/(png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(src)){parent.append('[사진 다시 첨부]');return}
   n.referrerPolicy='no-referrer';n.src=src;n.alt=node.alt;if(node.hasAttribute('width')&&node.width>0&&node.width<=886)n.width=node.width
  }
  if(tag==='font'){n.style.color=node.color;n.style.fontFamily=node.face}
  for(const k of ['color','backgroundColor','fontWeight','fontStyle','fontSize','fontFamily','textDecorationLine','textAlign','lineHeight','verticalAlign']){
   const v=node.style[k];if(v&&!/url|var\(|expression/i.test(v))n.style[k]=v
  }
  const fs=node.className.match(/\bse-fs(\d+)\b/),align=node.className.match(/paragraph-align-(center|right|left)/);
  if(fs)n.style.fontSize=fs[1]+'px';
  if(align)n.style.textAlign=align[1];
  parent.append(n);node.childNodes.forEach(c=>add(n,c))
 }
 tmp.content.childNodes.forEach(n=>add(out,n));return out.innerHTML
}
function current(){return {title:title.value,html:body.innerHTML}}
function save(){
 const text=body.innerText;
 $('#count').textContent=Array.from(text.trim()).length+'자 · 공백 제외 '+Array.from(text.replace(/\s/g,'')).length+'자';
 $('#warn').textContent=[text.match(/\[[^\]\n]+\]/g)?.length+'칸 남음',body.querySelector('img[src^=data]')?'PC 사진 별도 복사':'',body.querySelector('pre')?'코드 서식 확인':''].filter(s=>s&&!s.startsWith('undefined')).join(' · ');
 try{
  const next=JSON.stringify({...state,active:current()});
  if(next!==saved){
   if(localStorage.getItem('writing-v1')!==(saved||null))throw Error('conflict');
   localStorage.setItem('writing-v1',next);saved=next
  }
  failed=false;$('#status').textContent='이 기기에 저장됨'
 }catch(e){failed=true;$('#status').textContent='저장 실패';$('#warn').textContent=e.message==='conflict'?'다른 탭 변경 · 백업 필요':'저장 실패 · 내 글에서 백업'}
}
function load(doc){
 range=null;title.value=doc?.title||'';body.innerHTML=clean(doc?.html||'');$('main').scrollTop=0;save()
}
try{
 const raw=localStorage.getItem('writing-v1');
 if(raw){const data=JSON.parse(raw);state={drafts:data.drafts,mine:data.mine,originals:data.originals||[]};saved=raw;load(data.active)}
}catch{failed=true;notify('저장된 글을 읽지 못했습니다')}
window.onbeforeunload=e=>{if(failed){e.preventDefault();e.returnValue=true}};
body.oninput=title.oninput=save;
document.addEventListener('selectionchange',()=>{
 const s=getSelection();if(!s.rangeCount||!body.contains(s.anchorNode)||!body.contains(s.focusNode))return;
 range=s.getRangeAt(0).cloneRange();
 for(const b of document.querySelectorAll('[data-command]'))b.classList.toggle('on',document.queryCommandState(b.dataset.command))
});
function focusBody(){
 const old=range;body.focus();const s=getSelection();s.removeAllRanges();
 if(old&&body.contains(old.commonAncestorContainer))s.addRange(old);
 else{s.selectAllChildren(body);s.collapseToEnd()}
}
function command(name,value=null){
 focusBody();document.execCommand(name,false,value);save()
}
function insert(html){
 if(dialog.open)dialog.close();
 side.hidden=true;
 if(!body.textContent.trim()&&!body.querySelector('img,table,hr')&&/<(p|h2|h3|blockquote|table|ul|ol|pre|hr)\b/i.test(html)){body.replaceChildren();range=null}
 command('insertHTML',html)
}
body.ondragover=e=>e.preventDefault();
body.ondrop=e=>{
 e.preventDefault();
 if(!e.dataTransfer.files.length)return;
 const target=document.caretRangeFromPoint?.(e.clientX,e.clientY);
 if(target&&body.contains(target.startContainer))range=target;
 images(e.dataTransfer.files)
};
body.onpaste=e=>{
 e.preventDefault();const data=e.clipboardData;
 const html=data.getData('text/html');
 if(data.files.length&&!html?.includes('https://'))return images(data.files);
 if(html?.includes('data-input-buffer')&&html.includes('se-component')){
  try{return insert(portable(parseSource(html)))}catch(err){notify(err.message);return}
 }
 if(html)insert(clean(html));else command('insertText',data.getData('text/plain'))
};
function backup(){
 const a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...state,active:current()})],{type:'application/json'}));
 a.download='writing-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function archive(){
 if(!title.value&&!body.textContent&&!body.querySelector('img,table,hr'))return true;
 state.drafts.unshift(current());save();
 if(failed){state.drafts.shift();notify('백업 파일을 내려받고 저장 공간을 확인하세요');return false}
 return true
}
function files(){
 modal('내 글 · 이 브라우저에만 저장됩니다');
 btn(panel,'새 글',()=>{if(archive()){load();dialog.close();title.focus()}});
 btn(panel,'현재 글 보관',()=>{if(archive())files()});
 btn(panel,'전체 백업',backup);
 btn(panel,'백업 가져오기',()=>$('#restore').click());
 panel.append(el('h3','보관한 글 '+state.drafts.length+'개'));
 state.drafts.forEach((doc,i)=>{
  const row=el('div');panel.append(row);
  btn(row,doc.title||'제목 없음 '+(state.drafts.length-i),()=>{if(archive()){load(doc);dialog.close()}});
  btn(row,'삭제',()=>{if(confirm('보관본을 삭제할까요?')){state.drafts.splice(i,1);save();files()}})
 })
}
$('#files').onclick=files;
$('#restore').onchange=async e=>{
 try{
  const data=JSON.parse(await e.target.files[0].text());
  const safe=d=>{if(typeof d.html!=='string')throw Error();return {title:String(d.title||''),name:String(d.name||'저장한 양식'),html:clean(d.html)}};
  const active=safe(data.active),docs=data.drafts.map(safe),mine=data.mine.map(safe);
  const originals=(data.originals||[]).map(t=>{parseSource(t.html);return {name:String(t.name),html:String(t.html),plain:String(t.plain)}});if(!archive())return;state.originals=[...originals,...(state.originals||[])];
  state.drafts.unshift(...docs);state.mine.unshift(...mine);load(active);render();dialog.close()
 }catch{notify('글 작업실 백업 파일을 확인해 주세요')}finally{e.target.value=''}
};
function paper(html){
 const n=el('div');n.className='paper';n.innerHTML=clean(html);panel.append(n);return n
}
$('#preview').onclick=()=>{
 modal(title.value||'미리보기');const b=btn(panel,'모바일 폭 전환',()=>n.classList.toggle('mobile'));const n=paper(body.innerHTML);b.focus()
};
function render(){
 const list=$('#list');list.replaceChildren();
 const mine=tab==='내 템플릿';
 const items=(mine?state.mine:templates.filter(t=>tab==='전체'?['추천','전체'].includes(t.kind):['부분','기본 부분'].includes(t.kind))).filter(t=>t.name.includes($('#search').value.trim()));
 list.append(el('small','총 '+items.length+'개'));
 for(const b of $('#tabs').children)b.classList.toggle('on',b.textContent===tab);
 items.forEach((t,i)=>{
  const b=btn(list,t.name,()=>{
   modal(t.name);
   btn(panel,'커서에 삽입',()=>insert(clean(t.html))).className='green';
   btn(panel,'새 글로 열기',()=>{if(archive()){load(t);dialog.close();if(innerWidth<=900)side.hidden=true}});
   if(mine)btn(panel,'삭제',()=>{if(confirm('이 템플릿을 삭제할까요?')){state.mine.splice(state.mine.indexOf(t),1);save();render();dialog.close()}});
   const preview=paper(t.html);
   if(!preview.querySelector('img[src^="data:"]')){
    const actions=el('div');panel.insertBefore(actions,preview);
    btn(actions,'양식 복사',()=>writeClipboard(exportHtml(preview),preview.innerText,'양식을 복사했습니다'));
    if(!mine&&location.protocol==='https:')btn(actions,'사진 포함 예시',()=>{
     if(preview.querySelector('img'))return;
     const first=preview.querySelector('blockquote,h2,p');
     (first||preview).insertAdjacentHTML(first?'afterend':'beforeend',photoTag(new URL('transfer-test.png',location.href).href,'사진 전송 테스트'));
     notify('미리보기에만 예시 사진을 추가했습니다. 양식 복사로 확인하세요.')
    })
   }
  });
  b.prepend(templateThumb(t.html))
 })
}
for(const b of $('#tabs').children)b.onclick=()=>{tab=b.textContent;$('#search').value='';render()};
$('#search').oninput=render;
$('#closeSide').onclick=()=>side.hidden=true;
$('#saveTemplate').onclick=()=>{
 const selected=range&&!range.collapsed&&body.contains(range.commonAncestorContainer);
 const box=el('div');if(selected)box.append(range.cloneContents());
 const html=selected?box.innerHTML:body.innerHTML;if(!html)return notify('저장할 내용을 작성하세요');
 const name=prompt(selected?'선택 영역 이름':'글 템플릿 이름',title.value);if(!name?.trim())return;
 state.mine.unshift({name,html:clean(html),title:selected?'':title.value});save();$('#tabs').lastElementChild.click()
};
side.hidden=true;render();

function exportHtml(editor=body){
 const out=el('div');out.innerHTML=clean(editor.innerHTML);
 out.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h=>{
  const p=el('p'),span=el('span'),bold=el('b');
  p.style.textAlign=h.style.textAlign;span.style.fontSize=h.tagName==='H2'?'24px':'19px';
  bold.append(...h.childNodes);span.append(bold);p.append(span);h.replaceWith(p)
 });
 out.querySelectorAll('td,th').forEach(c=>{c.style.border='1px solid #cccccc';c.style.padding='8px'});
 out.querySelectorAll('table').forEach(t=>{t.style.borderCollapse='collapse';t.style.width='100%'});
 for(const img of out.querySelectorAll('img')){
  if(img.parentElement.matches('p,div')&&img.parentElement!==out&&img.parentElement.childNodes.length===1)img.parentElement.replaceWith(img)
 }
 return out.innerHTML
}
async function copyContent(heading=false){
 const html=heading?null:exportHtml(),plain=heading?title.value:body.innerText;
 if(!plain.trim()&&!html)return notify('복사할 내용이 없습니다');
 if(!heading&&body.querySelector('img[src^="data:"]'))return privatePhotos(html);
 await writeClipboard(html,plain,heading?'제목을 복사했습니다':body.querySelector('img')?'본문과 웹 사진을 복사했습니다. 네이버에서 로딩을 확인하세요.':'본문을 복사했습니다. 네이버 본문에 Ctrl+V로 붙여넣으세요.')
}
async function writeClipboard(html,plain,message){
 let ok=false;
 try{
  if(!html)await navigator.clipboard.writeText(plain);
  else await navigator.clipboard.write([new ClipboardItem({
   'text/html':new Blob([html],{type:'text/html'}),
   'text/plain':new Blob([plain],{type:'text/plain'})
  })]);
  ok=true
 }catch{
  const copy=e=>{
   e.preventDefault();e.clipboardData.setData('text/plain',plain);
   if(html)e.clipboardData.setData('text/html',html);
   ok=true
  };
  document.addEventListener('copy',copy,{once:true});
  try{ok=document.execCommand('copy')&&ok}finally{document.removeEventListener('copy',copy)}
 }
 if(ok)notify(message);
 else notify('복사 실패 · 브라우저의 클립보드 권한을 확인하세요')
 return ok
}
body.addEventListener('copy',e=>{
 const s=getSelection();
 if(!s.rangeCount||s.isCollapsed||!body.contains(s.anchorNode)||s.getRangeAt(0).cloneContents().textContent!==body.textContent)return;
 e.preventDefault();
 if(body.querySelector('img[src^="data:"]')){setTimeout(()=>privatePhotos(exportHtml()),0);return}
 e.clipboardData.setData('text/html',exportHtml());e.clipboardData.setData('text/plain',body.innerText)
});
$('#copy').onclick=()=>copyContent();$('#copyTitle').onclick=()=>copyContent(true);
function markdown(){
 modal('AI 원고 가져오기');
 panel.append(el('p','첫 줄의 # 제목과 본문을 붙여넣으세요. ## 소제목, **강조**, > 인용, 목록, 링크, 표를 지원합니다.'));
 const input=el('textarea');input.placeholder='# 글 제목\n## 소제목\n첫 문단';panel.append(input);input.focus();
 btn(panel,'원고 넣기',()=>{
  const lines=input.value.trim().replace(/\r/g,'').split('\n');if(!lines[0])return;
  const head=lines[0].startsWith('# ')?lines.shift().slice(2):'';
  const inline=s=>{
   const photo=s.match(/^!\[([^\]]*)\]\((https:\/\/\S+)\)$/);
   if(photo&&photoAddress(photo[2]))return photoTag(photo[2],photo[1]);
   return esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)"]+)\)/g,'<a href="$2">$1</a>')
  };
  let html='',group='',code=false;
  for(const line of lines){
   const type=/^[-*] /.test(line)?'ul':/^\d+\. /.test(line)?'ol':/^\|.*\|$/.test(line)?'table':'';
   if(!code&&group!==type){if(group)html+='</'+group+'>';if(type)html+='<'+type+'>';group=type}
   if(line.startsWith('```')){html+=code?'</pre>':'<pre>';code=!code;continue}
   if(code){html+=esc(line)+'\n';continue}
   if(!line.trim())continue;
   if(type==='table'){
    if(!/^\|[\s|:-]+\|$/.test(line))html+='<tr>'+line.slice(1,-1).split('|').map(v=>'<td>'+inline(v.trim())+'</td>').join('')+'</tr>';continue
   }
   if(line==='---'){html+='<hr>';continue}
   const tag=type?'li':line.startsWith('## ')?'h2':line.startsWith('### ')?'h3':line.startsWith('> ')?'blockquote':'p';
   html+='<'+tag+'>'+inline(line.replace(/^(#{2,3}|>|[-*]|\d+\.) /,''))+'</'+tag+'>'
  }
  if(group)html+='</'+group+'>';
  if(head&&!title.value)title.value=head;
  insert(clean(html));save()
 }).className='green'
}
async function images(files){
 let html='';
 for(const f of files){
  if(!/^image\/(jpeg|png|gif|webp)$/.test(f.type))continue;
  const reader=new FileReader();
  try{
   const src=await new Promise((resolve,reject)=>{reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(f)});
   const img=el('img');img.alt=f.name;img.src=src;html+='<p>'+img.outerHTML+'</p>'
  }catch{notify('사진을 읽지 못했습니다')}
 }
 if(html)insert(html+'<p><br></p>');$('#photo').value=''
}
$('#photo').onchange=e=>images(e.target.files);
function link(){
 const url=prompt('연결할 주소 (https://)');if(!url)return;
 if(!web(url))return notify('http 또는 https 주소를 입력하세요');
 if(range&&!range.collapsed)command('createLink',url);
 else{const a=el('a',prompt('링크 문구',url)||url);a.href=url;insert(a.outerHTML)}
}
function table(){
 const rows=Number(prompt('행 수 (1~30)','3'));if(!rows)return;
 const cols=Number(prompt('열 수 (1~10)','2'));
 if(!Number.isInteger(rows)||!Number.isInteger(cols)||rows<1||rows>30||cols<1||cols>10)return notify('행과 열의 범위를 확인하세요');
 insert('<table>'+('<tr>'+'<td><br></td>'.repeat(cols)+'</tr>').repeat(rows)+'</table><p><br></p>')
}
function check(){
 modal('붙여넣기 점검');
 panel.append(el('p','제목과 본문을 각각 복사하세요. 일반 붙여넣기(Ctrl+V)를 사용해야 서식이 전달됩니다.'));
 const blanks=[...new Set(body.innerText.match(/\[[^\]\n]+\]/g)||[])];
 panel.append(el('h3','남은 입력 칸 '+blanks.length+'종'));
 for(const token of blanks){
  btn(panel,token,()=>{
   const value=prompt(token);if(!value)return;
   const walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);
   while(walker.nextNode())walker.currentNode.data=walker.currentNode.data.replaceAll(token,()=>value);
   save();check()
  })
 }
 panel.append(el('h3','네이버에서 마무리할 항목'),el('p','웹 사진은 본문과 함께, PC 사진은 개별 복사하세요. 코드, 수식, 장소, 동영상, 파일, 스티커, 일정, MYBOX, 상품, 클립은 네이버 전용 도구로 완성하세요. 글꼴과 줄 간격은 달라질 수 있습니다.'));
 btn(panel,'블로그 주소 설정',()=>{
  const id=prompt('내 네이버 블로그 ID');if(!/^[a-zA-Z0-9_-]+$/.test(id||''))return;
  localStorage.setItem('writing-blog',id);setLink();dialog.close()
 })
}
function setLink(){
 const id=localStorage.getItem('writing-blog');if(id)$('#naver').href='https://blog.naver.com/'+encodeURIComponent(id)+'?Redirect=Write&'
}
try{setLink()}catch{}
const icons=[
 ['사진','M2 3h20v18H2z M2 18l7-8 5 6 3-3 5 5 M16 8h1',photoMenu],
 ['동영상','M2 5h13v14H2z M15 10l7-4v12l-7-4z',()=>mediaLink('동영상')],
 ['스티커','M21 12A9 9 0 1 1 3 12a9 9 0 0 1 18 0 M8 10h1 M15 10h1 M8 14q4 5 8 0',stickers],
 ['인용구','M10 6Q4 8 4 14v4h6v-6H5 M21 6q-6 2-6 8v4h6v-6h-5',()=>command('formatBlock','blockquote')],
 ['구분선','M2 12h20',()=>insert('<hr><p><br></p>')],
 ['링크','M10 14l4-4 M9 9l5-5a4.3 4.3 0 0 1 6 6l-5 5 M15 15l-5 5a4.3 4.3 0 0 1-6-6l5-5',link],
 ['파일','M4 2h10l6 6v14H4z M14 2v6h6 M9 14h6 M12 11v6',()=>mediaLink('파일')],
 ['일정','M3 5h18v16H3z M7 2v6 M17 2v6 M3 10h18 M7 14h3 M14 14h3 M7 17h3',scheduleBlock],
 ['소스코드','M8 3Q5 3 5 7v2l-3 3 3 3v2q0 4 3 4 M16 3q3 0 3 4v2l3 3-3 3v2q0 4-3 4',()=>command('formatBlock','pre')],
 ['표','M2 3h20v18H2z M2 9h20M2 15h20M9 3v18M15 3v18',table],
 ['장소','M12 22C10 19 4 14 4 9a8 8 0 0 1 16 0c0 5-6 10-8 13 M15 9a3 3 0 1 1-6 0a3 3 0 1 1 6 0',()=>mediaLink('장소')],
 ['특수문자','M3 20h6v-3a8 8 0 1 1 6 0v3h6',()=>{modal('특수문자');for(const c of '★☆♥♡✓✔☑●○■□◆◇※→←↑↓▶▷①②③④⑤⑥⑦⑧⑨⑩℃±×÷∞✨📌💡')btn(panel,c,()=>insert(c))}],
 ['AI 원고','M12 3q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9M19 2v5M16.5 4.5h5',markdown],
 ['점검','M4 3h16v18H4z M8 12l3 3 6-7',check],
 ['원본 양식','M3 3h13v14H3z M8 21h13V8 M6 7h7 M6 11h5',()=>nativeEditor()],
 ['결과 비교','M2 4h8v16H2z M14 4h8v16h-8z M5 12l2 2 10-9',()=>comparePaste()],
 ['라이브러리','M2 6h20v15H2z M5 3h14 M8 10h8',library],
 ['템플릿','M2 3h20v18H2z M2 9h20M14 9v12',()=>{side.hidden=!side.hidden;if(!side.hidden)$('#search').focus()}]
];
for(const [label,d,fn] of icons){
 const b=btn($('#insert'),label,fn);
 b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>')
}
const tools=$('#tools');
for(const bar of [tools,$('#insert')])bar.onmousedown=e=>{if(e.target.closest('button'))e.preventDefault()};
$('#block').onchange=e=>command('formatBlock',e.target.value);
$('#font').onchange=e=>command('fontName',e.target.value);
for(const n of [11,13,15,16,19,24,28,30,34,38])$('#size').add(new Option(n,n,false,n===15));
$('#size').onchange=e=>{
 if(!range||range.collapsed)return notify('크기를 바꿀 문구를 선택하세요');
 command('fontSize','7');
 for(const n of body.querySelectorAll('font[size="7"]')){n.removeAttribute('size');n.style.fontSize=e.target.value+'px'}
 save()
};
for(const [name,label,hint] of [['bold','𝐁','굵게'],['italic','𝐼','기울임'],['underline','U̲','밑줄'],['strikeThrough','S̶','취소선'],['foreColor','A','글자색'],['hiliteColor','T','배경색'],['justifyLeft','≡','왼쪽 정렬'],['justifyCenter','≣','가운데 정렬'],['justifyRight','⇥','오른쪽 정렬'],['insertUnorderedList','•≡','글머리 목록'],['insertOrderedList','1.','번호 목록'],['superscript','x²','위첨자'],['subscript','x₂','아래첨자'],['removeFormat','T×','서식 지우기'],['undo','↶','실행 취소'],['redo','↷','다시 실행']]){
 if(name.endsWith('Color')){
  const l=el('label',label),input=el('input');input.type='color';input.setAttribute('aria-label',hint);input.value=name==='foreColor'?'#222222':'#fff19c';l.title=hint;
  input.onchange=()=>command(name,input.value);l.append(input);tools.append(l)
 }else btn(tools,label,()=>command(name),hint).dataset.command=name
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!dialog.open)side.hidden=true;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save();if(!failed)notify('이 기기에 저장했습니다')}
});
setupFormatTools();
body.addEventListener('click',e=>{if(e.target.tagName==='IMG')imageOptions(e.target)});
if(!failed)save();








