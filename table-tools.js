'use strict';
function table(){
 modal('표 삽입');
 const picker=el('div'),grid=el('div'),fields=el('div'),size=el('output');
 picker.className='table-picker';grid.className='table-grid';fields.className='table-size';
 panel.append(picker);picker.append(grid,size,fields);
 const dimension=(name,max)=>{
  const label=el('label',name),input=el('input');
  input.type='number';input.required=true;input.min=1;input.max=max;input.value=3;
  label.append(input);fields.append(label);return input
 };
 const rows=dimension('행',30),cols=dimension('열',10);
 function highlight(r,c){
  size.textContent=r+'행 × '+c+'열';
  Array.from(grid.children).forEach((n,i)=>n.classList.toggle('picked',Math.floor(i/10)<r&&i%10<c))
 }
 function add(r,c){
  const at=range?.startContainer;
  if(at&&body.contains(at)&&(at.nodeType===1?at:at.parentElement)?.closest('td,th')){
   notify('표를 넣을 위치를 기존 표 밖에서 선택하세요.');return
  }
  const cell='<td><br></td>';
  insert('<table><tbody>'+('<tr>'+cell.repeat(c)+'</tr>').repeat(r)+'</tbody></table><p><br></p>')
 }
 function submit(){
  if(rows.reportValidity()&&cols.reportValidity())add(rows.valueAsNumber,cols.valueAsNumber)
 }
 for(let r=1;r<=8;r++)for(let c=1;c<=10;c++){
  const b=btn(grid,'',()=>add(r,c),r+'행 '+c+'열');
  b.tabIndex=r===1&&c===1?0:-1;
  b.onpointerenter=b.onfocus=()=>highlight(r,c);
  b.onkeydown=e=>{
   const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
   const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
   if(!dx&&!dy)return;
   e.preventDefault();
   if(c+dx<1||c+dx>10||r+dy<1||r+dy>8)return;
   const next=grid.children[(r+dy-1)*10+c+dx-1];
   b.tabIndex=-1;next.tabIndex=0;next.focus()
  }
 }
 grid.onpointerleave=fields.oninput=()=>highlight(rows.valueAsNumber||0,cols.valueAsNumber||0);
 fields.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit()}};
 btn(fields,'표 넣기',submit).className='green';
 highlight(3,3)
}

// Each merged cell occupies one rectangle. Reject irregular imported tables
// instead of mutating a different row or column than the one selected.
function tableMap(tableNode){
 const rows=Array.from(tableNode.rows),map=rows.map(()=>[]),rects=[];
 if(!rows.length||rows.length>30||rows.some(r=>r.parentNode!==rows[0].parentNode))return null;
 for(const [y,row] of rows.entries()){
  let x=0;
  for(const node of row.cells){
   while(map[y][x])x++;
   const w=node.colSpan,h=node.rowSpan,rect={node,x,y,w,h};
   if(!h||x+w>10||y+h>rows.length)return null;
   for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
    if(map[j][i])return null;
    map[j][i]=rect
   }
   rects.push(rect);x+=w
  }
 }
 const width=map[0].length;
 if(!width||map.some(row=>row.length!==width||row.includes(undefined)))return null;
 return {rows,map,rects,width}
}

