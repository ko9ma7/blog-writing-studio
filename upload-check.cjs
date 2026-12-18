const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const image=require('node:fs').readFileSync('transfer-test.png');
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage();
  p.setDefaultTimeout(5000);
  await p.context().grantPermissions(['clipboard-read','clipboard-write']);
  let calls=0;
  await p.route('https://api.cloudinary.com/**',async r=>{
   calls++;
   assert.ok(!r.request().postDataBuffer().includes(Buffer.from('PRIVATE_TEXT')));
   await r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},status:calls===2?400:200,json:{secure_url:'https://res.cloudinary.com/studio-test/image/upload/'+calls+'.png'}})
  });
  await p.route('https://res.cloudinary.com/**',r=>r.fulfill({contentType:'image/png',body:image}));
  await p.goto(process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href);
  await p.waitForSelector('body[data-ready=true]');
  const draft=async()=>p.evaluate(src=>load({title:'test',html:[1,2,3,4].map(i=>'<p>PRIVATE_TEXT '+i+'</p><img src="'+src+'">').join('')}),'data:image/png;base64,'+image.toString('base64'));
  const click=name=>p.getByRole('button',{name,exact:true}).click();
  await draft();await click('사진 업로드 설정 및 전체 복사');
  await p.getByLabel('Cloud name').fill('studio-test');
  await p.getByLabel('Unsigned upload preset').fill('test');
  assert.equal(calls,0);
  await click('공개 업로드 및 전체 복사');
  await p.getByText(/1장 연결됨/).waitFor();
  await click('공개 업로드 및 전체 복사');
  await p.locator('dialog').waitFor({state:'hidden'});
  assert.equal(calls,5);
  const clipboard=()=>p.evaluate(async()=>await (await (await navigator.clipboard.read())[0].getType('text/html')).text());
  assert.deepEqual([...(await clipboard()).matchAll(/upload\/(\d+).png/g)].map(m=>m[1]),['1','3','4','5']);
  assert.ok(!(await clipboard()).includes('data:image'));
  await click('저장');await p.waitForSelector('#status:text("이 기기에 저장됨")');
  await p.reload();await p.waitForSelector('body[data-ready=true]');
  await click('전체 복사');assert.equal(calls,5);
  assert.equal(await p.locator('#body img[data-web-src]').count(),4);
  await draft();await click('Cloudinary studio-test에 4장 공개 업로드 후 전체 복사');
  await p.locator('dialog').waitFor({state:'hidden'});
  assert.equal(calls,9);
  console.log('PASS simulated upload consent, 4 photos, retry, order, saved URLs, direct copy')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
