'use strict';
const quoteStyles=[
 ['marks','❝','따옴표'],['line','┃','세로선'],['bubble','▱','말풍선'],
 ['under','❞','밑줄'],['box','□','테두리'],['corner','⌜⌟','모서리']
];
const lineStyles=[['solid','실선'],['double','겹선'],['dashed','파선'],['dotted','점선'],['short','짧은 선'],['bold','굵은 선']];
let component=null;
function restoreComponent(node,source){
 const choices=node.matches('blockquote')?quoteStyles:node.matches('hr')?lineStyles:[];
 if(choices.some(([id])=>id===source.dataset.variant))node.dataset.variant=source.dataset.variant;
 if(node.tagName==='CITE')node.contentEditable='false';
 if(node.matches('span')&&source.dataset.caption==='photo')node.dataset.caption='photo'
}
function componentHTML(out){
 for(const q of out.querySelectorAll('blockquote')){
  const kind=q.dataset.variant;
  if(kind&&kind!=='marks'){
   const box=el('div');
   const deco={line:'border-left:4px solid #999;padding:4px 20px',bubble:'padding:20px;background-color:#f4f5f6',under:'border-bottom:1px solid #777;padding:14px',box:'border:1px solid #aaa;padding:18px',corner:'border-top:1px solid #aaa;border-bottom:1px solid #aaa;padding:18px'};
   box.style.cssText='margin:30px auto;text-align:center;font-size:19px;'+deco[kind];
   box.append(...q.childNodes);q.replaceWith(box)
  }
 }
 for(const c of out.querySelectorAll('cite')){
  const label=el('span',c.textContent);
  label.style.cssText='font-size:13px;color:#777;font-style:normal';
  c.replaceWith(el('br'),label)
 }
 for(const hr of out.querySelectorAll('hr[data-variant]')){
  const style=hr.dataset.variant;
  hr.style.cssText='border:0;border-top:1px solid #aaa';
  if(style==='short')hr.style.width='12%';
  else if(style==='bold')hr.style.borderTopWidth='4px';
  else{hr.style.borderTopStyle=style;if(style==='double')hr.style.borderTopWidth='4px'}
 }
 for(const n of out.querySelectorAll('[data-variant],[data-caption]')){delete n.dataset.variant;delete n.dataset.caption}
}
function positionFrame(){
 const frame=$('#componentFrame'),main=$('main');
 if(!component||!body.contains(component)){frame.hidden=true;return}
 const r=component.getBoundingClientRect(),m=main.getBoundingClientRect();
 frame.hidden=r.bottom<=m.top||r.top>=m.bottom;
 Object.assign(frame.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
 frame.classList.toggle('below',r.top<m.top+44);
 frame.style.setProperty('--float-y',Math.max(0,m.top-r.top+5)+'px')
}
function selectComponent(node){
 const bar=$('#componentBar'),floating=$('#floating');
 if(!bar)return;
 component=node;bar.replaceChildren();floating.replaceChildren();
 bar.hidden=!node;$('#tools').hidden=!!node;
 positionFrame();
 if(!node)return;
 const action=(label,hint,fn)=>btn(floating,label,fn,hint);
 const remove=()=>{
  const slot=node.closest('[data-slot]');
  if(slot)slot.replaceChildren();else if(node.parentElement?.matches('a')&&node.parentElement.childNodes.length===1)node.parentElement.remove();else node.remove();
  selectComponent(null);save()
 };
 const apply=variant=>{node.dataset.variant=variant;save();selectComponent(node)};
 if(node.matches('td,th')){
  tableActions(node,bar);return
 }
 if(node.matches('img')){
  const slot=node.closest('[data-slot]');
  if(!slot){
   for(const [key,label] of [['left','왼쪽'],['center','가운데'],['right','오른쪽']]){
    const b=btn(bar,label,()=>{alignImage(node,key);save();selectComponent(node)},label+' 정렬');
    b.classList.toggle('on',key===node.dataset.align)
   }
  }
  const edit=()=>imageOptions(node);
  btn(bar,'사진 교체',()=>imageOptions(node,true));btn(bar,'사진 편집',edit);
  action('✎','선택한 사진 편집',edit);
  if(!slot){
   const resize=width=>{node.style.width='';node.width=width;save();positionFrame()};
   for(const [size,label] of [[443,'작게'],[886,'문서 너비']])btn(bar,label,()=>resize(size));
   const width=el('input');width.type='number';width.min=1;width.max=886;width.value=Math.min(886,node.width);width.setAttribute('aria-label','사진 너비');
   width.onchange=()=>{if(width.value&&width.checkValidity())resize(+width.value);else width.value=node.width};
   bar.append(width,el('small','px'))
  }
  btn(bar,'사진 설명',()=>{
   const anchor=node.closest('[data-photos]')||node.closest('[data-slot]')||node.closest('a')||node;
   const old=anchor.nextElementSibling?.matches('[data-caption]')?anchor.nextElementSibling:null;
   const text=prompt('사진 설명을 입력하세요.',old?.textContent||'');
   if(text===null)return;
   if(!text.trim())old?.remove();
   else{
    const caption=old||el('span');caption.dataset.caption='photo';caption.textContent=text;
    caption.style.cssText='font-size:13px;color:#777;text-align:center';
    anchor.after(caption)
   }
   save();positionFrame()
  });
  btn(bar,'이미지 복사',async()=>{
   try{await copyPng(node);notify('사진 복사 완료 · 네이버에서 Ctrl+V')}
   catch{notify('이미지 복사 실패 · 사진 편집에서 다운로드하세요')}
  })
 }else if(node.matches('blockquote')){
  bar.append(el('span','인용구'));
  for(const [key,mark,name] of quoteStyles){
   const active=key===(node.dataset.variant||'marks');
   btn(bar,mark,()=>apply(key),name).classList.toggle('on',active);
   action(mark,'인용구 '+name,()=>apply(key)).classList.toggle('on',active)
  }
  btn(bar,'출처 입력',()=>{
   const old=node.querySelector('cite');
   const text=prompt('출처 입력',old?.textContent||'');if(text===null)return;
   if(!text.trim())old?.remove();else{
    const cite=old||el('cite');cite.contentEditable='false';cite.textContent=text;node.append(cite)
   }
   save();positionFrame()
  });
  const convert=()=>{
   const normal=el('div');normal.append(...node.childNodes);node.replaceWith(normal);selectComponent(null);save()
  };
  action('본문','본문으로 변환',convert)
 }else if(node.matches('hr')){
  bar.append(el('span','구분선'));
  for(const [key,name] of lineStyles)btn(bar,name,()=>apply(key)).classList.toggle('on',key===(node.dataset.variant||'solid'))
 }
 action('×','선택 요소 삭제',remove);
 btn(bar,'삭제',remove,'선택한 요소 삭제')
}
function setupComponents(){
 quickInsert();
 const bar=el('div');bar.className='tools';bar.id='componentBar';bar.hidden=true;
 bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','선택 요소 편집');
 $('#tools').after(bar);
 const overlay=el('div');overlay.id='componentLayer';
 const frame=el('div');frame.id='componentFrame';frame.hidden=true;
 const floating=el('div');floating.id='floating';frame.append(floating);overlay.append(frame);
 document.body.append(overlay);
 for(const area of [bar,floating])area.onmousedown=e=>{if(e.target.closest('button'))e.preventDefault()};
 const target=e=>e.target.closest('img,blockquote,hr,td,th');
 body.addEventListener('click',e=>{
  const node=target(e);if(node?.matches('img'))e.preventDefault();
  selectComponent(node)
 });
 body.addEventListener('dblclick',e=>{if(e.target.matches('img'))imageOptions(e.target)});
 document.addEventListener('pointerdown',e=>{
  if(component&&!e.target.closest('#body,#componentBar,#floating,dialog'))selectComponent(null)
 });
 document.addEventListener('keydown',e=>{
  if(!component||dialog.open)return;
  if(e.key==='Escape')selectComponent(null);
  else if(e.key==='Enter'&&component.matches('img')&&e.target===body){e.preventDefault();imageOptions(component)}
 });
 body.addEventListener('keyup',e=>{
  if(!['ArrowLeft','ArrowUp','ArrowRight','ArrowDown','Enter','Tab'].includes(e.key))return;
  const anchor=getSelection()?.anchorNode;
  const n=anchor?.nodeType===3?anchor.parentElement:anchor;
  if(n&&body.contains(n))selectComponent(n.closest('td,th,blockquote'))
 });
 $('main').addEventListener('scroll',positionFrame,{passive:true});
 window.addEventListener('resize',positionFrame);
 new ResizeObserver(positionFrame).observe(body);
 new MutationObserver(()=>{
  if(component&&!body.contains(component))selectComponent(null);else if(component)positionFrame()
 }).observe(body,{childList:true,subtree:true});
 body.addEventListener('load',positionFrame,true);
 dialog.addEventListener('close',()=>{if(component&&body.contains(component))selectComponent(component)})
}

function insertQuote(){
 focusBody();
 const s=getSelection();
 const previous=new Set(body.querySelectorAll('blockquote'));
 if(!s.isCollapsed)command('formatBlock','blockquote');
 else insert('<blockquote><br></blockquote><p><br></p>');
 const quotes=[...body.querySelectorAll('blockquote')];
 const target=quotes.find(q=>q.contains(s.anchorNode))||quotes.find(q=>!previous.has(q));
 if(!target)return;
 if(!target.textContent.trim()){s.selectAllChildren(target);s.collapseToStart()}
 selectComponent(target)
}
function insertLine(){
 const prev=new Set(body.querySelectorAll('hr'));
 command('insertHorizontalRule');
 selectComponent([...body.querySelectorAll('hr')].find(h=>!prev.has(h))||null)
}
function formula(){
 modal('수식');
 const field=el('input'),preview=el('p');
 field.placeholder='예) E = mc²';field.setAttribute('aria-label','수식 입력');
 preview.style.cssText='text-align:center;font:24px Georgia,serif;min-height:40px';
 field.oninput=()=>preview.textContent=field.value;
 panel.append(el('p','수식 기호와 숫자를 조합해 일반 텍스트로 삽입합니다.'),field,preview);
 for(const symbol of '√∑∫π∞≈≠≤≥±×÷²³⁴⁵₀₁₂₃θΔαβ')btn(panel,symbol,()=>{
  field.setRangeText(symbol,field.selectionStart,field.selectionEnd,'end');field.focus();field.oninput()
 });
 panel.append(el('hr'));
 btn(panel,'수식 삽입',()=>{if(field.value.trim())insert('<p style="text-align:center;font-size:24px;font-family:Georgia">'+esc(field.value)+'</p><p><br></p>')}).className='green';field.focus()
}
function quickInsert(){
 const plus=btn($('article'),'＋',()=>{
  modal('추가할 요소 선택');
  for(const [name,,fn] of icons.slice(0,14))btn(panel,name,()=>{dialog.close();fn()})
 },'요소 추가');
 plus.id='quickInsert';plus.onmousedown=e=>e.preventDefault();
 document.addEventListener('selectionchange',()=>{
  const s=getSelection();if(!s.rangeCount||!body.contains(s.anchorNode))return;
  const box=s.getRangeAt(0).getBoundingClientRect();
  if(box.height)plus.style.top=Math.max(0,box.top-$('article').getBoundingClientRect().top-6)+'px'
 })
}
