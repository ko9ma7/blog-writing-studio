'use strict';
// Keep the previous localStorage record intact for migration and recovery.
const workspace=new URLSearchParams(location.search).get('studio');
const vaultKey=document.querySelector('#embedded-draft')?.dataset.key||(['demo','assistant','original'].includes(workspace)?workspace:'workspace');
let db,version=0,ready=false,pending=0,scheduled=0,blocked=false;
const openVault=()=>new Promise((resolve,reject)=>{
 const request=indexedDB.open('writing-studio',1);
 request.onupgradeneeded=()=>request.result.createObjectStore('workspaces');
 request.onerror=()=>reject(request.error);
 request.onsuccess=()=>resolve(request.result)
});
function showFailure(message){
 failed=true;
 $('#status').textContent='저장 실패';$('#warn').textContent=message;
 notify(message)
}
async function startVault(){
 document.body.inert=true;
 try{
  db=await openVault();
  const record=await new Promise((resolve,reject)=>{
   const q=db.transaction('workspaces').objectStore('workspaces').get(vaultKey);
   q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)
  });
  const embedded=document.querySelector('#embedded-draft');
  const data=record?.data||(embedded?{active:JSON.parse(embedded.textContent)}:
   vaultKey==='demo'?{active:designs[0]}:vaultKey!=='workspace'?{}:JSON.parse(localStorage.getItem('writing-v1')||'{}'));
  const names={demo:' 양식 연습',assistant:' AI 원고함',original:' 원본 편집'};
  if(names[vaultKey])$('header b').lastChild.textContent=names[vaultKey];
  version=record?.version||0;
  state={drafts:data.drafts||[],mine:data.mine||[],originals:data.originals||[],tools:savedTools(data.tools)};
  drawShortcuts();
  load(data.active);
  ready=true;render();save();
  if(embedded&&!record)storePost();
  if(location.hash.startsWith('#post/')){
   const post=state.drafts.find(d=>d.id===location.hash.slice(6));
   if(post){if(post.id!==activeId&&archive())load(post)}else notify('이 브라우저에서 해당 원고를 찾지 못했습니다.')
  }
 }catch{
  blocked=true;showFailure('저장소를 열 수 없습니다. 현재 글을 파일로 내보내세요.')
 }finally{document.body.inert=false;document.body.dataset.ready='true'}
}
function persist(){
 if(!ready||blocked)return;
 const active=current();
 // Keep the shelf copy of a saved draft current between explicit file downloads.
 const draft=active.id&&state.drafts.find(d=>d.id===active.id);
 if(draft&&(draft.title!==active.title||draft.html!==active.html)){
  Object.assign(draft,active,{updated:Date.now()})
 }
 const value={...state,active};
 const signature=JSON.stringify(value);
 if(signature===saved&&!failed){
  if(!pending&&!scheduled)$('#status').textContent='이 기기에 저장됨';
  return
 }
 saved=signature;pending++;$('#status').textContent='저장 중…';
 const tx=db.transaction('workspaces','readwrite');
 const shelf=tx.objectStore('workspaces'),request=shelf.get(vaultKey);
 let next;
 request.onsuccess=()=>{
  if((request.result?.version||0)!==version){blocked=true;tx.abort();return}
  next=version+1;
  shelf.put({version:next,data:JSON.parse(signature)},vaultKey)
 };
 tx.oncomplete=()=>{
  version=next;pending--;
  if(!pending&&!scheduled){failed=false;$('#status').textContent='이 기기에 저장됨'}
 };
 tx.onabort=()=>{
  pending--;saved='';
  showFailure(blocked?'다른 탭에서 변경됨 · 내 글에서 현재 원고를 내보내세요':'저장 실패 · 내 글에서 전체 백업을 받으세요')
 }
}
function scheduleSave(){
 clearTimeout(scheduled);
 scheduled=setTimeout(()=>{scheduled=0;save()},250);
 $('#status').textContent='저장 중…'
}
function flush(){
 if(scheduled){clearTimeout(scheduled);scheduled=0;save()}
}
window.addEventListener('beforeunload',e=>{
 flush();
 if(failed||pending||exporting){e.preventDefault();e.returnValue=true}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
// Keep web URLs for rich paste, but use a local still image when reopening the file.
async function snapshotPhoto(url){
 const img=new Image();
 img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';
 let timer;
 try{
  img.src=url;
  await Promise.race([img.decode(),new Promise((_,reject)=>{timer=setTimeout(reject,9000)})]);
  const canvas=el('canvas');
  canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
  canvas.getContext('2d').drawImage(img,0,0);
  const data=canvas.toDataURL('image/png');
  if(!data.startsWith('data:image/png;base64,'))throw Error('이미지 변환 실패');
  return data
 }finally{clearTimeout(timer);img.removeAttribute('src')}
}
let exporting=false;
async function exportPost(post){
 if(exporting)return notify('앞서 요청한 원고 파일을 준비 중입니다.');
 exporting=true;$('#savePost').disabled=true;
 try{
  const tmp=el('template');tmp.innerHTML=clean(post.html);
  const images=[...tmp.content.querySelectorAll('img')];
  const urls=new Map();
  for(const img of images){
   const url=img.getAttribute('src');
   if(!photoAddress(url))continue;
   if(!urls.has(url))urls.set(url,[]);
   urls.get(url).push(img)
  }
  let missed=0;
  const queue=[...urls];
  if(queue.length){
   notify('웹 사진을 파일에 담고 있습니다. 잠시만 기다려 주세요.');
   async function worker(){
    while(queue.length){
     const [url,group]=queue.shift();
     try{
      const data=await snapshotPhoto(url);
      for(const img of group){img.dataset.webSrc=url;img.src=data}
     }catch{missed+=group.length}
    }
   }
   await Promise.all(Array.from({length:Math.min(3,queue.length)},worker))
  }
  const name=(post.title.trim()||'원고').replace(/[\\/:*?"<>|]/g,'_').slice(0,72);
  downloadItem({format:'writing-studio/1',title:post.title,html:tmp.innerHTML},name+'.writing');
  const samples=tmp.content.querySelectorAll('[data-art][data-slot]:empty').length;
  const report='원고 다운로드 요청 · 사진 '+(images.length-missed)+'장 포함'+(samples?' · 예시 '+samples+'장은 양식으로 복원':'')+(missed?' · 외부 접근 제한 등으로 '+missed+'장은 주소만 저장':'');
  notify(report);
  if(missed){
   modal('일부 사진은 주소만 저장됐습니다');
   panel.append(el('p',report),el('p','주소가 만료되면 해당 사진이 보이지 않을 수 있습니다. 아래 사진을 PC 파일로 교체한 뒤 다시 저장하세요.'));
   images.forEach((img,i)=>{if(photoAddress(img.getAttribute('src')))panel.append(el('p',(i+1)+'번째 사진 · '+(img.alt||'설명 없음')))})
  }
 }catch{notify('파일 생성 실패 · 원고 크기와 저장 공간을 확인한 뒤 다시 시도하세요.')}
 finally{exporting=false;$('#savePost').disabled=false}
}
function saveAndDownload(){
 if(!title.value.trim()&&!body.textContent.trim()&&!body.querySelector('img,hr,table,[data-slot]'))return notify('제목이나 본문을 입력하세요');
 if(ready&&!blocked)storePost();
 return exportPost(current())
}
function storePost(){
 if(!ready||blocked)return notify('저장 상태를 확인하고 파일로 내보내세요');
 if(!title.value.trim()&&!body.textContent.trim()&&!body.querySelector('img,hr,table'))return notify('제목이나 본문을 입력하세요');
 flush();
 activeId=activeId||crypto.randomUUID();
 const doc={...current(),updated:Date.now()};
 state.drafts=state.drafts.filter(d=>d.id!==activeId);
 state.drafts.unshift(doc);save();
 if(!pending&&!failed)notify('저장된 글입니다')
}
function openPost(doc){
 if(!archive())return;
 load(doc);dialog.close();side.hidden=true
}
function drawShelf(){
 flush();
 modal('내 글');
 btn(panel,'새 글',()=>{if(archive()){load();dialog.close();title.focus()}});
 btn(panel,'현재 글 저장',()=>{dialog.close();saveAndDownload()});
 btn(panel,'원고 파일 받기',()=>exportPost(current()));
 btn(panel,'원고 열기',()=>$('#importPost').click());
 btn(panel,'전체 백업',backup);btn(panel,'백업 가져오기',()=>$('#restore').click());
 const guide=el('a','AI 작성 스킬 설치 안내');
 guide.href='https://github.com/ko9ma7/blog-writing-studio/blob/main/INSTALL.md';
 guide.target='_blank';guide.rel='noopener noreferrer';panel.append(guide);
 const search=el('input');search.placeholder='제목으로 찾기';search.setAttribute('aria-label',search.placeholder);
 const rows=el('section');panel.append(search,rows);
 function refresh(){
  rows.replaceChildren();
  const docs=state.drafts.filter(d=>d.title.toLowerCase().includes(search.value.trim().toLowerCase()));
  rows.append(el('h3','저장한 글 '+docs.length+'개'));
  docs.forEach((doc,i)=>{
   const row=el('div');row.className='shelf';rows.append(row);
   btn(row,doc.title||'제목 없음 '+(docs.length-i),()=>openPost(doc));
   btn(row,'전체 복사',()=>copyPost(doc));
   btn(row,'파일',()=>exportPost(doc));
   if(doc.id&&location.protocol==='https:'){
    const link=el('a','바로가기');link.href='#post/'+doc.id;
    link.onclick=e=>{e.preventDefault();openPost(doc);history.replaceState(null,'',link.href)};
    row.append(link)
   }
   btn(row,'삭제',()=>{if(confirm('보관본을 삭제할까요?')){state.drafts.splice(state.drafts.indexOf(doc),1);if(activeId===doc.id)activeId=null;save();refresh()}});
   const orig=el('template');orig.innerHTML=doc.html;
   row.append(el('small',(doc.updated?new Date(doc.updated).toLocaleString('ko-KR')+' · ':'')+'사진 '+orig.content.querySelectorAll('img').length+'장 · '+orig.content.textContent.trim().length+'자'))
  })
 }
 search.oninput=refresh;refresh()
}
async function copyPost(doc){
 const box=el('div');box.innerHTML=clean(doc.html);
 box.className='paper';box.style.cssText='position:fixed;left:-10000px;width:886px;pointer-events:none';
 panel.append(box);
 const plain=box.innerText;
 box.remove();
 if(box.querySelector(localImage))return privatePhotos(exportHtml(box),box,plain);
 await writeClipboard(exportHtml(box),plain,'저장한 본문을 복사했습니다')
}
function installVault(){
 $('#savePost').onclick=saveAndDownload;
 $('#loadPost').onclick=()=>$('#importPost').click();
 $('#files').onclick=drawShelf;
 $('#importPost').onchange=async e=>{
  try{
   const data=JSON.parse(await e.target.files[0].text());
   if(data.format!=='writing-studio/1'||typeof data.html!=='string'||typeof data.title!=='string')throw Error();
   const post={title:data.title,html:clean(data.html)};
   if(!archive())return;
   load(post);storePost();dialog.close();side.hidden=true;
   notify('원고를 불러왔습니다 · 사진 '+body.querySelectorAll('img').length+'장')
  }catch{notify('글 작업실 원고 파일을 선택하세요')}finally{e.target.value=''}
 };
 startVault()
}
