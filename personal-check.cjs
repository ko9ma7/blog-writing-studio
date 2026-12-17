'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4500);p.setDefaultNavigationTimeout(30000);
  const act=(name,ctx=p)=>ctx.getByRole('button',{name,exact:true}).click();
  const dlg=p.locator('dialog'),body=p.locator('#body');
  const ready=()=>p.waitForSelector('body[data-ready=true]');
  const saved=()=>p.locator('#status').filter({hasText:'저장됨'}).waitFor({state:'attached'});
  const download=async name=>{
   const next=p.waitForEvent('download');await act(name,dlg);
   return JSON.parse(fs.readFileSync(await (await next).path(),'utf8'))
  };
  await p.goto(url);await ready();
  await act('내 도구');await act('오늘 날짜',dlg);await act('사진',dlg);
  if(process.env.SHOT)await p.screenshot({path:'outputs/tools.png'});
  await p.keyboard.press('Escape');assert.equal(await p.locator('#insert button').first().innerText(),'오늘 날짜');await act('오늘 날짜');
  assert.match(await body.innerText(),/\d{4}년 \d+월 \d+일/);
  await body.fill('사용자 서명');await body.press('Control+a');await act('내 도구');await act('현재 글 또는 선택 영역 저장');
  assert.equal(await p.innerText('#heading'),'선택 영역 저장');
  await p.getByLabel('템플릿 이름',{exact:true}).fill('내 서명');await act('저장하고 도구 모음에 고정');
  await saved();await p.reload();await ready();await body.fill('새 본문 ');await body.press('Control+End');
  await act('바로 삽입 · 내 서명');assert.match(await body.innerText(),/새 본문.*사용자 서명/s);
  await act('내 도구');await act('내 템플릿 열기');await act('내 서명');
  const own=await download('개인 양식 받기');assert.equal(own.name,'내 서명');
  await act('공용 양식 제안');
  const mail=dlg.locator('a.proposal-link'),link=await mail.getAttribute('href');
  assert.match(link,/^mailto:ko9ma7@naver.com\?/);
  const json=JSON.parse(new URL(link).searchParams.get('body'));
  assert.match(json.html,/사용자 서명/);assert.ok(!link.includes(encodeURIComponent('새 본문')));
  assert.deepEqual(await download('제안 파일 받기'),json);
  await p.keyboard.press('Escape');await act('내 글');const backup=await download('전체 백업');await p.keyboard.press('Escape');
  assert.ok(backup.mine[0].pinned);assert.deepEqual(backup.tools,['오늘 날짜','사진']);
  await act('제작자 및 사용 안내');assert.match(await dlg.innerText(),/KO9MA LAB/);await act('기능 제안하기');
  assert.equal(await mail.getAttribute('href'),null);
  await p.getByLabel('기능 이름').fill('사진 정렬');await p.getByLabel('제안 설명').fill('정렬'.repeat(500));
  assert.ok((await mail.getAttribute('href')).length<1700);assert.match(await dlg.innerText(),/직접 첨부/);
  await p.keyboard.press('Escape');
  await p.setViewportSize({width:360,height:740});await act('내 도구');await act('양식 파일 가져오기');
  const data={...own,name:'가져온 양식',html:'<p>내용 <a href="https://example.org/private">링크</a></p><img src="data:image/png;base64,AA==" onerror="alert(1)"><script>alert(1)</script>'};
  await p.setInputFiles('#personalFile',{name:'sample.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await act('내 템플릿에 추가');await act('가져온 양식');await act('공용 양식 제안');
  const stripped=await download('제안 파일 받기');
  assert.doesNotMatch(stripped.html,/private|base64|script|onerror/);
  assert.match(stripped.html,/\[사진\]/);
  assert.ok(await dlg.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
  if(process.env.SHOT)await p.screenshot({path:'outputs/proposal.png'});
  await p.keyboard.press('Escape');await act('가져온 양식');await act('삭제');await act('삭제 확인');
  await saved();await p.reload();await ready();assert.equal(await p.locator('[data-personal]').count(),3);
  const other=await browser.newPage();await other.goto(url);await other.waitForSelector('body[data-ready=true]');
  assert.equal(await other.locator('[data-personal]').count(),0);
  await other.setInputFiles('#restore',{name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  await other.waitForSelector('[data-personal]');assert.equal(await other.locator('[data-personal]').count(),3);
  assert.deepEqual(errors,[]);console.log('PASS pins, selection, reload, insert, private export, isolated profile, restore, proposal JSON, attachment fallback, mobile, delete, credit')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
