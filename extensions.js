'use strict';
// 공용 항목은 검토 후 여기에서만 등록합니다. 사용자가 가져온 JSON은 실행하지 않습니다.
const communityTemplates = [
 // {kind:'부분', name:'출처 안내', html:'<p><b>자료 출처</b> [기관명과 기준일]</p>'},
];
const communityTools = [
 {
  name:'오늘 날짜',
  icon:'M3 5h18v16H3z M3 10h18 M8 2v6 M16 2v6 M9 15h6',
  run(){
   const now=new Date();
   insert(esc(now.getFullYear()+'년 '+(now.getMonth()+1)+'월 '+now.getDate()+'일'))
  }
 }
];
templates.push(...communityTemplates);
