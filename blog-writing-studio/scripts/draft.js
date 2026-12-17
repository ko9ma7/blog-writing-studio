'use strict';
function parseDraft(source){
 const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const lines=source.trim().replace(/\r/g,'').split('\n');if(!lines[0])return {title:'',html:''};
  const head=lines[0].startsWith('# ')?lines.shift().slice(2):'';
  const inline=s=>{
   const photo=s.match(/^!\[([^\]]*)\]\((https:\/\/\S+)\)$/);
   if(photo&&/^https:\/\//.test(photo[2]))return '<img referrerpolicy="no-referrer" src="'+esc(photo[2])+'" alt="'+esc(photo[1])+'">';
   return esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)"]+)\)/g,'<a href="$2">$1</a>')
  };
  let html='',group='',code=false;
  for(const line of lines){
   const type=/^[-*] /.test(line)?'ul':/^\d+\. /.test(line)?'ol':/^\|.*\|$/.test(line)?'table':'';
   if(!code&&group!==type){if(group)html+='</'+group+'>';if(type)html+='<'+type+'>';group=type}
   if(line.startsWith('```')){html+=code?'</pre>':'<pre>';code=!code;continue}
   if(code){html+=esc(line)+'\n';continue}
   if(!line.trim())continue;
   if(type==='table'){
    if(!/^\|[\s|:-]+\|$/.test(line))html+='<tr>'+line.slice(1,-1).split('|').map(v=>'<td>'+inline(v.trim())+'</td>').join('')+'</tr>';continue
   }
   if(line==='---'){html+='<hr>';continue}
   const tag=type?'li':line.startsWith('## ')?'h2':line.startsWith('### ')?'h3':line.startsWith('> ')?'blockquote':'p';
   html+='<'+tag+'>'+inline(line.replace(/^(#{2,3}|>|[-*]|\d+\.) /,''))+'</'+tag+'>'
  }
  if(group)html+='</'+group+'>';

 if(code)html+='</pre>';
 return {title:head,html}
}
if(typeof module!=='undefined')module.exports=parseDraft;
