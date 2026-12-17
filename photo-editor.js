'use strict';
const priorImages=new WeakMap();
function alignImage(img,value){
 img.dataset.align=value;
 img.style.display='block';
 img.style.marginLeft=value==='left'?'0':'auto';
 img.style.marginRight=value==='right'?'0':'auto'
}
function imageOptions(img,replaceNow=false){
 modal('사진 편집');
 const box=el('div');box.className='photo-layout';panel.append(box);
 const stage=el('section'),controls=el('section'),frame=el('div'),canvas=el('canvas'),selection=el('div'),hint=el('p'),stats=el('small');
 stage.className='photo-stage';controls.className='photo-controls';frame.className='photo-frame';selection.className='photo-selection';selection.hidden=true;
 box.append(stage,controls);stage.append(frame,stats,hint);frame.append(canvas,selection);
 const ctx=canvas.getContext('2d');
 const defaults={turn:0,flipX:1,flipY:1,brightness:100,contrast:100,saturate:100,filter:'',marks:[]};
 let source=img,readable=false,modified=false,mode='crop',rect=null,anchor=null,history=[],settings={...defaults},replacement=false;
 const label=(name,n)=>{const l=el('label',name);n.setAttribute('aria-label',name);l.append(n);controls.append(l);return n};
 const width=el('input');width.type='number';width.min=1;width.max=886;width.value=img.getAttribute('width')||Math.min(img.naturalWidth||886,886);
 const alt=el('input');alt.value=img.alt;
 let align=img.dataset.align||'left';
 const buttonRow=parent=>{const group=el('div');group.className='photo-actions';parent.append(group);return group};
 const actions=buttonRow(stage);
 const file=el('input');file.type='file';file.accept='image/jpeg,image/png,image/gif,image/webp';file.hidden=true;stage.append(file);
 function checkpoint(){
  history.push({settings:structuredClone(settings),rect:rect&&{...rect},modified});
  if(history.length>40)history.shift()
 }
 function change(fn){
  if(!readable)return;
  checkpoint();fn();modified=true;draw()
 }
 function dimensions(){
  let w=source.naturalWidth,h=source.naturalHeight;
  return settings.turn%2?[h,w]:[w,h]
 }
 function region(){
  const [w,h]=dimensions();
  const r=rect||{x:0,y:0,w:1,h:1};
  return [Math.round(r.x*w),Math.round(r.y*h),Math.max(1,Math.round(r.w*w)),Math.max(1,Math.round(r.h*h))]
 }
 function draw(){
  if(!readable)return;
  const [w,h]=dimensions(),scale=Math.min(1,1500/Math.max(w,h));
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  paint(ctx,canvas.width,canvas.height);
  selection.hidden=!rect;
  if(rect)Object.assign(selection.style,{left:rect.x*100+'%',top:rect.y*100+'%',width:rect.w*100+'%',height:rect.h*100+'%'});
  const [,,cw,ch]=region();
  stats.textContent=w+' × '+h+' px'+(rect?' → '+cw+' × '+ch+' px':'');
  hint.textContent=mode==='crop'?'사진을 드래그해 자를 범위를 지정하세요. 적용 전까지 원본이 유지됩니다.':mode==='mosaic'?'가릴 부분을 드래그하세요.':'사진에서 문구를 넣을 위치를 누르세요.'
 }
 function paint(c,w,h){
  c.save();c.translate(w/2,h/2);c.scale(settings.flipX,settings.flipY);c.rotate(settings.turn*Math.PI/2);
  c.filter='brightness('+settings.brightness+'%) contrast('+settings.contrast+'%) saturate('+settings.saturate+'%) '+settings.filter;
  const [x,y]=settings.turn%2?[h,w]:[w,h];
  c.drawImage(source,-x/2,-y/2,x,y);c.restore();
  for(const m of settings.marks){
   if(m.text){
    c.save();c.font='bold '+Math.max(10,w*m.size)+'px "나눔고딕",sans-serif';c.lineWidth=Math.max(1,w/400);c.strokeStyle='#0009';c.fillStyle=m.color;
    c.strokeText(m.text,m.x*w,m.y*h);c.fillText(m.text,m.x*w,m.y*h);c.restore()
   }else{
    const tile=el('canvas');tile.width=Math.max(1,Math.round(m.w*48));tile.height=Math.max(1,Math.round(m.h*48*h/w));
    tile.getContext('2d').drawImage(c.canvas,m.x*w,m.y*h,m.w*w,m.h*h,0,0,tile.width,tile.height);
    c.save();c.imageSmoothingEnabled=false;c.drawImage(tile,m.x*w,m.y*h,m.w*w,m.h*h);c.restore()
   }
  }
 }
 function rendered(){
  const [w,h]=dimensions(),[x,y,cw,ch]=region();
  const target=el('canvas');target.width=cw;target.height=ch;
  const context=target.getContext('2d');
  const full=el('canvas');full.width=w;full.height=h;paint(full.getContext('2d'),w,h);
  context.drawImage(full,x,y,cw,ch,0,0,cw,ch);
  full.width=0;return target
 }
 function reset(){
  settings={...defaults,marks:[]};rect=null;history=[];modified=false;mode='crop';
  sync();draw()
 }
 function turn(){
  const rot=r=>({x:1-r.y-(r.h||0),y:r.x,w:r.h,h:r.w});
  if(rect)rect=rot(rect);
  settings.marks=settings.marks.map(m=>({...m,...rot(m)}));
  settings.turn=(settings.turn+1)%4;
  [settings.flipX,settings.flipY]=[settings.flipY,settings.flipX]
 }
 function mirror(axis){
  const key=axis==='x'?'flipX':'flipY',size=axis==='x'?'w':'h';
  settings[key]*=-1;
  for(const r of [...settings.marks,rect])if(r)r[axis]=1-r[axis]-(r[size]||0)
 }
 btn(actions,'↶',()=>change(()=>{turn();turn();turn()}),'왼쪽 회전');
 btn(actions,'↷',()=>change(turn),'오른쪽 회전');
 btn(actions,'좌우 반전',()=>change(()=>mirror('x')));
 btn(actions,'상하 반전',()=>change(()=>mirror('y')));
 btn(actions,'실행 취소',()=>{
  const old=history.pop();if(old){settings=old.settings;rect=old.rect;modified=old.modified;sync();draw()}
 });
 btn(actions,'초기화',reset);
 const tools=buttonRow(controls);
 for(const [k,v] of [['crop','자르기'],['mosaic','모자이크'],['text','문구']])btn(tools,v,()=>{mode=k;draw()});
 const ratios=buttonRow(controls);
 for(const [name,r] of [['전체',0],['1:1',1],['4:3',4/3],['16:9',16/9],['9:16',9/16]])btn(ratios,name,()=>change(()=>{
  mode='crop';if(!r){rect=null;return}
  const [w,h]=dimensions(),rw=Math.min(1,r*h/w),rh=Math.min(1,w/(h*r));
  rect={x:(1-rw)/2,y:(1-rh)/2,w:rw,h:rh}
 }));
 const sliders={};
 for(const [k,name] of [['brightness','밝기'],['contrast','대비'],['saturate','채도']]){
  const input=label(name,el('input'));input.type='range';input.min=0;input.max=200;input.value=100;sliders[k]=input;
  input.onpointerdown=checkpoint;input.onkeydown=checkpoint;
  input.oninput=()=>{settings[k]=Number(input.value);modified=true;draw()}
 }
 const preset=label('필터',el('select'));
 for(const [name,style] of [['기본',''],['흑백','grayscale(1)'],['세피아','sepia(.8)'],['선명','contrast(1.2) saturate(1.3)'],['따뜻하게','sepia(.25) saturate(1.15)']])preset.add(new Option(name,style));
 preset.onchange=()=>change(()=>settings.filter=preset.value);
 function sync(){for(const k in sliders)sliders[k].value=settings[k];preset.value=settings.filter}
 const caption=label('사진 위 문구',el('input'));caption.placeholder='입력 후 사진 클릭';caption.oninput=()=>{mode='text';draw()};
 const color=label('문구 색상',el('input'));color.type='color';color.value='#ffffff';
 const point=e=>{
  const b=canvas.getBoundingClientRect(),clamp=n=>Math.min(1,Math.max(0,n));
  return {x:clamp((e.clientX-b.left)/b.width),y:clamp((e.clientY-b.top)/b.height)}
 };
 canvas.onpointerdown=e=>{
  if(!readable)return;
  const p=point(e);
  if(mode==='text'){if(caption.value)change(()=>settings.marks.push({...p,text:caption.value,color:color.value,size:.045}));else caption.focus();return}
  anchor=p;canvas.setPointerCapture(e.pointerId)
 };
 function bounds(e){
  const p=point(e);return {x:Math.min(p.x,anchor.x),y:Math.min(p.y,anchor.y),w:Math.abs(p.x-anchor.x),h:Math.abs(p.y-anchor.y)}
 }
 canvas.onpointermove=e=>{
  if(!anchor)return;const r=bounds(e);selection.hidden=false;
  Object.assign(selection.style,{left:r.x*100+'%',top:r.y*100+'%',width:r.w*100+'%',height:r.h*100+'%'})
 };
 canvas.onpointerup=e=>{
  if(!anchor)return;const r=bounds(e);anchor=null;
  if(r.w<.005||r.h<.005){draw();return}
  change(()=>{if(mode==='crop')rect=r;else settings.marks.push(r)})
 };
 canvas.onpointercancel=()=>{anchor=null;draw()};
 label('본문 폭 (px)',width);label('대체 텍스트',alt);
 const alignButtons=buttonRow(controls);
 for(const [key,name] of [['left','왼쪽'],['center','가운데'],['right','오른쪽']]){
  const b=btn(alignButtons,name,()=>{align=key;for(const n of alignButtons.children)n.classList.toggle('on',n===b);frame.style.alignSelf=key==='center'?'center':key==='left'?'flex-start':'flex-end'});
  b.classList.toggle('on',align===key)
 }
 const link=label('연결 주소',el('input'));link.placeholder='https://';link.value=img.closest('a')?.href||'';
 const bottom=buttonRow(stage);
 btn(bottom,'이미지 복사',async()=>{
  if(!readable)return notify('사진을 읽을 수 없습니다. 원본을 PC에서 선택하세요.');
  try{
   const blob=new Promise((resolve,reject)=>rendered().toBlob(b=>b?resolve(b):reject(Error()),'image/png'));
   await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
   notify('이미지 복사 완료 · 네이버에 Ctrl+V')
  }catch{notify('사진 복사 실패 · 이미지 다운로드를 이용하세요')}
 });
 btn(bottom,'사진 교체',()=>file.click());
 file.onchange=async()=>{
  const f=file.files[0];if(!f||!/^image\/(png|jpeg|gif|webp)$/.test(f.type))return;
  const reader=new FileReader();reader.onload=async()=>{
   const next=el('img');next.src=reader.result;
   try{await next.decode();source=next;replacement=true;alt.value=f.name;width.value=Math.min(886,next.naturalWidth);activate()}
   catch{notify('사진 파일을 읽을 수 없습니다')}
  };reader.readAsDataURL(f)
 };
 if(replaceNow)file.click();
 btn(bottom,'이미지 다운로드',()=>{
  if(!readable)return;
  const a=el('a');a.download='photo.png';a.href=rendered().toDataURL();a.click()
 });
 btn(bottom,'사진 삭제',()=>{if(confirm('원고에서 이 사진을 뺄까요?')){const slot=img.closest('[data-slot]');if(slot)slot.replaceChildren();else img.remove();save();dialog.close()}});
 if(priorImages.has(img))btn(bottom,'이전 사진 복원',()=>{img.replaceWith(priorImages.get(img));save();dialog.close()});
 const end=buttonRow(controls);
 btn(end,'취소',()=>dialog.close());
 btn(end,'완료',()=>{
  if(!width.checkValidity()||link.value&&!web(link.value))return notify('사진 폭 또는 연결 주소를 확인하세요');
  let src=source.src;
  if(modified&&readable){
   const output=rendered();
   src=output.toDataURL(source.src.startsWith('data:image/jpeg')?'image/jpeg':'image/png',.94);
   if(src==='data:,')return notify('처리할 수 없는 크기입니다')
  }
  if(modified||replacement)priorImages.set(img,img.cloneNode(true));
  if(modified||replacement){delete img.dataset.upload;delete img.dataset.webSrc}
  img.src=src;img.alt=alt.value;alignImage(img,align);
  if(width.value)img.width=Number(width.value);else img.removeAttribute('width');
  let wrap=img.closest('a');
  if(link.value){
   if(!wrap){wrap=el('a');img.replaceWith(wrap);wrap.append(img)}
   wrap.href=link.value
  }else if(wrap)wrap.replaceWith(...wrap.childNodes);
  save();dialog.close();if(failed)notify('저장 공간이 부족합니다. 내 글에서 전체 백업을 받으세요.')
 }).className='green';
 function activate(){
  readable=true;canvas.hidden=false;frame.querySelector('img')?.remove();
  for(const n of [...tools.children,...actions.children,...ratios.children,...Object.values(sliders),preset])n.disabled=false;
  reset()
 }
 if(img.src.startsWith('data:')&&img.complete&&img.naturalWidth)activate();
 else{
  canvas.hidden=true;const preview=img.cloneNode();frame.append(preview);
  hint.textContent='외부 사진은 원본 사이트의 권한에 따라 편집이 제한됩니다. 원본 파일을 선택하면 편집할 수 있습니다.';
  for(const n of [...tools.children,...actions.children,...ratios.children,...Object.values(sliders),preset])n.disabled=true;
  const external=el('img');external.crossOrigin='anonymous';external.referrerPolicy='no-referrer';external.src=img.src;
  external.decode().then(()=>{if(!replacement){source=external;activate()}}).catch(()=>{})
 }
}
