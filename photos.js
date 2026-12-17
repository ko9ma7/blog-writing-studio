'use strict';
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
function privatePhotos(html,plain){
 const files=[...body.querySelectorAll('img[src^="data:"]')];
 modal('PC 사진 '+files.length+'장 · 따로 복사 필요');
 panel.append(el('p','네이버는 글과 함께 붙인 PC 사진을 제외합니다. 본문을 먼저 붙인 뒤 [사진 1] 등의 표시를 선택하고 해당 사진을 붙여넣으세요. GIF는 한 프레임만 복사됩니다.'));
 btn(panel,'사진 위치가 표시된 본문 복사',()=>writeClipboard(html,plain,'본문 복사 완료 · 네이버에 붙여넣으세요')).className='green';
 files.forEach((img,i)=>{
  const row=el('div'),thumb=img.cloneNode();thumb.style.cssText='max-width:88px;max-height:64px;vertical-align:middle';row.append(thumb);
  btn(row,'사진 '+(i+1)+' 복사',async()=>{
   try{
    const png=(async()=>{
     await img.decode();
     const canvas=el('canvas');canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
     canvas.getContext('2d').drawImage(img,0,0);
     return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error()),'image/png'))
    })();
    await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);
    notify('사진 '+(i+1)+' 복사 완료 · 네이버에서 표시를 선택하고 Ctrl+V')
   }catch{notify('사진 복사 실패 · 네이버 사진 도구로 원본을 넣으세요')}
  });
  btn(row,'웹 주소로 전환',async()=>{
   const address=prompt('공개된 동일 사진의 HTTPS 주소');if(!photoAddress(address))return;
   const test=el('img');test.referrerPolicy='no-referrer';test.src=address;
   try{await test.decode();img.referrerPolicy='no-referrer';img.src=test.src;save();dialog.close();notify('웹 사진으로 변경했습니다. 본문을 다시 복사하세요.')}
   catch{notify('사진 주소를 확인하세요')}
  });
  panel.append(row)
 })
}