function tableActions(cell,bar){
 const t=cell.closest('table'),layout=tableMap(t);
 const action=(label,fn,hint=label)=>{
  const b=btn(bar,label,()=>{if(body.contains(cell))fn()},hint);b.className='cell-action';return b
 };
 const paint=el('label','셀 배경'),color=el('input');color.type='color';
 color.setAttribute('aria-label','셀 배경색');color.value='#e4f6ef';
 color.oninput=()=>{cell.style.backgroundColor=color.value;save()};
 paint.className='cell-color';paint.append(color);bar.append(paint);
 action('색 지우기',()=>{cell.style.backgroundColor='';save()},'셀 배경색 지우기');
 for(const [key,label] of [['left','왼쪽'],['center','가운데'],['right','오른쪽']]){
  action(label,()=>{
   cell.style.textAlign=key;
   for(const p of cell.querySelectorAll('p,h2,h3'))if(p.closest('td,th')===cell)p.style.textAlign=key;
   save()
  },'셀 '+label+' 정렬')
 }
 if(!layout){bar.append(el('small','복합 표는 셀 서식만 편집할 수 있습니다'));return}
 const {rows,map,rects,width}=layout;
 const here=rects.find(r=>r.node===cell);
 if(!here)return;
 const blank=(x,y)=>{
  const node=el('td');node.append(el('br'));rects.push({x,y,w:1,h:1,node});return node
 };
 function redraw(focus=cell){
  rects.sort((a,b)=>a.y-b.y||a.x-b.x);
  for(const r of rects){
   if(r.w===1)r.node.removeAttribute('colspan');else r.node.colSpan=r.w;
   if(r.h===1)r.node.removeAttribute('rowspan');else r.node.rowSpan=r.h;
   rows[r.y].append(r.node)
  }
  save();selectComponent(focus)
 }
 function add(axis){
  const row=axis==='y',dim=row?'h':'w',at=here[axis]+here[dim],length=row?width:rows.length;
  const occupied=new Set();
  for(const r of rects){
   if(r[axis]>=at)r[axis]++;
   else if(r[axis]+r[dim]>at){
    r[dim]++;
    const start=row?r.x:r.y;
    for(let i=start;i<start+(row?r.w:r.h);i++)occupied.add(i)
   }
  }
  if(row)rows.splice(at,0,rows[0].parentNode.insertRow(at));
  let focus;
  for(let i=0;i<length;i++)if(!occupied.has(i)){
   const node=row?blank(i,at):blank(at,i);
   if(i===(row?here.x:here.y))focus=node
  }
  redraw(focus)
 }
 function remove(axis){
  const row=axis==='y',dim=row?'h':'w',at=here[axis];
  if(!confirm('선택한 '+(row?'행':'열')+'의 내용을 삭제할까요?'))return;
  for(let i=rects.length-1;i>=0;i--){
   const r=rects[i];
   if(r[axis]>at)r[axis]--;
   else if(r[axis]+r[dim]>at&&--r[dim]===0){r.node.remove();rects.splice(i,1)}
  }
  if(row)rows.splice(at,1)[0].remove();
  redraw(rects.find(r=>r.node===cell)?.node||rects[0].node)
 }
 action('행 추가',()=>add('y'),'아래에 행 추가').disabled=rows.length>=30;
 action('열 추가',()=>add('x'),'오른쪽에 열 추가').disabled=width>=10;
 const right=map[here.y][here.x+here.w],below=map[here.y+here.h]?.[here.x];
 function merge(other,dim){
  if(other.node.textContent.trim()||other.node.querySelector('img,table,[data-slot],hr')){
   if(cell.textContent.trim()||cell.querySelector('img,table,[data-slot],hr'))cell.append(el('br'));
   else cell.replaceChildren();
   cell.append(...other.node.childNodes)
  }
  here[dim]+=other[dim];other.node.remove();rects.splice(rects.indexOf(other),1);redraw()
 }
 action('오른쪽 병합',()=>merge(right,'w'),'오른쪽 셀 병합').disabled=!right||right.y!==here.y||right.h!==here.h;
 action('아래 병합',()=>merge(below,'h'),'아래 셀 병합').disabled=!below||below.x!==here.x||below.w!==here.w;
 action('셀 분할',()=>{
  for(let y=here.y;y<here.y+here.h;y++)for(let x=here.x;x<here.x+here.w;x++){
   if(x!==here.x||y!==here.y)blank(x,y)
  }
  here.h=here.w=1;redraw()
 }).disabled=here.w===1&&here.h===1;
 action('너비 맞춤',()=>{for(const r of rects)r.node.style.width=(100*r.w/width)+'%';save()});
 action('행 삭제',()=>remove('y')).disabled=rows.length===1;
 action('열 삭제',()=>remove('x')).disabled=width===1;
 action('표 삭제',()=>{
  if(!confirm('표 전체와 내용을 삭제할까요?'))return;
  t.remove();selectComponent(null);save()
 })
}
