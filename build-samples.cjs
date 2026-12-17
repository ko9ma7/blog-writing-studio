const {chromium}=require('playwright'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch();
 try{
 const page=await browser.newPage();
 for(const path of ['layout-art.js','layouts.js','layout-editor.js'])await page.addScriptTag({path});
 const files=await page.evaluate(async()=>{
  const output={};
  for(const design of designs){
   const t=document.createElement('template');t.innerHTML=design.html;
   for(const slot of t.content.querySelectorAll('[data-art]')){
    const key=slot.dataset.art,wide=!!slot.closest('[data-photos="1"]');
    const name=key+(wide?'-wide':'')+'.jpg';
    if(output[name])continue;
    const img=new Image();img.src=layoutArt(design.category+' '+design.name,Number(key.split('-')[1]));await img.decode();
    const c=document.createElement('canvas');c.width=wide?700:500;c.height=wide?394:500;
    c.getContext('2d').drawImage(img,(c.width-img.width)/2,(c.height-img.height)/2);
    output[name]=c.toDataURL('image/jpeg',.92).split(',')[1]
   }
  }
  return output
 });
 fs.mkdirSync('samples',{recursive:true});
 for(const [name,data] of Object.entries(files))fs.writeFileSync('samples/'+name,Buffer.from(data,'base64'));
 console.log(Object.keys(files).length);
 }finally{await browser.close()}
})();
