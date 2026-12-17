const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1373,height:780}});
 // Keep the user's desktop clipboard untouched even for local QA.
 await page.addInitScript(()=>{
  let entries=[];
  Object.defineProperty(navigator,'clipboard',{value:{
   write:async items=>{for(const item of items)for(const type of item.types)await item.getType(type);entries=items},
   writeText:async text=>{entries=[new ClipboardItem({'text/plain':new Blob([text],{type:'text/plain'})})]},
   read:async()=>entries,readText:async()=>entries[0]?.types.includes('text/plain')?(await entries[0].getType('text/plain')).text():''
  }});
 });
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(3500);
 await page.goto(process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href);
 const click=s=>page.locator(s).click();
 const ready=()=>page.waitForSelector('body[data-ready="true"]');
 const stored=()=>page.locator('#status').filter({hasText:'저장됨'}).waitFor();
 await ready();
 assert.equal(await page.locator('#list button').count(),19);
 await click('[aria-label="템플릿"]');await click('#tabs button:nth-child(2)');assert.equal(await page.locator('#list button').count(),47);
 await click('#list button:first-of-type');await click('dialog .green');
 assert.ok((await page.innerText('#body')).includes('['));
 await page.locator('#body').fill('');await click('[aria-label="AI 원고"]');
 await page.fill('textarea','# 예시 제목\n## 문단\n**강조**\n> 인용문\n---\n- 항목\n|가|나|\n<script>alert(1)</script>');
 await click('dialog .green');
 assert.equal(await page.inputValue('#title'),'예시 제목');
 console.log((await page.innerHTML('#body')).slice(0,550));
 for(const tag of ['strong','blockquote','hr','table','ul'])assert.ok(await page.locator('#body '+tag).count(),tag);
 await page.keyboard.press('Control+s');await stored();await page.reload();await ready();
 assert.equal(await page.inputValue('#title'),'예시 제목');
 await page.locator('#body').focus();await page.keyboard.press('Control+a');await page.keyboard.press('Control+b');
 page.on('dialog',d=>d.accept('저장 테스트'));
 await click('[aria-label="템플릿"]');await click('#saveTemplate');await page.getByLabel('템플릿 이름',{exact:true}).fill('저장 테스트');await click('dialog .green');assert.equal(await page.locator('#list button').count(),1);
 await click('#copy');await page.locator('#toast').waitFor();
 const clip=await page.evaluate(async()=>{
  const [item]=await navigator.clipboard.read();
  return [await (await item.getType('text/html')).text(),await (await item.getType('text/plain')).text()]
 });
 assert.match(clip[0],/<table/);assert.match(clip[0],/24px/);assert.match(clip[1],/인용문/);
 assert.ok(clip[0].includes('• '));assert.equal(await page.locator('#body ul').count(),1);
 const listCopy=await page.evaluate(()=>{
  const box=document.createElement('div');
  box.innerHTML='<ol><li><s>A</s></li><li><span style="text-decoration:line-through">B</span></li></ol>';
  return exportHtml(box)
 });
 assert.match(listCopy,/1\. <strike>A/);assert.match(listCopy,/2\. <strike[^>]*>B/);
 await click('#copyTitle');await page.waitForFunction(async()=>await navigator.clipboard.readText()==='예시 제목',null,{timeout:2500});
 await click('#files');await page.getByText('새 글',{exact:true}).click();assert.equal(await page.inputValue('#title'),'');
 await click('#files');await page.getByText('예시 제목',{exact:true}).click();assert.equal(await page.inputValue('#title'),'예시 제목');
 await stored();await page.setViewportSize({width:360,height:740});await page.reload();await ready();
 assert.ok(await page.locator('aside').isHidden());
 await click('[aria-label="템플릿"]');assert.ok(await page.locator('aside').isVisible());
 await page.keyboard.press('Escape');assert.ok(await page.locator('aside').isHidden());
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),360);
 await click('[aria-label="원본 양식"]');
 const fixture='<span data-input-buffer="INPUT_BUFFER_DATA;test"></span><div class="se-component se-text se-l-default"><div class="se-drop-indicator"><div class="se-module-text"><p class="se-text-paragraph"><span class="__se-node se-fs24"><b>원본</b></span></p></div></div></div>';
 const paste=html=>page.locator('.pastebox').first().evaluate((box,value)=>{
  const data=new DataTransfer();data.setData('text/html',value);box.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,cancelable:true,bubbles:true}))
 },html);
 await paste(fixture);
 await page.fill('.fields input','변경 <안전>');
 const readHtml=()=>page.evaluate(async()=> (await (await navigator.clipboard.read())[0].getType('text/html')).text());
 await page.getByLabel('원본 양식 이름').fill('QA');
 await page.getByText('양식 저장',{exact:true}).click();
 await page.getByText('저장한 원본 1개',{exact:true}).waitFor();
 await page.getByText('호환 복사',{exact:true}).click();
 await page.locator('#heading').filter({hasText:'복사 완료'}).waitFor();
 const html=await readHtml();
 assert.doesNotMatch(html,/data-input-buffer/);assert.match(html,/24px/);assert.match(html,/<b>변경 &lt;안전&gt;<\/b>/);
 await page.locator('dialog').getByText('결과 비교',{exact:true}).click();
 await paste(fixture.replace('원본','변경 &lt;안전&gt;'));
 assert.match(await page.innerText('dialog'),/차이를 찾지 못했습니다/);
 await paste(fixture);
 assert.match(await page.innerText('dialog'),/차이 · 글자 순서/);
 await click('#close');
 await click('[aria-label="원본 양식"]');
 const photoFixture=fixture+'<div class="se-component se-image"><img class="se-image-resource" src="data:image/svg+xml;base64,PHN2Zy8+"></div>';
 await paste(photoFixture);
 await page.getByText('호환 복사',{exact:true}).click();
 await page.locator('#heading').filter({hasText:'웹 주소가 없습니다'}).waitFor();
 await page.locator('dialog input[type=url]').fill('https://example.org/photo.png');
 await page.evaluate(()=>{window.originalWrite=navigator.clipboard.write;navigator.clipboard.write=async()=>{throw Error('blocked')}});
 await page.evaluate(()=>window.addEventListener('copy',e=>window.copiedHtml=e.clipboardData.getData('text/html'),{once:true}));
 await page.getByText('호환 복사',{exact:true}).click();
 const repaired=await page.evaluate(()=>{navigator.clipboard.write=window.originalWrite;return window.copiedHtml});
 assert.ok(repaired.includes('https://example.org/photo.png')&&!repaired.includes('svg+xml'));
 await paste(photoFixture.replace('<img ','<img onerror="alert(1)" '));
 assert.match(await page.innerText('#heading'),/허용할 수 없는/);
 await click('#close');
 await page.setViewportSize({width:1373,height:800});
 await click('[aria-label="사진"]');
 await page.getByText('내 사진 선택').click();
 await page.setInputFiles('#photo','transfer-test.png');
 await page.waitForSelector('#body img');
 await click('#copy');await page.getByText('사진 1 복사',{exact:true}).click();
 await page.locator('#heading').filter({hasText:'사진 1 복사 완료'}).waitFor();
 assert.ok(await page.evaluate(async()=>(await navigator.clipboard.read())[0].types.includes('image/png')));
 const parts=await page.evaluate(()=>{
  const photo=document.querySelector('#body img').outerHTML;
  return splitForPaste('<p>앞</p>'+photo+'<p>가운데</p>'+photo+'<p>뒤</p>').map(p=>p.img?'사진':p.plain)
 });
 assert.deepEqual(parts,['앞','사진','가운데','사진','뒤']);
 await page.getByText('이미 네이버에 올린 사진으로 전체 복사').click();
 await page.route('https://blogfiles.pstatic.net/test-photo.png',r=>r.fulfill({path:'transfer-test.png',contentType:'image/png'}));
 await paste('<img src="https://blogfiles.pstatic.net/test-photo.png">');
 await page.waitForFunction(()=>document.querySelector('.step img:last-child')?.naturalWidth===480,null,{timeout:3000});
 await page.getByText('사진 포함 전체 복사',{exact:true}).click();
 await page.locator('#heading').filter({hasText:'포함 복사 완료'}).waitFor();
 const linked=await page.evaluate(async()=>await (await (await navigator.clipboard.read())[0].getType('text/html')).text());
 assert.match(linked,/blogfiles\.pstatic\.net\/test-photo.png/);
 assert.doesNotMatch(linked,/data:image|\[사진 1\]/);
 await click('#close');
 await click('[aria-label="템플릿"]');
 await click('#tabs button:nth-child(3)');assert.equal(await page.locator('#list button').count(),34);await click('#list button:first-of-type');
 assert.equal(await page.locator('.paper').evaluate(n=>[...n.childNodes].filter(x=>x.nodeType===3).length),0);
 assert.equal(await page.locator('.paper h2').first().evaluate(n=>getComputedStyle(n).fontSize),'24px');
 if(page.url().startsWith('https:')){
  await page.getByText('사진 포함 예시').click();
  await page.waitForFunction(()=>document.querySelector('.paper img')?.naturalWidth===480);
  await page.getByText('양식 복사',{exact:true}).click();
  await page.locator('#heading').filter({hasText:'양식을 복사했습니다'}).waitFor();
  const data=await page.evaluate(async()=>await (await (await navigator.clipboard.read())[0].getType('text/html')).text());
  assert.match(data,/<p>\[제품을 구입하거나 제공받은 경위\]<\/p><img [^>]*transfer-test.png[^>]*><p>\[기존 제품.*<blockquote>.*<\/blockquote>/s)
 }
 assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
