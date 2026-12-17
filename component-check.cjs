const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({viewport:{width:1568,height:912}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3500);p.setDefaultNavigationTimeout(30000);
  const click=name=>p.getByRole('button',{name,exact:true}).click();
  const ready=()=>p.waitForSelector('body[data-ready=true]');
  const body=p.locator('#body');
  await p.goto(process.argv[2]||require('node:url').pathToFileURL(require('node:path').resolve('index.html')).href);
  await ready();
  await body.click();await click('인용구');await p.keyboard.type('quote sample');
  const q=body.locator('blockquote');assert.equal(await q.textContent(),'quote sample');
  await q.click();await click('세로선');
  p.once('dialog',d=>d.accept('작성자'));await click('출처 입력');
  assert.equal(await q.locator('cite').textContent(),'작성자');
  await click('따옴표');await click('템플릿');await q.click();
  if(process.env.SHOT)await p.screenshot({path:'outputs/quote.png'});
  await click('템플릿');await body.press('Control+End');await click('구분선');await click('겹선');
  await body.press('Control+End');await click('표');await click('3행 2열');
  await body.locator('td').first().click();await click('오른쪽 셀 병합');await click('아래에 행 추가');
  await click('저장');await p.locator('#status').filter({hasText:'저장됨'}).waitFor();await p.reload();await ready();
  assert.equal(await body.locator('tr').count(),4);
  assert.equal(await body.locator('td').first().getAttribute('colspan'),'2');
  assert.equal(await q.locator('cite').textContent(),'작성자');
  assert.equal(await body.locator('hr').getAttribute('data-variant'),'double');
  await body.locator('td').first().click();await click('셀 분할');assert.equal(await body.locator('td').count(),8);
  await body.press('Control+End');await click('사진');await click('내 사진 선택');await p.setInputFiles('#photo','transfer-test.png');
  const img=body.locator('img');await img.click();await click('작게');assert.equal(await img.getAttribute('width'),'443');
  p.once('dialog',d=>d.accept('사진 설명'));await click('사진 설명');
  await click('사진 편집');await click('1:1');await click('완료');
  await p.setViewportSize({width:360,height:740});await img.click();
  assert.equal(await p.locator('#componentBar').isVisible(),true);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),360);
  assert.deepEqual(errors,[]);console.log('PASS quote, citation, divider, table merge/split, reload, photo, mobile')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
