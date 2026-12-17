'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright');
const convert=require('./blog-writing-studio/scripts/import-post.cjs');
const url=require('node:url').pathToFileURL(path.join(__dirname,'index.html')).href;

(async()=>{
 const browser=await chromium.launch({headless:true});
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'studio-legacy-'));
 try{
  const ctx=await browser.newContext(),p=await ctx.newPage(),sink=await ctx.newPage();
  p.setDefaultTimeout(4500);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const active={title:'구형 원고',html:'<p><strong>옛 문단</strong></p><blockquote>인용</blockquote><table><tbody><tr><td>표 내용</td></tr></tbody></table>'};
  const previous=JSON.stringify({active,drafts:[{title:'보관한 원고',html:'<p>보관한 본문</p>'}],mine:[{name:'개인 양식',html:'<p>개인 문구</p>'}]});
  await p.addInitScript(seed=>{
   if(!localStorage.getItem('writing-v1'))localStorage.setItem('writing-v1',seed);
   const deny=async()=>{throw new DOMException('Blocked','NotAllowedError')};
   Object.defineProperty(navigator,'clipboard',{value:{write:deny,writeText:deny}});
  },previous);
  const saved=()=>p.locator('#status').filter({hasText:'이 기기에 저장됨'}).waitFor();
  await p.goto(url);await saved();
  assert.equal(await p.inputValue('#title'),active.title);
  await p.fill('#title','이전 후 수정');
  await p.click('#savePost');await saved();
  await p.reload();await saved();
  assert.equal(await p.inputValue('#title'),'이전 후 수정');
  assert.equal(await p.evaluate(()=>localStorage.getItem('writing-v1')),previous);
  await p.click('#files');
  await p.getByRole('button',{name:'보관한 원고'}).waitFor();
  await p.click('#close');
  console.log('PASS writing-v1 migration, original retained, shelf and edit after reload');

  sink.setDefaultTimeout(4500);
  await sink.setContent('<main contenteditable></main><textarea></textarea>');
  for(const [copy,target] of [['#copy','main'],['#copyTitle','textarea']]){
   await p.bringToFront();await p.click(copy);
   await sink.bringToFront();await sink.locator(target).press('Control+v');
  }
  assert.equal(await sink.inputValue('textarea'),'이전 후 수정');
  assert.equal(await sink.innerText('main strong'),'옛 문단');
  assert.equal(await sink.innerText('main blockquote'),'인용');
  assert.equal(await sink.innerText('main td'),'표 내용');
  console.log('PASS denied Clipboard API, execCommand copy to second tab, title, bold, quotation and table');

  const file=path.join(tmp,'post.json');
  fs.mkdirSync(path.join(tmp,'images'));
  fs.copyFileSync(path.join(__dirname,'transfer-test.png'),path.join(tmp,'images','photo.png'));
  fs.writeFileSync(file,JSON.stringify({title:'예전 파일',blocks:[
   {t:'lead',text:'시작 **강조**'},{t:'image',localFile:'images/photo.png',caption:'그림 설명'},
   {t:'faq',q:'질문',a:'답변'}],tags:['시험']}));
  const post=convert(file);
  await p.bringToFront();await p.click('#files');
  await p.setInputFiles('#importPost',{name:'converted.writing.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(post))});
  await p.locator('#body img').waitFor();await saved();
  await p.reload();await saved();
  assert.equal(await p.inputValue('#title'),'예전 파일');
  assert.match(await p.innerText('#body'),/시작 강조.*그림 설명.*질문.*답변.*#시험/s);
  assert.equal(await p.locator('#body img').evaluate(async img=>{await img.decode();return img.naturalWidth}),480);
  assert.deepEqual(errors,[]);
  console.log('PASS post.json conversion, import, PNG, caption, FAQ, tag and reload');
 }finally{
  await browser.close();
  fs.rmSync(tmp,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
