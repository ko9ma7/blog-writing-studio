'use strict';
const localImage='img[src^="data:"]:not([data-upload]):not([data-web-src])';
function isNaverPhoto(url){return photoAddress(url)&&/(^|\.)pstatic\.net$/i.test(new URL(url).hostname)}
function photoAddress(src){
 try{
  const u=new URL(src);
  return u.protocol==='https:'&&!u.username&&!u.password
 }catch{return false}
}
function photoTag(url,alt){
 const t=document.createElement('template');
 t.innerHTML='<img referrerpolicy="no-referrer">';
 const img=t.content.firstChild;img.src=url;img.alt=alt;return img.outerHTML
}
function photoMenu(){
 modal('사진 넣기');
 panel.append(el('h3','본문과 함께 복사할 웹 사진'),el('p','로그인 없이 열리는 HTTPS 사진 주소를 사용하세요. 미리볼 때 해당 사이트에서 사진을 불러옵니다.'));
 const url=el('input');url.type='url';url.placeholder='https://…/photo.jpg';url.setAttribute('aria-label','사진 주소');panel.append(url);
 const alt=el('input');alt.placeholder='사진 설명 (선택)';panel.append(alt);
 const thumb=el('img');thumb.referrerPolicy='no-referrer';thumb.style.maxHeight='200px';
 const commit=btn(panel,'사진 확인 후 삽입',async()=>{
  if(!photoAddress(url.value))return notify('HTTPS 사진 주소를 확인하세요');
  commit.disabled=true;
  try{
   thumb.src=url.value;await thumb.decode();
   if(thumb.src!==new URL(url.value).href)return;
   insert('<p>'+photoTag(thumb.src,alt.value)+'</p><p><br></p>')
  }catch{notify('사진을 불러올 수 없습니다. 이미지 파일 주소를 확인하세요.')}
  finally{commit.disabled=false}
 });commit.className='green';
 btn(panel,'테스트 사진 넣기',()=>{url.value=new URL('transfer-test.png',location.href).href;commit.click()});
 panel.append(el('h3','PC 사진'),el('p','사진은 이 기기에 남습니다. 네이버에서는 본문과 따로 붙여넣어야 합니다.'));
 btn(panel,'내 사진 선택',()=>{dialog.close();$('#photo').click()});
 url.focus()
}

