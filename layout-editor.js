'use strict';
function photoSlot(label){
 const div=document.createElement('div');
 div.dataset.slot=label;
 return div.outerHTML
}
function photoRow(...labels){
 return '<div data-photos="'+labels.length+'">'+labels.map(photoSlot).join('')+'</div>'
}
const designs=visualTemplates(photoRow,photoSlot);
for(const t of designs){
 const tmp=document.createElement('template');tmp.innerHTML=t.html;
 tmp.content.querySelectorAll('[data-slot]').forEach((slot,i)=>{
  slot.dataset.art=designs.indexOf(t)+'-'+i%3
 });
 t.html=tmp.innerHTML
}
const drawn=new Set();
function decorate(root){
 for(const slot of root.querySelectorAll('[data-slot]')){
  const key=slot.dataset.art;
  if(!key||drawn.has(key))continue;
  const [n,i]=key.split('-').map(Number);
  const rule=el('style');
  rule.textContent='[data-art="'+key+'"]:empty{background-image:url("'+layoutArt(designs[n].category+' '+designs[n].name,i)+'")}';
  document.head.append(rule);drawn.add(key)
 }
}
function layoutAttrs(n,node){
 if(n.tagName==='DIV'&&node.dataset.slot){
  n.dataset.slot=node.dataset.slot.slice(0,100);
  if(/^\d+-[012]$/.test(node.dataset.art)&&designs[Number(node.dataset.art.split('-')[0])])n.dataset.art=node.dataset.art;
  n.contentEditable='false';n.tabIndex=0;n.setAttribute('role','button');
  n.setAttribute('aria-label',n.dataset.slot+' 사진 선택')
 }
 if(n.tagName==='DIV'&&/^[123]$/.test(node.dataset.photos))n.dataset.photos=node.dataset.photos;
 if(n.matches('td,th')){
  for(const key of ['colSpan','rowSpan'])if(node[key]>1&&node[key]<=30)n[key]=node[key]
 }
}
function renderCards(button,t){
 const thumb=el('i'),text=el('span'),category=el('small',t.category);
 thumb.style.backgroundImage='url("'+layoutArt(t.category+' '+t.name,designs.indexOf(t))+'")';
 thumb.style.backgroundSize='cover';thumb.style.backgroundPosition='center';
 text.append(category,el('span',t.name));button.replaceChildren(thumb,text)
}
function samplePhoto(slot){
 const key=slot.dataset.art;
 if(!/^\d+-[012]$/.test(key))return '';
 const design=designs[Number(key.split('-')[0])];
 if(!design)return '';
 const t=el('template');t.innerHTML=design.html;
 const original=t.content.querySelector('[data-art="'+key+'"]');
 if(!original)return '';
 const wide=!!slot.closest('[data-photos="1"]');
 const match=[...t.content.querySelectorAll('[data-art="'+key+'"]')].find(n=>!!n.closest('[data-photos="1"]')===wide)||original;
 return 'https://ko9ma7.github.io/blog-writing-studio/samples/'+key+(match.closest('[data-photos="1"]')?'-wide':'')+'.jpg'
}
// The receiving editor may read the HTML width attribute before applying CSS.
function fitSlotPhoto(img,slot){
 const cell=slot.closest('td,th');
 const pixels=(value,base)=>value.endsWith('%')?parseFloat(value)*base/100:
  value.endsWith('px')?parseFloat(value):base;
 let width=886;
 const container=cell?.closest('table');
 if(container){
  const table=pixels(container.style.width,886);
  width=pixels(cell.style.width,table)-pixels(cell.style.paddingLeft||'0px',table)-pixels(cell.style.paddingRight||'0px',table)
 }
 img.width=Math.max(1,Math.min(886,Math.round(width)));
 img.style.cssText='display:block;width:100%;max-width:100%;height:auto;margin:0'
}
function layoutExport(out){
 for(const slot of out.querySelectorAll('[data-slot]')){
  if(!slot.querySelector('img')){
   const src=samplePhoto(slot);
   if(src){
    const img=el('img');img.src=src;img.alt=slot.dataset.slot;
    slot.replaceChildren(img)
   }
  }
  if(!slot.querySelector('img')){slot.replaceWith(el('p','[사진 '+slot.dataset.slot+']'));continue}
  fitSlotPhoto(slot.querySelector('img'),slot);
  slot.replaceWith(...slot.childNodes)
 }
 for(const row of out.querySelectorAll('[data-photos]')){
  const parts=[...row.children];
  if(parts.length<2){row.replaceWith(...row.childNodes);continue}
  const table=el('table'),tr=table.insertRow();
  table.style.cssText='width:100%;table-layout:fixed;border-collapse:collapse';
  for(const part of parts){
   const cell=tr.insertCell();cell.style.cssText='border:none;padding:2px;vertical-align:middle;width:'+100/parts.length+'%';
   const img=part.matches('img')?part:part.querySelector('img');
   if(img){img.width=Math.floor(886/parts.length)-4;img.style.cssText='width:100%;max-width:100%;height:auto;display:block'}
   cell.append(part)
  }
  row.replaceWith(table)
 }
 for(const table of out.querySelectorAll('table')){
  const style=table.style;
  style.tableLayout='fixed';style.maxWidth='100%';style.boxSizing='border-box';
  if(/^\d+(\.\d+)?%$/.test(style.width))table.setAttribute('width',style.width);
  if(style.marginLeft==='auto'&&style.marginRight==='auto')table.setAttribute('align','center');
  for(const row of table.rows)for(const cell of row.cells){
   cell.style.boxSizing='border-box';
   if(cell.style.width.endsWith('%'))cell.setAttribute('width',cell.style.width)
  }
 }
}
function availableSlots(start){
 const slots=[...body.querySelectorAll('[data-slot]')];
 return start?[start,...slots.slice(slots.indexOf(start)+1).filter(n=>!n.querySelector('img'))]:slots.filter(n=>!n.querySelector('img'))
}
async function putPhotos(files,slots){
 const photos=[...files].filter(f=>/^image\/(png|jpeg|gif|webp)$/.test(f.type));
 let done=0;
 for(const f of photos.slice(0,slots.length)){
  const img=el('img');img.alt=f.name;img.referrerPolicy='no-referrer';
  try{
   img.src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)});
   await img.decode();
   if(!body.contains(slots[done]))break;
   slots[done++].replaceChildren(img)
  }catch{break}
 }
 save();notify(done+'장 배치'+(files.length>done?' · 넣지 못한 사진 '+(files.length-done)+'장':''))
}
function pickPhotos(slot){
 const slots=availableSlots(slot);
 if(!slots.length)return notify('빈 사진 칸이 없습니다');
 const picker=el('input');picker.type='file';picker.accept='image/png,image/jpeg,image/webp,image/gif';picker.multiple=true;
 picker.onchange=()=>putPhotos(picker.files,slots);
 picker.click()
}
function slotMenu(slot){
 modal(slot.dataset.slot);
 btn(panel,'PC 사진 선택',()=>{dialog.close();pickPhotos(slot)}).className='green';
 panel.append(el('p','여러 장을 고르면 이 칸부터 다음 빈 칸에 차례로 넣습니다.'));
 const field=el('input');field.type='url';field.placeholder='공개 사진 주소 https://…';field.setAttribute('aria-label','공개 사진 주소');panel.append(field);
 btn(panel,'웹 사진 넣기',async()=>{
  if(!photoAddress(field.value))return notify('HTTPS 사진 주소를 입력하세요');
  const img=el('img');img.referrerPolicy='no-referrer';img.alt=slot.dataset.slot;img.src=field.value;
  try{await img.decode();if(!body.contains(slot))return;slot.replaceChildren(img);dialog.close();save()}
  catch{notify('사진을 열 수 없습니다')}
 });
 btn(panel,'이 칸 삭제',()=>{
  const row=slot.closest('[data-photos]');slot.remove();
  if(row){if(!row.children.length)row.remove();else row.dataset.photos=row.children.length}
  dialog.close();save()
 })
}
function setupLayouts(){
 const bar=el('div');bar.id='photoBar';bar.hidden=true;
 bar.append(el('span'));btn(bar,'사진 한꺼번에 넣기',()=>pickPhotos());
 const upload=btn(bar,'사진 업로드 설정 및 전체 복사',()=>{
  const direct=upload.dataset.account&&upload.dataset.account===hosting().cloud;
  uploadMenu(body,body.innerText,direct)
 });
 btn(bar,'사진별 복사',()=>photoLibrary());
 body.before(bar);
 const update=()=>{
  const empty=availableSlots().length,photos=body.querySelectorAll('img').length;
  bar.hidden=!empty&&!photos;
  const pending=body.querySelectorAll(localImage).length;
  upload.hidden=!pending;
  const account=hosting().cloud||'';
  upload.dataset.account=account;
  upload.title=upload.textContent=account?'Cloudinary '+account+'에 '+pending+'장 공개 업로드 후 전체 복사':'사진 업로드 설정 및 전체 복사';
  upload.setAttribute('aria-label',upload.title);
  const samples=body.querySelectorAll('[data-slot][data-art]:empty').length;
  bar.querySelector('span').textContent='사진 '+photos+'장'+(samples?' · 예시 '+samples+'장도 복사됨':'')+(empty>samples?' · 빈 칸 '+(empty-samples)+'개':'');
  bar.querySelector('button').hidden=!empty;bar.lastChild.hidden=!photos;
  decorate(body)
 };
 new MutationObserver(update).observe(body,{childList:true,subtree:true,attributes:true,attributeFilter:['src','data-web-src','data-upload']});
 dialog.addEventListener('close',update);
 body.addEventListener('click',e=>{
  const slot=e.target.closest('[data-slot]');
  if(slot&&!slot.querySelector('img'))slotMenu(slot)
 });
 body.addEventListener('keydown',e=>{
  if(e.target.matches('[data-slot]')&&['Enter',' '].includes(e.key)){
   e.preventDefault();const img=e.target.querySelector('img');if(img)imageOptions(img);else slotMenu(e.target)
  }
 });
 body.addEventListener('drop',e=>{
  const slot=e.target.closest('[data-slot]');
  if(!slot||!e.dataTransfer.files.length)return;
  e.preventDefault();e.stopImmediatePropagation();putPhotos(e.dataTransfer.files,availableSlots(slot))
 },true);
 update()
}
function photoLibrary(){
 modal('사진별 복사');
 const rows=[...body.querySelectorAll('[data-photos]')].filter(r=>r.children.length>1&&r.querySelectorAll('img').length===r.children.length);
 if(rows.length)panel.append(el('p','묶음 복사는 보이는 정사각형 구도와 간격을 한 장의 PNG로 만듭니다. 개별 사진은 아래에서 따로 복사할 수 있습니다.'));
 rows.forEach((row,i)=>btn(panel,'묶음 '+(i+1)+' 복사',async()=>{
  try{
   await navigator.clipboard.write([new ClipboardItem({'image/png':photoStrip(row)})]);
   notify('묶음 '+(i+1)+' 복사 완료 · 네이버에 Ctrl+V')
  }catch{notify('묶음 복사 실패 · 사진 접근 권한과 클립보드를 확인하세요')}
 }));
 panel.append(el('p','사진을 한 장씩 PNG로 복사해 네이버 본문에 붙여넣으세요. 웹 사진은 사이트 설정에 따라 복사가 제한됩니다.'));
 [...body.querySelectorAll('img')].forEach((img,i)=>{
  const row=el('div');row.className='step';const thumb=img.cloneNode();
  thumb.style.cssText='width:84px;height:60px;object-fit:contain;margin:0';row.append(thumb);
  btn(row,'사진 '+(i+1)+' 복사',async()=>{
   try{await copyPng(img);notify('사진 '+(i+1)+' 복사 완료 · 네이버에 Ctrl+V')}
   catch{photoFallback(row,img,i+1)}
  });
  btn(row,'편집',()=>imageOptions(img));panel.append(row)
 })
}

async function photoStrip(row){
 const images=[...row.querySelectorAll('img')];
 const canvas=el('canvas'),ctx=canvas.getContext('2d');
 const edge=Math.floor((886-5*(images.length-1))/images.length);
 canvas.width=886;canvas.height=edge;ctx.fillStyle='white';ctx.fillRect(0,0,886,edge);
 await Promise.all(images.map(async(source,i)=>{
  const img=el('img');img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';img.src=source.src;
  await img.decode();
  const w=img.naturalWidth,h=img.naturalHeight,d=Math.min(w,h);
  const x=i*(edge+5);
  ctx.drawImage(img,(w-d)/2,(h-d)/2,d,d,x,0,i===images.length-1?886-x:edge,edge)
 }));
 return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error()),'image/png'))
}
