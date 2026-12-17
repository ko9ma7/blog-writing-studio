'use strict';

// Original, offline sample artwork. Run build-samples.cjs after changes to refresh clipboard images.
const layoutArt = (() => {
 const cache = new Map();
 return function layoutArt(category='', index=0) {
  const offset=/하루만|편지|서평/.test(category)?1:/스페인|자유여행|육아/.test(category)?2:0;
  const v = (index + offset) % 3, key = category + '/' + v;
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement('canvas');
  canvas.width=700; canvas.height=500;
  const c=canvas.getContext('2d');
  let seed=97+v;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function grad(a,b,h=500,x=0) {
   const g=c.createLinearGradient(0,0,x,h);
   g.addColorStop(0,a);g.addColorStop(1,b);return g
  }
  function rect(x,y,w,h,color,r=0){
   c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  }
  function dot(x,y,r,color,ry=r,angle=0){
   c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,ry,angle,0,Math.PI*2);c.fill()
  }
  function label(text,x,y,size,ink='#213633',family='Georgia'){
   c.fillStyle=ink;c.font='bold '+size+'px '+family;c.fillText(text,x,y)
  }
  function place(x,y,angle,draw){
   c.save();c.translate(x,y);c.rotate(angle);draw();c.restore()
  }
  function shadow(draw){
   c.save();c.shadowOffsetX=6;c.shadowOffsetY=13;c.shadowBlur=22;
   c.shadowColor='#211b1760';draw();c.restore()
  }
  const paper='#fffdf6', green='#086356', ink='#253539';
  const desk=(a,b)=>rect(0,0,700,500,grad(a,b,460,690));
  function mug(x,y){
   place(x,y,-.45,()=>{
    shadow(()=>{rect(50,-19,60,38,paper,16);dot(0,0,76,paper)});
    dot(0,0,68,'#e0d3bf');dot(0,0,64,'#b98050');dot(0,0,60,'#582e1d');
    dot(-18,-32,30,'#ffebd631',9,-.35);
    for(let i=0;i<36;i++){const a=random()*2;dot(59*Math.cos(a),59*Math.sin(a),random()*3,'#e2b582')}
   })
  }
  function journal(){
   desk('#e3e4e3','#abb4b9');
   place([360,275,300][v],[255,224,291][v],[.18,-.27,.08][v],()=>{
    c.scale(v===1?1.24:1,v===1?1.24:1);
    shadow(()=>rect(-278,-201,556,408,'#b9885a',8));
    rect(-271,-200,542,403,'#b9afa3',6);
    for(const side of [-1,1])place(side<0?-268:0,-205,0,()=>{
     rect(0,0,268,399,side<0?grad('#fffef9','#dedbd6',0,268):grad('#e7e4dd',paper,0,250),5);
     if(side<0){
      label('MONTHLY',24,46,14);label('01',199,51,34);
      for(let i=0;i<7;i++)label('SMTWTFS'[i],28+i*31,80,9);
      for(let i=0;i<6;i++)rect(24,90+i*36,217,1,'#bfbeb7');
      for(let i=0;i<31;i++)label(i+1,27+i%7*31,103+Math.floor(i/7)*36,9);
      rect(24,313,217,1,ink);label('NOTES',24,331,10)
     }else{
      label('WEEKLY  /  02',28,42,14);
      for(let i=0;i<5;i++){
       rect(26,58+i*61,218,1,'#99998f');label(['MON','TUE','WED','THU','FRI'][i],28,76+61*i,9);
       for(let j=0;j<3;j++){
        let x=73;
        for(let k=0;k<4;k++){const w=random()*26+5;rect(x,74+61*i+j*10,w,2,'#77787680');x+=w+5}
       }
      }
     }
    });
    rect(-3,-201,6,392,'#32312020');
    place(-189,46,-.11,()=>{
     shadow(()=>rect(0,0,105,111,'#75a645',3));
     label("It's",28,44,24,paper);label('your',23,68,24,paper);label('day!',23,93,24,paper)
    });
    place(88,-121,.14,()=>{
     rect(0,0,116,111,green,2);dot(58,48,24,'#f1d063');
     label('good days',22,94,14,paper)
    })
   });
   place(604,87,.21,()=>{
    shadow(()=>rect(0,0,13,307,ink,6));rect(3,6,2,291,'#ffffff65');rect(0,104,13,5,'#d3b875')
   });
   if(v===2)mug(530,62)
  }
  function coast(){
   desk(...[['#719fab','#fff9dc'],['#ef9f84','#ffebbc'],['#7694b5','#e1eaf1']][v]);
   dot([453,289,389][v],130,46,'#fff6da');
   for(let i=0;i<38;i++)dot(random()*700,random()*145+14,random()*109,'#ffffff31',random()*10);
   rect(0,224,700,276,grad('#c9d6d3','#107886'));
   for(let i=0;i<320;i++)rect(random()*700,225+random()*275,random()*49,1,'#fffbe568');
   for(let i=0;i<4;i++){
    c.fillStyle=['#889d9f','#66847c','#53735a','#204e46'][i];
    c.beginPath();
    const left=(i+v)%2===0;
    c.moveTo(left?0:700,500);
    for(let j=0;j<=450;j+=2)c.lineTo(left?j:700-j,146+i*69+j*.32+15*Math.sin(j/45+i)+random()*7);
    c.lineTo(left?0:700,320+69*i);c.closePath();c.fill()
   }
   place(315,306,0,()=>{
    rect(0,0,2,60,ink);c.fillStyle=paper;c.beginPath();c.moveTo(-2,0);c.lineTo(-30,51);c.lineTo(-2,51);c.fill();rect(-33,55,54,6,paper,3)
   });
   for(let i=0;i<190;i++)dot(random()*700,455+random()*53,random()*5,i%4?'#ecae3e':'#fff5bd')
  }
  function pasta(){
   desk('#ddbea0','#946546');
   place(180,265,.29,()=>rect(-130,-350,230,700,'#f2e7d7'));
   shadow(()=>dot(350,250,225,paper));dot(350,250,194,'#e8dece');dot(350,250,184,'#fdf7ed');
   for(let i=0;i<95;i++){
    const a=random()*6.28,r=random()*87;
    c.beginPath();c.ellipse(350+Math.sin(a)*r,250+Math.cos(a)*r,random()*34+50,random()*35+18,a,0,5.7);
    c.lineWidth=10;c.strokeStyle='#9e452f';c.stroke();c.lineWidth=6;c.strokeStyle=i%3?'#f5bf63':'#e69436';c.stroke()
   }
   for(let i=0;i<19;i++){
    const a=random()*6.28,x=350+Math.sin(a)*128,y=250+Math.cos(a)*128;
    if(i%3===0){dot(x,y,20,'#c63924');dot(x-6,y-8,7,'#ff8665',4)}
    else dot(x,y,21,'#476127',9,a)
   }
   for(let i=0;i<88;i++)rect(230+random()*240,150+random()*196,random()*8,2,paper)
  }
  function stillLife(){
   const tech=/정보|기술|테크|분석|IT|AI/.test(category)&&!/스피커|기록/.test(category);
   const books=/서평|도서|책|순위/.test(category);
   const beauty=/뷰티|네일/.test(category);
   const movie=category.includes('영화');
   desk(...(tech?['#899baf','#182934']:beauty?['#f6e3de','#c98c85']:['#eee4cd','#b5a48b']));
   if(/독서등/.test(category)){
    if(v===1)desk('#625041','#282339');
    rect(0,367,700,133,'#7f60485c');
    shadow(()=>dot(328,390,109,v===1?ink:'#af845b',21));
    rect(317,109,22,277,'#92613b',10);
    dot(328,222,48,'#ffeea7');
    c.fillStyle=grad('#fffde0','#e8b974',225);
    c.beginPath();c.moveTo(252,71);c.lineTo(404,71);c.lineTo(471,222);c.lineTo(185,222);c.fill();
    dot(328,222,143,paper,11);dot(328,71,76,'#eed8b1',8);
    mug(532,397)
   }else if(/생일|백일/.test(category)){
    desk('#fbe3d7','#d17364');
    for(let j=0;j<150;j++)rect(random()*700,random()*500,6,9,j%2?paper:green);
    shadow(()=>dot(350,370,183,paper,58));
    rect(206,219,288,154,'#e6c1a5',33);
    dot(350,343,144,'#dcac93',51);rect(206,238,288,105,'#efd5bd');
    dot(350,234,144,paper,49);
    for(let j=0;j<10;j++)dot(350+118*Math.cos(.63*j),234+35*Math.sin(.63*j),16,'#c9483a');
    for(let j=0;j<3;j++){
     rect(295+50*j,135,12,100,green,3);dot(301+50*j,110,11,'#ffdf79',21)
    }
   }else if(tech||movie){
    place(350,223,v===1?-.09:0,()=>{
     shadow(()=>rect(-226,-144,452,288,'#151c24',14));
     rect(-213,-130,426,260,grad('#1c344d','#36566b',132,144),6);
     if(movie){
      dot(0,-27,45,'#ffbd65');rect(-213,12,426,118,'#152937');label('C I N E M A',-80,81,24,paper)
     }else{
      for(let i=0;i<24;i++)rect(-177+i*15,84,7,-(random()*79+i*3),i%4?'#6acbbd':'#ffbd65',2);
      label('INSIGHT',-177,-82,23,paper)
     }
     rect(-253,144,506,12,'#d3dae1',6)
    })
   }else if(books||/일기|육아|일상|기록/.test(category)){
    place(293,264,[-.18,.15,-.4][v],()=>{
     shadow(()=>rect(-134,-190,268,380,ink,5));rect(-130,-185,264,373,paper,4);
     rect(-134,-193,268,372,[green,'#ba6552','#38496e'][v],4);
     rect(-117,-193,2,371,'#0002');label(books?'The Library':'Dear Days',-93,-107,28,paper);
     dot(0,24,78,'#e7ad68');dot(20,41,58,'#f7dfae');label('V O L .   0'+(v+1),-45,141,13,paper)
    });mug(524,123)
   }else{
    for(let i=0;i<3;i++)place(190+i*160,360+(i%2)*40,0,()=>{
     const h=123+((i+v)%3)*27;
     shadow(()=>rect(-60,-h,120,h,[green,'#d68a59','#424356'][(i+v)%3],beauty?16:40));
     if(beauty){rect(-26,-h-88,52,91,ink,5);label('NAIL',-24,-57,17,paper)}
     else{
      dot(0,-h+26,37,'#15151e',11);
      for(let y=-h+65;y<-20;y+=6)for(let x=-44;x<48;x+=6)dot(x,y,1.35,'#0006')
     }
     rect(-52,-h+35,9,h-61,'#fff2',5)
    })
   }
  }
  if(/협찬|다꾸|문구|마켓|기록 습관/.test(category))journal();
  else if(/여행|제주|풍경/.test(category)&&!category.includes('서평'))coast();
  else if(/맛집|레시피|요리|음식|식당/.test(category))pasta();
  else stillLife();
  const light=grad('#ffffff30','#27190e17',350,500);
  rect(0,0,700,500,light);
  for(let i=0;i<6200;i++)rect(random()*700,random()*500,1,1,i%2?'#fff3':'#0002');
  const url=canvas.toDataURL('image/jpeg',.88);
  if(cache.size>=72)cache.delete(cache.keys().next().value);
  cache.set(key,url);return url
 }
})();
