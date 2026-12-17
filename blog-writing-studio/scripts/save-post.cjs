'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const parse=require('./draft.js');
const [input,destination,...photos]=process.argv.slice(2);
if(!input||!destination)throw Error('node save-post.cjs 원고.md 출력이름 [사진1.jpg 사진2.png ...]');
const root=fs.existsSync(path.join(__dirname,'editor','index.html'))?path.join(__dirname,'editor'):path.resolve(__dirname,'../..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
let post;
if(input.endsWith('.json')){
 let data=JSON.parse(fs.readFileSync(input,'utf8').replace(/^\ufeff/,''));
 if(Array.isArray(data.blocks)&&!data.format)data=require('./import-post.cjs')(input);
 if(data.format==='writing-layout/1')data=require('./fill-layout.cjs')(data,photos);
 if(data.format!=='writing-studio/1'||typeof data.title!=='string'||typeof data.html!=='string')throw Error('지원하지 않는 원고입니다');
 post={title:data.title,html:data.html}
}else{
 const text=fs.readFileSync(input,'utf8').replace(/^\ufeff/,'');
 const tokens=[];
 const source=text.replace(/^!\[([^\]\n]*)\]\(photo:(\d+)\)\s*$/gm,(_,name,num)=>{
  const file=photos[Number(num)-1];if(!file)throw Error('사진 '+num+' 파일이 없습니다.');
  const ext=path.extname(file).toLowerCase(),mime={'.jpg':'jpeg','.jpeg':'jpeg','.png':'png','.gif':'gif','.webp':'webp'}[ext];
  if(!mime)throw Error('지원하지 않는 이미지 확장자입니다');
  const key=randomUUID();tokens.push([key,'data:image/'+mime+';base64,'+fs.readFileSync(file).toString('base64')]);
  return '!['+name+'](https://embed.invalid/'+key+')'
 });
 post=parse(source);
 for(const [key,src] of tokens)post.html=post.html.replace('https://embed.invalid/'+key,src)
}
if(!post.title||!post.html)throw Error('첫 줄에 # 제목과 본문을 넣어주세요');
const nonce=randomUUID(),id=randomUUID();
const licenses=['NanumGothic','NanumMyeongjo'].map(font=>read('fonts/'+font+'-OFL.txt')).join('\n');
let file=read('index.html').replace("default-src 'self';","default-src 'self'; script-src 'nonce-"+nonce+"'; font-src 'self' data:;");
file=file.replace('</head>',()=>'<template id="font-licenses">'+licenses.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></head>');
file=file.replace(/<link rel="stylesheet" href="([^"?]+)[^"]*">/g,(_,f)=>'<style>'+read(f).replace(/url\("fonts\/([a-zA-Z-]+\.ttf)"\)/g,(_,font)=>'url("data:font/ttf;base64,'+fs.readFileSync(path.join(root,'fonts',font)).toString('base64')+'")')+'</style>');
file=file.replace(/<script src="([^"?]+)[^"]*"><\/script>/g,(_,f)=>{
 const js=f.endsWith('/draft.js')?fs.readFileSync(path.join(__dirname,'draft.js'),'utf8'):read(f);
 return '<script nonce="'+nonce+'">'+js.replace(/<\/script/gi,'<\\/script')+'</script>'
});
file=file.replace('<body>',()=>'<body><script type="application/json" id="embedded-draft" data-key="'+id+'">'+JSON.stringify(post).replaceAll('<','\\u003c')+'</script>');
const paths=[destination+'.html',destination+'.writing.json'];
if(paths.some(p=>fs.existsSync(p)))throw Error('기존 파일을 보존하려면 다른 출력 이름을 사용하세요');
fs.mkdirSync(path.dirname(destination),{recursive:true});
fs.writeFileSync(paths[1],JSON.stringify({format:'writing-studio/1',...post}),{flag:'wx'});
fs.writeFileSync(paths[0],file,{flag:'wx'});
console.log(paths.map(p=>path.resolve(p)).join('\n'));