function splitForPaste(html){
 const root=el('template');root.innerHTML=html;
 const parts=[],range=document.createRange();
 range.setStart(root.content,0);
 function textPart(){
  const box=el('div');box.append(range.cloneContents());
  if(!box.textContent.trim()&&!box.querySelector('hr,table,img'))return;
  const plain=box.cloneNode(true);
  for(const n of plain.querySelectorAll('br,p,li,tr,blockquote,div'))n.after('\n');
  parts.push({html:box.innerHTML,plain:plain.textContent.trim()})
 }
 for(const img of root.content.querySelectorAll('img[src^="data:"]')){
  range.setEndBefore(img);textPart();
  parts.push({img});range.setStartAfter(img)
 }
 range.setEnd(root.content,root.content.childNodes.length);textPart();
 return parts
}
async function pngBlob(img){
  await img.decode();
  const canvas=el('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
  canvas.getContext('2d').drawImage(img,0,0);
  return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error()),'image/png'))
}
async function copyPng(img){
 await navigator.clipboard.write([new ClipboardItem({'image/png':pngBlob(img)})])
}
function photoFallback(row,img,index){
 notify('사진 복사 실패 · 지금 붙여넣으면 이전 내용이 들어갈 수 있습니다');
 if(row.nextElementSibling?.classList.contains('photo-fallback'))return;
 const warning=el('div');warning.className='photo-fallback';warning.setAttribute('role','alert');
 warning.append(el('p','클립보드 쓰기 권한을 확인하세요. 아래 PNG를 저장한 뒤 네이버 사진 도구로 넣어도 됩니다.'));
 btn(warning,'사진 '+index+' PNG 받기',async()=>{
  try{
   const a=el('a');a.download='photo-'+index+'.png';a.href=URL.createObjectURL(await pngBlob(img));
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
  }catch{notify('사진 파일을 만들지 못했습니다. 사진을 다시 선택하세요.')}
 });
 row.after(warning);warning.scrollIntoView({block:'nearest'})
}
function privatePhotos(html,editor=body,plain=editor.innerText){
 const files=[...editor.querySelectorAll(localImage)],parts=splitForPaste(html);
 modal('PC 사진 '+files.length+'장과 본문 옮기기');
 if(parts.length>1)writeClipboard(html,plain,'본문과 Base64 사진 복사 완료 · 네이버에서 사진 확인 필요');
 btn(panel,'이미 네이버에 올린 사진으로 전체 복사',()=>reuseNaverPhotos(files,editor,plain));
 btn(panel,'Base64 포함 전체 복사',()=>writeClipboard(html,plain,'Base64 포함 복사 완료 · 붙여넣은 사진을 확인하세요'));
 panel.append(el('p','Base64는 원고와 사진을 한 번에 복사합니다. 네이버가 사진을 제외하면 아래 순서로 옮기세요.'));
 panel.append(el('p','위에서부터 한 줄씩 복사하고 네이버 본문에 Ctrl+V를 누르세요. 사진이 보인 뒤 다음 줄로 넘어가세요. 사진 파일은 PNG로 복사되고 GIF는 한 장으로 바뀝니다.'));
 let next=0,photoIndex=0;
 const steps=[],progress=el('p');panel.append(progress);
 const action=btn(panel,'첫 부분 복사',()=>steps[next]?.click());action.className='green';
 function update(){
  for(let j=0;j<steps.length;j++)steps[j].classList.toggle('on',j===next);
  progress.textContent=next===parts.length?'마지막 부분까지 복사했습니다. 네이버에서 붙여넣기를 마치고 결과를 확인하세요.':'다음 순서 '+(next+1)+' / '+parts.length;
  action.textContent=next===parts.length?'처음부터 다시':(next+1)+'번째 복사';
  action.onclick=()=>{if(next===steps.length){next=0;update()}else steps[next].click()}
 }
 parts.forEach((part,i)=>{
  const row=el('div');row.className='step';
  const img=part.img?files[photoIndex++]:null;
  const index=photoIndex,label=img?'사진 '+index+' 복사':'본문 '+(i+1)+' 복사';
  const button=btn(row,label,async()=>{
   try{
    if(img){await copyPng(img);notify(label+' 완료 · 네이버에서 Ctrl+V')}
    else if(!await writeClipboard(part.html,part.plain,label+' 완료 · 네이버에서 Ctrl+V'))return;
    if(row.nextElementSibling?.classList.contains('photo-fallback'))row.nextElementSibling.remove();
    next=i+1;update()
   }catch{photoFallback(row,img,index)}
  });
  steps.push(button);
  if(img){
   const thumb=img.cloneNode();thumb.style.cssText='width:78px;height:58px;object-fit:contain';row.append(thumb);
   if(editor===body)btn(row,'웹 주소로 전환',async()=>{
    const url=prompt('이미 공개된 같은 사진의 HTTPS 주소');if(!photoAddress(url))return;
    const test=el('img');test.referrerPolicy='no-referrer';test.src=url;
    try{await test.decode();img.referrerPolicy='no-referrer';img.src=test.src;save();dialog.close();notify('웹 사진으로 전환했습니다. 본문을 다시 복사하세요.')}
    catch{notify('사진 주소를 확인하세요')}
   });
  }else row.append(el('span',part.plain.slice(0,60)||'표 또는 구분선'));
  panel.append(row)
 });
 update();
 panel.append(el('p','한 번에 복사하려면 이미 공개된 HTTPS 사진을 사용하세요. 표 안에 배치한 PC 사진은 여러 부분으로 나뉠 수 있습니다.'));
 if(parts.length===1&&parts[0].img)steps[0].click()
}
function reuseNaverPhotos(files,editor,plain){
 modal('네이버 사진과 본문 한 번에 복사');
 panel.append(el('p','네이버에 올린 사진이 있는 본문을 Ctrl+A, Ctrl+C로 복사하고 여기에 붙여넣으세요. 사진은 업로드가 끝난 뒤 복사하세요. 현재 글의 PC 원본은 바뀌지 않습니다.'));
 const output=el('section');
 pasteBox('네이버 사진이 있는 본문 붙여넣기',html=>{
  output.replaceChildren();
  const tmp=el('template');tmp.innerHTML=html;
  const sources=[...tmp.content.querySelectorAll('img')].map(n=>n.getAttribute('src')).filter(s=>photoAddress(s)&&/(^|\.)pstatic\.net$/i.test(new URL(s).hostname));
  if(!sources.length)throw Error('네이버에 업로드된 사진이 보이지 않습니다. 업로드가 끝난 본문을 복사하세요.');
  const maps=[];
  output.append(el('p','왼쪽의 PC 사진과 오른쪽의 네이버 사진이 같은지 확인하세요. 임시 주소가 만료되면 다시 연결해야 합니다.'));
  files.forEach((file,i)=>{
   const row=el('div'),choice=el('select'),local=file.cloneNode(),remote=el('img');
   choice.setAttribute('aria-label','PC 사진 '+(i+1)+' 연결');row.className='step';
   remote.referrerPolicy='no-referrer';local.style.cssText=remote.style.cssText='width:31%;height:95px;object-fit:contain';
   sources.forEach((s,j)=>choice.add(new Option('네이버 사진 '+(j+1),s,false,i===j)));
   choice.onchange=()=>remote.src=choice.value;
   choice.onchange();row.append(local,choice,remote);output.append(row);maps.push(remote)
  });
  btn(output,'사진 포함 전체 복사',async()=>{
   if(maps.some(n=>!n.complete||!n.naturalWidth))return notify('네이버 사진 로딩을 확인하세요');
   const tmp=el('template');tmp.innerHTML=exportHtml(editor);
   const targets=[...tmp.content.querySelectorAll('img[src^="data:"]')];
   if(targets.length!==maps.length)return notify('본문이 바뀌었습니다. 다시 복사하세요');
   targets.forEach((img,i)=>{img.src=maps[i].src;img.alt=''});
   if(await writeClipboard(tmp.innerHTML,plain,'사진 '+targets.length+'장 포함 복사 완료 · 네이버 본문에 Ctrl+V')){
    if(editor===body){files.forEach((file,i)=>file.dataset.upload=maps[i].src);storePost()}
   }
  }).className='green'
 });
 panel.append(output)
}
