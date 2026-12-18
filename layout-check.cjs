const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1568,height:910}});
 await page.context().grantPermissions(['clipboard-write','clipboard-read']);
 page.setDefaultTimeout(4500);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href);
 const click=name=>page.getByRole('button',{name,exact:true}).click();
 const ready=()=>page.waitForSelector('body[data-ready=true]');
 const slots=page.locator('#body [data-slot]');
 await ready();await click('템플릿');
 const list=page.locator('#list button');
 assert.equal(await list.count(),19);
 for(const b of await list.all()){
  await b.click();await slots.first().waitFor();
  assert.ok(await page.inputValue('#title'));
  const exported=await page.evaluate(()=>{
   const t=document.createElement('template');t.innerHTML=exportHtml();
   return [...t.content.querySelectorAll('img')].map(i=>i.src)
  });
  assert.equal(exported.length,await slots.count());
  for(const src of exported){
   assert.match(src,/^https:\/\/ko9ma7\.github\.io\/blog-writing-studio\/samples\/[\d-]+(?:-wide)?\.jpg$/);
   assert.ok(require('node:fs').existsSync('samples/'+src.split('/').pop()))
  }
  assert.ok(await page.locator('#body').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 }
 await list.first().click();
 assert.equal(await slots.count(),11);
 // Paste without the studio stylesheet, including after replacing every sample.
 const failures=await page.evaluate(async data=>{
  const host=document.createElement('div'),root=host.attachShadow({mode:'open'});
  document.body.append(host);
  const source=document.createElement('div'),paste=document.createElement('div'),issues=[];
  root.append(paste);
  const img=new Image();img.src=data;await img.decode();
  for(const design of designs){
   source.innerHTML=clean(design.html);
   const slots=source.querySelectorAll('[data-slot]');
   for(const slot of slots)slot.replaceChildren(img.cloneNode());
   const html=exportHtml(source);
   paste.innerHTML=html;
   if(paste.querySelectorAll('img').length!==slots.length)issues.push([design.name,'missing image']);
   if(design===designs[0]&&!paste.querySelector('table[width="35%"][align=center]'))issues.push('narrow table');
   await Promise.all([...paste.querySelectorAll('img')].map(i=>i.decode()));
   for(const width of [315,886]){
    paste.style.width=width+'px';paste.style.overflowWrap='anywhere';
    if(paste.scrollWidth>width+1)issues.push([design.name,width,paste.scrollWidth]);
    for(const table of paste.querySelectorAll('table[align=center]')){
     const offset=table.getBoundingClientRect().left-paste.getBoundingClientRect().left;
     if(Math.abs(offset*2+table.offsetWidth-width)>2)issues.push([design.name,'center',width])
    }
   }
  }
  host.remove();return issues
 },'data:image/png;base64,'+require('node:fs').readFileSync('transfer-test.png','base64'));
 assert.deepEqual(failures,[]);
 const pair=page.locator('#body [data-photos="2"]').first();
 const dimensions=await pair.evaluate(n=>[n.clientWidth,...Array.from(n.children,c=>c.offsetWidth)]);
 assert.deepEqual(dimensions,[886,441,441]);
 await pair.evaluate(n=>n.scrollIntoView({block:'start'}));
 if(process.env.SHOT){
  await page.locator('#toast').waitFor({state:'hidden'});
  await page.screenshot({path:'outputs/layout-preview.png'});
 }
 const picker=page.waitForEvent('filechooser');await click('사진 한꺼번에 넣기');
 await (await picker).setFiles(Array(11).fill('transfer-test.png'));
 await page.waitForFunction(()=>document.querySelectorAll('#body [data-slot] img').length===11);
 await click('저장');await page.waitForSelector('#status:text("이 기기에 저장됨")');
 await page.reload();await ready();
 assert.equal(await slots.locator('img').count(),11);
 assert.ok(!await page.evaluate(()=>exportHtml().includes('/samples/')));
 await slots.nth(2).press('Enter');await click('1:1');await click('완료');
 assert.equal(await slots.nth(2).locator('img').evaluate(async n=>{await n.decode();return n.naturalWidth}),160);
 await click('전체 복사');await page.waitForSelector('#heading:text("복사 완료")');
 await click('닫기');await click('사진별 복사');assert.equal(await page.locator('dialog .step').count(),11);
 await click('묶음 1 복사');await page.waitForSelector('#heading:text("복사 완료")');
 const size=await page.evaluate(async()=>{
  const [item]=await navigator.clipboard.read();
  const bitmap=await createImageBitmap(await item.getType('image/png'));
  return [bitmap.width,bitmap.height]
 });
 assert.deepEqual(size,[886,440]);
 await click('닫기');await page.setViewportSize({width:360,height:740});
 assert.ok(await page.locator('#body').evaluate(n=>n.scrollWidth<=n.clientWidth+1));
 assert.deepEqual(errors,[]);console.log('PASS 19 visual layouts, 886px, 11 slots, upload, save, reload, crop, copy, mobile')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
