'use strict';
function templateThumb(html){
 const thumb=el('i'),tmp=el('template');tmp.innerHTML=html;
 const lines=[...tmp.content.children].slice(0,8);
 const rows=lines.map((n,i)=>{
  const y=9+i*7;
  if(n.tagName==='TABLE')return '<path stroke="#829dad" d="M9 '+y+'h46v5H9z m22 0v5"/>';
  if(n.tagName==='BLOCKQUOTE')return '<path stroke="#157655" stroke-width="2" d="M18 '+y+'h28"/>';
  const bold=/^H|^STRONG/.test(n.tagName);
  return '<rect x="9" y="'+y+'" width="'+Math.min(48,6+n.textContent.length*(bold?3:1.3))+'" height="'+(bold?3:2)+'" fill="'+(bold?'#25443c':'#b2baba')+'"/>'
 });
 thumb.innerHTML='<svg viewBox="0 0 66 70" width="66" height="70" fill="none" aria-hidden="true"><rect x="4" y="3" width="57" height="64" rx="2" fill="white" stroke="#dedede"/>'+rows.join('')+'</svg>';
 return thumb
}
function mediaLink(kind){
 modal(kind+' 링크');
 panel.append(el('p','본문에 클릭할 수 있는 링크로 삽입합니다. 네이버 전용 '+kind+' 첨부는 글쓰기 화면에서 추가하세요.'));
 const name=el('input'),url=el('input');
 name.placeholder=kind==='장소'?'장소 이름이나 주소':'표시할 이름';
 url.placeholder=kind==='장소'?'지도 링크 (비우면 네이버 지도 검색)':'https://';
 panel.append(name,url);name.focus();
 btn(panel,'삽입',()=>{
  const text=name.value.trim(),href=url.value.trim()||(kind==='장소'&&text?'https://map.naver.com/p/search/'+encodeURIComponent(text):'');
  if(!web(href))return notify('올바른 주소를 입력하세요');
  const a=el('a',text||href);a.href=href;insert('<p>'+a.outerHTML+'</p>')
 }).className='green'
}
function stickers(){
 modal('이모지 스티커');
 panel.append(el('p','일반 이모지로 삽입합니다. 네이버 스티커는 네이버에서 선택하세요.'));
 for(const s of ['😊','😆','😍','🤔','🥹','😎','👍','👏','🙏','💚','🔥','💡','☕','🍀','🌸','🎉','🐱','🐶','📷','📌'])btn(panel,s,()=>insert('<p style="text-align:center"><span style="font-size:34px">'+s+'</span></p>')).style.fontSize='28px'
}
function scheduleBlock(){
 modal('일정 표 넣기');
 const fields=['일정 이름','시작','종료','장소'].map((name,i)=>{
  const label=el('label',name),field=el('input');if(i===1||i===2)field.type='datetime-local';
  label.append(field);panel.append(label);return field
 });
 btn(panel,'일정 표 삽입',()=>{
  const [name,start,end,place]=fields.map(f=>esc(f.value.trim()).replace(/(\d)T(\d)/,'$1 $2'));
  if(!name||!start||end&&end<start)return notify('이름과 시작·종료 시간을 확인하세요');
  insert('<table><tr><th>일정</th><td>'+name+'</td></tr><tr><th>시간</th><td>'+start+(end?' ~ '+end:'')+'</td></tr>'+(place?'<tr><th>장소</th><td>'+place+'</td></tr>':'')+'</table><p><br></p>')
 }).className='green'
}
function library(){
 modal('현재 글의 사진');
 const imgs=[...body.querySelectorAll('img')];
 if(!imgs.length)panel.append(el('p','본문에 사진을 넣으면 이곳에 표시됩니다.'));
 imgs.forEach((img,i)=>{
  const row=el('div'),thumb=img.cloneNode();thumb.style.cssText='max-width:94px;max-height:72px;vertical-align:middle';
  row.append(thumb,el('span',img.src.startsWith('data:')?' PC 사진':' 웹 사진'));
  btn(row,'위치 보기',()=>{dialog.close();img.scrollIntoView({block:'center'})});
  btn(row,'다시 넣기',()=>insert('<p>'+img.outerHTML+'</p>'));
  btn(row,'설명',()=>{const a=prompt('대체 텍스트',img.alt);if(a!==null){img.alt=a;save()}});
  panel.append(row)
 });
 if(imgs.length)btn(panel,'사진과 본문 복사',()=>{dialog.close();copyContent()})
}
function setupFormatTools(){
 const align={justifyLeft:2,justifyCenter:5,justifyRight:8};
 for(const [cmd,x] of Object.entries(align)){
  const b=document.querySelector('[data-command="'+cmd+'"]');
  b.innerHTML='<svg width="17" height="17" viewBox="0 0 18 18" aria-hidden="true"><path stroke="currentColor" d="M2 3h14 M'+x+' 7h8 M2 11h14 M'+x+' 15h8"/></svg>'
 }
 const spacing=el('select');spacing.title='줄 간격';spacing.setAttribute('aria-label',spacing.title);
 for(const n of [1,1.3,1.5,1.6,1.8,2,2.5,3])spacing.add(new Option(Math.round(n*100)+'%',n,false,n===1.8));
 spacing.onchange=()=>{
  focusBody();
  let r=getSelection().getRangeAt(0);
  let blocks=[...body.querySelectorAll('p,div,h2,h3,li,blockquote')].filter(n=>r.intersectsNode(n));
  if(!blocks.length){command('formatBlock','p');r=getSelection().getRangeAt(0);blocks=[...body.querySelectorAll('p')].filter(n=>r.intersectsNode(n))}
  blocks.forEach(n=>n.style.lineHeight=spacing.value);save()
 };
 document.querySelector('[data-command="justifyRight"]').after(spacing)
}
function imageOptions(img){
 modal('사진 편집');
 const thumb=img.cloneNode();thumb.style.cssText='display:block;margin:auto;max-height:240px';panel.append(thumb);
 panel.append(el('p',img.naturalWidth+' × '+img.naturalHeight+' px · '+(img.src.startsWith('data:')?'PC 사진':'웹 사진')));
 const desc=el('input');desc.value=img.alt;desc.placeholder='사진 대체 텍스트';panel.append(desc);
 const width=el('input');width.type='number';width.placeholder='사진 폭 (px)';width.min=1;width.max=886;width.value=img.getAttribute('width')||'';
 panel.append(width);
 btn(panel,'적용',()=>{
  if(!width.checkValidity())return notify('폭은 1~886px 사이로 지정하세요');
  img.alt=desc.value;if(width.value)img.width=Number(width.value);else img.removeAttribute('width');save();dialog.close()
 }).className='green';
 btn(panel,'사진 삭제',()=>{if(confirm('원고에서 이 사진을 뺄까요?')){img.remove();save();dialog.close()}});
 if(img.src.startsWith('data:'))btn(panel,'사진만 복사',async()=>{try{await copyPng(img);notify('사진 복사 완료')}catch{notify('복사 실패')}})
}
