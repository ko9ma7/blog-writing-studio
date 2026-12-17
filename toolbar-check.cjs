const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch();
 try{
  const ctx=await browser.newContext();
  await ctx.grantPermissions(['clipboard-write','clipboard-read']);
  const page=await ctx.newPage(),other=await ctx.newPage();
  page.setDefaultTimeout(3500);
  await page.goto(require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href);
  await page.waitForSelector('body[data-ready=true]');
  await other.setContent('<article contenteditable></article>');
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  const body=page.locator('#body');
  const start=async name=>{await page.bringToFront();await body.fill('');await body.click();await click(name)};
  const paste=async()=>{
   const previous=await page.evaluate(()=>navigator.clipboard.readText());
   await click('전체 복사');
   await page.waitForFunction(async old=>(await navigator.clipboard.readText())!==old,previous);
   await other.bringToFront();
   const result=other.locator('article');await result.fill('');await result.press('Control+v');return result
  };
  for(const name of ['MYBOX','동영상','파일','장소']){
   await start(name);
   await page.locator('dialog input').first().fill(name+' 확인');
   await page.locator('dialog input').last().fill('https://example.org/demo');
   await click('삽입');
   const link=(await paste()).locator('a');
   assert.equal(await link.innerText(),name+' 확인');
   assert.equal(await link.getAttribute('href'),'https://example.org/demo')
  }
  for(const [name,symbol] of [['스티커','😊'],['특수문자','★']]){
   await start(name);await click(symbol);
   assert.ok((await (await paste()).innerText()).includes(symbol))
  }
  await start('수식');await page.getByLabel('수식 입력').fill('E = mc²');await click('수식 삽입');
  assert.match(await (await paste()).innerText(),/E = mc²/);
  await start('일정');await page.getByLabel('일정 이름').fill('독서 모임');await page.getByLabel('시작',{exact:true}).fill('2026-12-21T11:30');await click('일정 표 삽입');
  assert.match(await (await paste()).locator('table').innerText(),/독서 모임.*11:30/s);
  console.log('PASS links x4, emoji, symbol, formula text, schedule table')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
