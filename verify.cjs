const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 const page=await browser.newPage({viewport:{width:1373,height:780}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(3500);
 await page.goto(process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href);
 const click=s=>page.locator(s).click();
 assert.equal(await page.locator('#list button').count(),34);
 await click('#tabs button:nth-child(2)');assert.equal(await page.locator('#list button').count(),39);
 await click('#list button:first-of-type');await click('dialog .green');
 assert.ok((await page.innerText('#body')).includes('['));
 await page.locator('#body').fill('');await click('[aria-label="AI 원고"]');
 await page.fill('textarea','# 예시 제목\n## 문단\n**강조**\n> 인용문\n---\n- 항목\n|가|나|\n<script>alert(1)</script>');
 await click('dialog .green');
 assert.equal(await page.inputValue('#title'),'예시 제목');
 console.log((await page.innerHTML('#body')).slice(0,550));
 for(const tag of ['strong','blockquote','hr','table','ul'])assert.ok(await page.locator('#body '+tag).count(),tag);
 await page.keyboard.press('Control+s');await page.reload();
 assert.equal(await page.inputValue('#title'),'예시 제목');
 await page.locator('#body').focus();await page.keyboard.press('Control+a');await page.keyboard.press('Control+b');
 page.on('dialog',d=>d.accept('저장 테스트'));
 await click('#saveTemplate');assert.equal(await page.locator('#list button').count(),1);
 await page.context().grantPermissions(['clipboard-read','clipboard-write']);
 await click('#copy');await page.locator('#toast').waitFor();
 const clip=await page.evaluate(async()=>{
  const [item]=await navigator.clipboard.read();
  return [await (await item.getType('text/html')).text(),await (await item.getType('text/plain')).text()]
 });
 assert.match(clip[0],/<table/);assert.match(clip[0],/24px/);assert.match(clip[1],/인용문/);
 await click('#copyTitle');await page.waitForFunction(async()=>await navigator.clipboard.readText()==='예시 제목',null,{timeout:2500});
 await click('#files');await page.getByText('새 글',{exact:true}).click();assert.equal(await page.inputValue('#title'),'');
 await click('#files');await page.getByText('예시 제목',{exact:true}).click();assert.equal(await page.inputValue('#title'),'예시 제목');
 await page.setViewportSize({width:360,height:740});await page.reload();
 assert.ok(await page.locator('aside').isHidden());
 await click('[aria-label="템플릿"]');assert.ok(await page.locator('aside').isVisible());
 await page.keyboard.press('Escape');assert.ok(await page.locator('aside').isHidden());
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

