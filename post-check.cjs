const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1373,height:830}});
 page.setDefaultTimeout(4500);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))});
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{value:{write:async data=>{window.lastCopy=await(await data[0].getType('text/html')).text()}}});
 });
 const ready=async()=>{
  await page.waitForSelector('body[data-ready="true"]');
  await page.locator('#status').filter({hasText:'저장됨'}).waitFor()
 };
 const click=name=>page.getByRole('button',{name,exact:true}).click();
 const image=page.locator('#body img');
 await page.goto(pathToFileURL(process.argv[2]).href);await ready();
 const title=await page.inputValue('#title');
 assert.ok(title);await image.waitFor();
 await page.evaluate(()=>document.fonts.ready);
 assert.equal(await image.evaluate(n=>n.naturalWidth),480);
 await image.click();await click('사진 편집');await click('1:1');await click('오른쪽 회전');
 await page.getByLabel('밝기',{exact:true}).fill('115');
 await page.getByLabel('필터',{exact:true}).selectOption({label:'흑백'});
 await page.getByLabel('사진 위 문구').fill('검증');await page.locator('canvas').click();
 await click('가운데');await click('완료');await click('저장');await ready();
 await page.reload();await ready();
 await image.evaluate(n=>n.decode());
 assert.deepEqual(await image.evaluate(n=>[n.naturalWidth,n.naturalHeight,n.dataset.align]),[160,160,'center']);
 await click('내 글');await click('새 글');assert.equal(await page.inputValue('#title'),'');
 await click('내 글');assert.equal(await page.locator('.shelf').count(),1);
 await click(title);await image.evaluate(n=>n.decode());
 assert.equal(await image.evaluate(n=>n.naturalWidth),160);
 await click('전체 복사');await click('Base64 포함 전체 복사');
 await page.waitForFunction(()=>window.lastCopy?.includes('data:image/png;base64,'));
 assert.ok(await page.evaluate(()=>window.lastCopy.includes('<table')&&window.lastCopy.includes('<blockquote>')));
 await page.locator('#close').click();await page.setViewportSize({width:360,height:750});await image.click();await click('사진 편집');
 assert.equal(await page.locator('dialog').evaluate(d=>d.scrollWidth<=d.clientWidth+1),true);
 assert.deepEqual(errors,[]);console.log('Pack → edit → save → reload → shelf → Base64 copy PASS');
 }catch(e){console.error(e);process.exitCode=1}finally{await browser.close()}
})()
