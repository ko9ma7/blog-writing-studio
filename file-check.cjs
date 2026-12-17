'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const app=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
const path='https://studio-image.example/cover.png';
const image=fs.readFileSync('transfer-test.png');
const errors=[];
(async()=>{
 const browser=await chromium.launch();
 try{
  async function open(ctx){
   const p=await ctx.newPage();p.setDefaultTimeout(6000);p.setDefaultNavigationTimeout(30000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(app);await p.waitForSelector('body[data-ready=true]');
   return p
  }
  const saved=async p=>p.locator('#status').filter({hasText:'이 기기에 저장됨'}).waitFor({state:'attached'});
  const button=(p,name)=>p.getByRole('button',{name,exact:true}).click();
  async function load(p,data){
   const pick=p.waitForEvent('filechooser');await button(p,'불러오기');
   await (await pick).setFiles({name:'reopen.writing.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
   await p.locator('#toast').filter({hasText:'불러왔습니다'}).waitFor();await saved(p)
  }
  async function get(p,action){
   const next=p.waitForEvent('download');await action();
   const file=await next;assert.ok(file.suggestedFilename().endsWith('.writing.json'));
   return JSON.parse(fs.readFileSync(await file.path(),'utf8'))
  }
  const one=await browser.newContext();
  await one.route(path,r=>r.fulfill({body:image,contentType:'image/png',headers:{'Access-Control-Allow-Origin':'*'}}));
  let p=await open(one);
  let downloads=0;p.on('download',()=>downloads++);
  await button(p,'AI 원고');
  await p.fill('dialog textarea','# 보관 확인\n## 첫 문단\n**본문**\n![표지]('+path+')\n> 인용문\n|표|결과|\n끝');
  await button(p,'원고 넣기');await saved(p);
  await p.locator('#body img').evaluate(i=>i.decode());
  assert.equal(downloads,0);
  await p.close();p=await open(one);
  assert.equal(await p.inputValue('#title'),'보관 확인');
  const web=await get(p,()=>button(p,'저장'));
  assert.match(web.html,/src="data:image\/png;base64,/);assert.ok(web.html.includes('data-web-src="'+path+'"'));
  await p.locator('#body').press('Control+End');
  await button(p,'사진');await button(p,'내 사진 선택');await p.setInputFiles('#photo','transfer-test.png');
  await p.locator('#body img').nth(1).waitFor();
  const mixed=await get(p,()=>p.keyboard.press('Control+s'));
  assert.equal(mixed.html.split('src="data:image/png;base64,').length-1,2);
  await one.close();
  const two=await browser.newContext();
  await two.grantPermissions(['clipboard-read','clipboard-write']);
  await two.route('https://studio-image.example/**',r=>r.abort());
  let q=await open(two);
  await load(q,web);
  assert.equal(await q.locator('#body img').evaluate(async i=>{await i.decode();return i.naturalWidth}),480);
  await button(q,'전체 복사');
  await q.locator('#toast').filter({hasText:'웹 사진'}).waitFor();
  const clip=await q.evaluate(async()=> (await (await navigator.clipboard.read())[0].getType('text/html')).text());
  assert.ok(clip.includes(path)&&!clip.includes('base64')&&!clip.includes('data-web-src'));
  await q.fill('#title','자동 저장된 수정본');
  await saved(q);
  await q.close();
  const again=await open(two);
  await button(again,'내 글');
  await again.getByRole('button',{name:'자동 저장된 수정본',exact:true}).waitFor();
  await button(again,'자동 저장된 수정본');
  await again.locator('#body img').click();await button(again,'사진 편집');await button(again,'1:1');await button(again,'완료');
  const cropped=await get(again,()=>button(again,'저장'));
  assert.doesNotMatch(cropped.html,/data-web-src/);
  assert.match(cropped.html,/data:image/);
  await again.close();
  q=await open(two);
  await load(q,mixed);
  await q.reload();await q.waitForSelector('body[data-ready=true]');
  assert.deepEqual(await q.locator('#body img').evaluateAll(es=>Promise.all(es.map(async i=>{await i.decode();return i.naturalWidth}))),[480,480]);
  assert.equal(await q.locator('#body blockquote,#body table,#body strong').count(),3);
  await button(q,'전체 복사');await q.locator('dialog').getByText('사진 1 복사',{exact:true}).waitFor();await button(q,'닫기');
  await load(q,{format:'writing-studio/1',title:'과거 원고',html:'<p>웹 주소만 저장</p><img src="'+path+'">'});
  const missing=await get(q,()=>button(q,'저장'));
  assert.ok(missing.html.includes(path));
  await q.locator('#heading').filter({hasText:'주소만 저장'}).waitFor();await button(q,'닫기');
  for(const width of [320,360,390,412,500,1366]){
   await q.setViewportSize({width,height:750});
   assert.ok(await q.evaluate(()=>document.querySelector('header').scrollWidth<=innerWidth),'header '+width);
   if(process.env.SHOT&&(width===360||width===1366))await q.screenshot({path:'outputs/header'+width+'.png',clip:{x:0,y:0,width,height:55}})
  }
  assert.deepEqual(errors,[]);
  console.log('PASS autosave, close/reopen, download, Ctrl+S, clean profile, offline photos, HTTPS copy, mixed photos, old file, blocked host warning, mobile')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
