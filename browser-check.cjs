const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fs=require('node:fs');
const url=process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href;
const issues=[];
const report=(name,pass,detail)=>{console.log(pass?'PASS':'FAIL',name,pass?'':JSON.stringify(detail));if(!pass)issues.push(name)};
(async()=>{
 // The default Playwright headless shell uses its own in-memory clipboard.
 const browser=await chromium.launch({headless:true});
 try{
 const ctx=await browser.newContext({viewport:{width:1373,height:820},locale:'ko-KR'});
 if(!process.env.DENY_CLIP)await ctx.grantPermissions(['clipboard-write']);
 const page=await ctx.newPage(),sink=await ctx.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4500);
 await sink.setContent('<main contenteditable="true" style="width:886px;margin:auto;font:15px/1.8 sans-serif"></main><textarea></textarea>');
 const target=sink.locator('main');
 const locator=s=>page.locator(s),click=s=>locator(s).click();
 const button=(name,root=page)=>root.getByRole('button',{name,exact:true}).click();
 const ready=async()=>{await page.waitForSelector('body[data-ready=true]');await page.locator('#status').filter({hasText:'저장됨'}).waitFor()};
 const paste=async()=>{
  await sink.bringToFront();
  await target.evaluate(n=>n.replaceWith(n.cloneNode(false)));
  await target.press('Control+v');
  const data=await target.evaluate(async n=>{
   const images=[...n.querySelectorAll('img')];
   await Promise.allSettled(images.map(i=>i.decode()));
   return {text:n.innerText.trim(),imgs:images.map(i=>[i.src.slice(0,13),i.naturalWidth,i.naturalHeight]),quote:n.querySelectorAll('blockquote').length,table:n.querySelectorAll('table').length,lines:n.querySelectorAll('hr').length}
  });await page.bringToFront();return data
 };
 const send=async()=>{
  await click('#copy');await page.getByText(/복사 완료|본문을 복사했습니다|본문과 웹 사진을 복사했습니다/).first().waitFor();return paste()
 };
 await page.bringToFront();await page.goto(url);await ready();console.log('Chromium',browser.version());
 await button('AI 원고');await page.fill('textarea','# 브라우저 점검\n## 첫 문단\n**굵은 문구**\n> 읽어 볼 문장\n---\n|항목|값|\n|A|B|\n끝 문장');
 await button('원고 넣기');await click('#savePost');await ready();
 let r=await send();report('formatted transfer',r.quote===1&&r.table===1&&r.lines===1&&r.text.includes('끝 문장'),r);
 await click('#copyTitle');await page.getByText('제목을 복사했습니다',{exact:true}).waitFor();
 r=await paste();report('title',r.text==='브라우저 점검',r.text);
 await locator('#body').press('Control+End');await button('사진');await button('내 사진 선택');
 await page.setInputFiles('#photo','transfer-test.png');await page.waitForSelector('#body img');
 await locator('#body img').click();await button('사진 편집');await button('1:1');await button('완료');await click('#savePost');await ready();
 await page.reload();await ready();
 r=await send();report('edited image plus text',r.imgs[0]?.[1]===160&&r.imgs[0]?.[2]===160&&r.text.includes('끝 문장'),r);
 await button('사진 1 복사');await page.locator('#heading').filter({hasText:/사진 1 복사 완료|실패/}).waitFor();const photoStatus=await page.innerText('#heading');
 if(process.env.DENY_CLIP){
  report('blocked PNG warning',photoStatus.includes('이전 내용'),photoStatus);
  const download=page.waitForEvent('download');await button('사진 1 PNG 받기');
  const bytes=fs.readFileSync(await (await download).path());
  report('fallback PNG',bytes.toString('ascii',1,4)==='PNG'&&bytes.readUInt32BE(16)===160&&bytes.readUInt32BE(20)===160)
 }else{
  report('PNG copy result',photoStatus.includes('복사 완료'),photoStatus);
  r=await paste();report('PNG only',r.imgs[0]?.[1]===160&&!r.text&&r.quote===0,r);
 }
 await click('#close');await click('#files');await button('새 글');
 await click('#files');await button('전체 복사',locator('.shelf'));await page.locator('#heading').filter({hasText:'복사 완료'}).waitFor();
 r=await paste();report('saved copy',r.imgs[0]?.[1]===160&&r.quote===1&&r.table===1,r);
 await sink.bringToFront();await sink.locator('textarea').press('Control+v');
 const raw=await sink.locator('textarea').inputValue();await page.bringToFront();
 report('saved plain paragraphs',/첫 문단\s*\n\s*굵은 문구/.test(raw),raw);
 await click('#close');await click('#files');await button('브라우저 점검');
 await locator('#body').press('Control+a');await locator('#body').press('Control+c');
 await page.locator('#heading').filter({hasText:'복사 완료'}).waitFor();
 r=await paste();report('keyboard',r.imgs[0]?.[1]===160&&r.text.includes('끝 문장'),r);
 const fresh=await browser.newPage({locale:'ko-KR'});
 await fresh.goto(url);await fresh.waitForSelector('body[data-ready=true]');
 const editor=fresh.locator('#body');
 await editor.press('Control+v');
 await editor.locator('img').first().waitFor({timeout:4500});
 const roundTrip=await editor.evaluate(async n=>{
  const img=n.querySelector('img');await img.decode();
  return [img.naturalWidth,img.naturalHeight,n.innerText.includes('끝 문장'),n.querySelectorAll('table,blockquote,hr').length]
 });
 report('fresh studio',roundTrip.join()==='160,160,true,3',roundTrip);
 await fresh.close();await page.bringToFront();
 await click('#close');await click('#files');await button('새 글');
 await button('템플릿');await button('전체');await button('직접 써 본 제품 리뷰');await button('커서에 삽입');
 await locator('#body').press('Control+End');
 if(url.startsWith('https:')){
  await button('사진');await button('테스트 사진 넣기');await page.waitForSelector('#body img');await click('#savePost');await ready();await page.reload();await ready();
  r=await send();report('web photo in article',r.imgs[0]?.[1]===480&&r.text.includes('다른 선택이 나은 경우'),r);
 }
 await page.setViewportSize({width:360,height:740});
 report('mobile header',await page.evaluate(()=>document.querySelector('header').scrollWidth<=360));
 await button('템플릿');await button('부분');await locator('#list button').first().click();await button('커서에 삽입');
 report('mobile insert',await locator('aside').isHidden());
 if(process.env.ALL_TEMPLATES){
  await page.setViewportSize({width:1373,height:820});await button('템플릿');
  let count=0;
  for(const tab of ['전체','부분']){
   await button(tab);
   for(const item of await locator('#list button').all()){
    await item.click();
    const expected=await locator('.paper').evaluate(n=>{
     const tmp=n.cloneNode(true);
     for(const slot of tmp.querySelectorAll('[data-slot]:empty:not([data-art])'))slot.textContent='[사진 '+slot.dataset.slot+']';
     for(const list of tmp.querySelectorAll('ul,ol'))[...list.children].forEach((li,i)=>li.prepend(list.tagName==='OL'?(i+1)+'. ':'• '));
     return {text:tmp.textContent,photos:n.querySelectorAll('img,[data-art]:empty').length,quote:n.querySelectorAll('blockquote').length,table:n.querySelectorAll('table,[data-photos="2"],[data-photos="3"]').length,lines:n.querySelectorAll('hr').length}
    });
    await button('양식 복사');await locator('#heading').filter({hasText:'양식을 복사했습니다'}).waitFor();
    const got=await paste();
    const compact=t=>t.replace(/\s/g,'');
    if(compact(got.text)!==compact(expected.text)||expected.photos!==got.imgs.length||got.imgs.some(i=>!i[1])||['quote','table','lines'].some(k=>expected[k]!==got[k]))report(await item.getAttribute('aria-label'),false,{expected,got});
    await click('#close');count++
   }
  }
  report('81 template transfers',count===81&&issues.length===0,count)
 }
 report('page errors',errors.length===0,errors);
 assert.deepEqual(issues,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
