'use strict';
// Only locally registered actions can run. Imported templates contain data, never handlers.
function savedTools(names){
 return [...new Set(Array.isArray(names)?names:[])].filter(name=>icons.some(([label])=>label===name&&name!=='내 도구'))
}
function drawShortcuts(){
 const bar=$('#insert');
 bar.querySelectorAll('[data-snippet]').forEach(b=>b.remove());
 const buttons=new Map([...bar.children].map(b=>[b.title,b]));
 const pinned=savedTools(state.tools);
 for(const name of pinned){
  const b=buttons.get(name);b.dataset.personal='true';bar.append(b)
 }
 for(const t of state.mine.filter(t=>t.pinned)){
  const b=btn(bar,t.name,()=>insert(clean(t.html)),'바로 삽입 · '+t.name);
  b.dataset.personal='true';b.dataset.snippet='true';
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const shape=document.createElementNS(svg.namespaceURI,'path');shape.setAttribute('d','M4 3h16v18l-8-5-8 5z');
  svg.append(shape);b.prepend(svg)
 }
 for(const [name] of icons){
  if(pinned.includes(name))continue;
  const b=buttons.get(name);delete b.dataset.personal;bar.append(b)
 }
}
function toggleTemplate(t){
 t.pinned=!t.pinned;save();drawShortcuts();dialog.close();$('#insert').scrollLeft=0
}
function personalTools(){
 modal('내 도구');
 panel.append(el('p','자주 쓰는 기능을 선택하면 도구 모음 맨 앞에 고정됩니다. 이 브라우저의 현재 작업실에만 저장됩니다.'));
 const grid=el('div');grid.className='tool-picks';panel.append(grid);
 for(const [label] of icons){
  if(label==='내 도구')continue;
  const button=btn(grid,label,()=>{
   state.tools=state.tools.includes(label)?state.tools.filter(n=>n!==label):[...state.tools,label];
   button.setAttribute('aria-pressed',String(state.tools.includes(label)));
   drawShortcuts();save();$('#insert').scrollLeft=0
  });
  button.setAttribute('aria-pressed',String(state.tools.includes(label)))
 }
 panel.append(el('h3','내 템플릿'),el('p','자주 쓰는 문단·표·서명을 선택해 저장하면 클릭 한 번으로 다시 넣을 수 있습니다.'));
 btn(panel,'현재 글 또는 선택 영역 저장',savePersonal);
 btn(panel,'내 템플릿 열기',()=>{dialog.close();side.hidden=false;$('#tabs').lastElementChild.click()});
 btn(panel,'양식 파일 가져오기',()=>$('#personalFile').click());
 for(const t of state.mine.filter(t=>t.pinned))btn(panel,t.name+' 고정 해제',()=>toggleTemplate(t));
 panel.append(el('h3','공용 기능 제안'),el('p','개인 설정은 자동 공유되지 않습니다. 공용으로 추가하고 싶은 기능이나 양식만 제작자에게 제안하세요.'));
 btn(panel,'기능 제안하기',()=>proposal());
 btn(panel,'제작자 및 사용 안내',credits)
}
function credits(){
 modal('글 작업실 · 제작자 및 사용 안내');
 panel.append(el('h3','만든이  KO9MA LAB (ko9ma7)'),el('p','자유롭게 사용·수정·재배포할 수 있습니다. 수정하거나 공유할 때 원제작자 크레딧을 지우지 말아 주세요. 이 요청은 사용 허가의 조건이 아닙니다. 작성한 글에는 크레딧이 들어가지 않습니다.'),el('p','네이버 공식 서비스가 아닙니다. 개인 설정은 현재 브라우저에 저장됩니다. 기기를 바꾸기 전에 내 글에서 전체 백업을 받으세요.'),el('p','공용 추가 제안 · ko9ma7@naver.com'));
 btn(panel,'기능 제안하기',()=>proposal());
 const guide=el('a','사용·설치·확장 설명서 ↗');guide.href='https://github.com/ko9ma7/blog-writing-studio/blob/main/GUIDE.md';guide.target='_blank';guide.rel='noopener noreferrer';panel.append(guide)
}
function savePersonal(){
 const selection=range&&!range.collapsed&&body.contains(range.commonAncestorContainer);
 const box=el('div');if(selection)box.append(range.cloneContents());
 const html=clean(selection?box.innerHTML:body.innerHTML);
 if(!html.trim())return notify('저장할 내용을 작성하세요');
 modal(selection?'선택 영역 저장':'글 템플릿 저장');
 const name=el('input');name.setAttribute('aria-label','템플릿 이름');name.placeholder='템플릿 이름';name.maxLength=80;
 name.value=selection?'':title.value.slice(0,80);panel.append(name);
 const warning=el('p','현재 작업실의 내 템플릿에만 저장합니다.');panel.append(warning);
 function commit(pinned){
  const value=name.value.trim();
  if(!value||state.mine.some(t=>t.name===value)){warning.textContent='중복되지 않는 이름을 입력하세요.';name.focus();return}
  state.mine.unshift({name:value,title:selection?'':title.value,html,pinned});
  save();drawShortcuts();dialog.close();side.hidden=false;$('#tabs').lastElementChild.click();$('#insert').scrollLeft=0
 }
 btn(panel,'내 템플릿에 저장',()=>commit(false)).className='green';
 btn(panel,'저장하고 도구 모음에 고정',()=>commit(true));
 name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();commit(false)}};name.focus()
}
function downloadItem(data,name){
 const link=el('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 link.download=name+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
function templateControls(t){
 btn(panel,t.pinned?'도구 모음에서 해제':'도구 모음에 고정',()=>toggleTemplate(t));
 btn(panel,'개인 양식 받기',()=>downloadItem({format:'studio-template/1',name:t.name,title:t.title,html:clean(t.html)},'personal-template'));
 btn(panel,'공용 양식 제안',()=>proposal(t));
 btn(panel,'삭제',()=>{
  modal('내 템플릿 삭제');panel.append(el('p',t.name+' 양식을 삭제할까요? 작성한 글은 유지됩니다.'));
  btn(panel,'취소',()=>dialog.close());
  btn(panel,'삭제 확인',()=>{state.mine=state.mine.filter(item=>item!==t);save();drawShortcuts();render();dialog.close()})
 })
}
function proposal(t){
 modal(t?'공용 양식 제안':'공용 기능 제안');
 const template=!!t,kind=template?'양식':'기능';
 const name=el('input');name.placeholder=kind+' 이름';name.setAttribute('aria-label',name.placeholder);name.maxLength=80;name.value=t?.name||'';
 const note=el('textarea');note.placeholder='필요한 상황과 원하는 동작을 적어 주세요.';note.setAttribute('aria-label','제안 설명');note.maxLength=1500;note.style.height='100px';
 panel.append(el('p','받는 사람 · ko9ma7@naver.com'),name,note);
 let html='';
 if(template){
  const tmp=el('template');tmp.innerHTML=clean(t.html);
  tmp.content.querySelectorAll('img').forEach(img=>img.replaceWith('[사진]'));
  tmp.content.querySelectorAll('a').forEach(a=>a.replaceWith(...a.childNodes));
  html=tmp.innerHTML;
  panel.append(el('p','선택한 양식의 글과 서식이 포함됩니다. 사진 파일과 링크 대상은 제외했습니다. 이름, 연락처, 본문 속 주소 등 공개하면 안 되는 정보가 없는지 확인하세요.'))
 }
 const preview=el('textarea');preview.readOnly=true;preview.setAttribute('aria-label','제안 데이터 미리보기');preview.style.height='140px';
 const info=el('p'),mail=el('a','메일 작성하기 ↗');mail.className='proposal-link';
 const data=()=>({format:'studio-proposal/1',kind,name:name.value.trim(),note:note.value.trim(),...(template?{html}:{})});
 const download=btn(panel,'제안 파일 받기',()=>downloadItem(data(),'studio-proposal'));
 panel.append(mail,info,preview,el('small','직접 보내기 전에는 전송되지 않습니다. 검토 후 공용 버전 반영 여부를 결정합니다.'));
 function update(){
  const value=data(),json=JSON.stringify(value,null,2);preview.value=json;
  const prefix='mailto:ko9ma7@naver.com?subject='+encodeURIComponent('[글 작업실] '+kind+' 제안 · '+value.name)+'&body=';
  const long=(prefix+encodeURIComponent(json)).length>1700;
  download.disabled=!value.name||(!template&&!value.note);
  if(download.disabled)mail.removeAttribute('href');
  else mail.href=prefix+encodeURIComponent(long?'첨부한 studio-proposal.json을 검토해 주세요.':json);
  info.textContent=download.disabled?'이름과 필요한 설명을 입력하세요.':long?'제안 파일 받기 후 메일에 JSON을 직접 첨부하세요.':'메일 본문에 아래 데이터가 들어갑니다. 메일 앱이 없으면 파일을 받아 직접 첨부하세요.'
 }
 name.oninput=note.oninput=update;update();(template?note:name).focus()
}
function setupPersonal(){
 $('#credits').onclick=credits;
 $('#personalFile').onchange=async e=>{
  const input=e.target,file=input.files[0];input.value='';if(!file)return;
  try{
   const item=JSON.parse((await file.text()).replace(/^\uFEFF/,''));
   if(!(item.format==='studio-template/1'||(item.format==='studio-proposal/1'&&item.kind==='양식'))||typeof item.name!=='string'||!item.name.trim()||typeof item.html!=='string')throw Error();
   const html=clean(item.html);if(!html.trim())throw Error();
   modal('양식 가져오기');
   const name=el('input');name.value=item.name.trim().slice(0,80);name.maxLength=80;name.setAttribute('aria-label','가져올 이름');panel.append(name);
   const summary=el('p','이름을 확인하세요. 열 때 외부 사진 주소에 접속할 수 있습니다.');panel.append(summary);
   btn(panel,'내 템플릿에 추가',()=>{
    if(!name.value.trim()||state.mine.some(t=>t.name===name.value.trim())){summary.textContent='중복되지 않는 이름을 입력하세요.';return}
    state.mine.unshift({name:name.value.trim(),title:typeof item.title==='string'?item.title:'',html});
    save();dialog.close();side.hidden=false;$('#tabs').lastElementChild.click()
   })
  }catch{notify('개인 양식 또는 양식 제안 JSON을 선택하세요.')}
 }
}
