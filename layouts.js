'use strict';

// Photographs and copy remain separate, editable parts of each composition.
function visualTemplates(photoRow,photoSlot){
 const result=[];
 const full=(category,name,title,...parts)=>result.push({kind:'추천',category,name,title,html:parts.join('')});
 const part=(category,name,...parts)=>result.push({kind:'부분',category,name,title:'',html:parts.join('')});
 const green='#00756a',blue='#205278',rust='#984323',plum='#733f64',ink='#252b32';
 const p=(text,style='')=>`<p style="${style}">${text}</p>`;
 const center=text=>p(text,'text-align:center');
 const note=text=>p(text,'font-size:13px;color:#59646b;text-align:center;margin:8px 0 26px');
 const label=(text,color=green)=>p(`<b>${text}</b>`,`font-size:13px;color:${color};margin:26px 0 8px`);
 const heading=(text,color=ink)=>p(`<b>${text}</b>`,`font-family:나눔명조,serif;font-size:24px;color:${color};margin:24px 0`);
 const quote=text=>`<blockquote>${text}</blockquote>`;
 const cell=(html,style='')=>`<td style="padding:12px;vertical-align:middle;${style}">${html}</td>`;
 const row=(...cells)=>`<tr>${cells.join('')}</tr>`;
 const table=(rows,style='')=>`<table style="margin:22px auto;${style}"><tbody>${rows}</tbody></table>`;
 const band=(color,text,width=100)=>table(row(cell(text,`border:0;background-color:${color};color:white;text-align:center;padding:24px 10px`)),`width:${width}%`);
 const facts=(color,entries)=>table(entries.map(([key,val])=>row(
  cell(`<b>${key}</b>`,`background-color:${color};color:white;width:30%;text-align:center`),cell(val)
 )).join(''));
 const split=(photo,copy,bg,reverse=false)=>{
  const cells=[cell(photoSlot(photo),'width:46%;padding:0;border:0'),cell(copy,`border:0;background-color:${bg};padding:4%`)];
  return table(row(...(reverse?cells.reverse():cells)))
 };
 const hr='<hr>';
 const photo=photoRow;
 const plaque=`border:0;background-color:${green};color:white;text-align:center;padding:0`;
 const smallCover=table(
  row(cell('<b style="font-size:24px;font-family:나눔명조">[패키지 이름]</b>',plaque+';height:151px'))+
  row(cell('<b style="font-size:19px">구성품</b>',plaque+';height:103px')),
  'width:35%;margin:72px auto 36px');
 function cover(){
  const tile=(content,width,height)=>cell(content,`width:${width}%;height:${height}px;background-color:${green};border:0;color:white;text-align:center;padding:0`);
  const flank=word=>tile(word.split('').join('<br>'),13.2,0);
  return table(
   row(tile('',13.2,200),tile('<b style="font-family:나눔명조;font-size:24px">[시리즈 이름]</b><br>by [브랜드]',73.6,200),tile('',13.2,200))+
   row(flank('MARKET'),cell(photoSlot('패키지 전체 모습'),`width:73.6%;background-color:${green};border:0;padding:1.13%`),flank('REVIEW'))+
   row(tile('',13.2,109),tile('<b>[제품명] 협찬 리뷰</b>',73.6,109),tile('',13.2,109)),
   'width:100%;margin:40px auto 26px')
 }
 const disclosure=center('<b>[제공처와 제공받은 제품·원고료 등 실제 지원 내용을 적으세요.]</b>');
 full('협찬·리뷰','다꾸 패키지 협찬 리뷰','[브랜드]의 “[패키지 이름]” 협찬 리뷰',
  disclosure,hr,cover(),photo('다이어리 한 쪽의 세부 장식','펼쳐 놓은 다이어리 양쪽'),
  heading('[다이어리에 남기고 싶었던 올해의 목표]'),
  p('다이어리를 펼칠 때마다 [오래 두고 보던 페이지]부터 살펴봐요. 처음에 [이전의 꾸미는 방법]을 쓰다가 <b style="color:#00756a">[이번에 바꾼 방법]</b>을 시도해 봤어요. [같은 페이지에 두 가지 방법을 써 보고 발견한 차이]'),
  '<p><br></p><p><br></p>',smallCover,
  heading('1. [첫 번째 구성품]'),p('[실제 크기를 짐작할 수 있는 비교 대상과 사용한 자리]'),
  photo('첫 구성품과 손 크기 비교','책상에 놓은 모습'),
  heading('2. [두 번째 구성품]'),p('[고를 수 있었던 색과 그중에서 선택한 이유]'),
  photo('두 번째 구성품 앞면','무늬와 소재 확대'),photo('사용하기 전의 종이','사용한 뒤의 같은 종이'),
  p('[얼마 동안 사용했는지, 떼거나 옮길 때 불편한 점이 있었는지]'),
  heading('3. [세 번째 구성품]'),p('[자주 손이 간 디자인과 의외로 쓰기 어려웠던 디자인]'),
  photo('남은 구성품 모음','완성한 페이지'),hr,heading('구매 전에 확인할 점'),
  p('[어떤 취향에 잘 맞는지와 구매 전 고려할 단점]'),
  band(green,'[판매처 이름과 구매 링크]'),disclosure);

 full('여행','제주의 사흘, 사진 여행기','[계절] 제주에서 보낸 2박 3일',
  photo('여행을 대표하는 바다 풍경'),note('[촬영한 해변] · [날짜]'),
  center('<b style="color:#205278;font-size:28px">JEJU</b>'),center('[첫 숙소] → [오름] → [마지막 마을]'),
  ...['도착한 날','가장 많이 걸은 날','떠나는 날'].map((day,i)=>
   label('DAY 0'+(i+1),blue)+heading(day+' · [마을 이름]')+
   photo(day+'의 길',day+'의 식탁')+p('[걸어간 길과 오래 머문 곳, 그 자리에서 있었던 일]')),
  facts(blue,[['교통','[이동 수단과 실제 비용]'],['숙박','[숙소와 숙박비]'],['다음에는','[덜어낼 일정]']]));
 const clock=(time,place,shot,rev)=>split(shot,label(time,rust)+p('<b>'+place+'</b>')+p('[그때의 빛과 소리, 기억에 남은 장면]'),'#fff3df',rev);
 full('여행','하루만 제주에 산다면','제주 [마을]에서 시계 따라 보낸 하루',
  heading('하루 동안 [마을] 주민처럼',rust),clock('08:30','[아침을 먹은 가게]','아침 식탁'),
  clock('13:00','[걸어서 만난 골목]','골목 풍경',true),clock('18:40','[오늘의 마지막 풍경]','해 질 무렵'),
  note('[출발지]에서 [도착지]까지 총 [거리] · [걸린 시간]'));
 full('리뷰','독서등의 낮과 밤','[제품명] 독서등, 같은 자리에서 비교해 봤어요',
  band(ink,'<b style="font-size:24px">[책상 위 조명의 이름]</b><br>[사용 기간과 구매 경위]'),
  photo('조명 꺼짐','조명 켜짐'),note('왼쪽은 소등, 오른쪽은 점등 · [같은 촬영 조건]'),
  heading('책 한 쪽을 읽는 동안'),p('[눈부심, 종이에 생기는 그림자, 빛이 닿는 범위]'),
  photo('스위치','관절','전원선'),facts(ink,[['조절 범위','[밝기와 각도]'],['추천할 자리','[넓이와 사용 환경]'],['아쉬운 점','[사용 중 겪은 일]']]));
 full('리뷰','AI 스피커 대화 실험','[스피커 이름]에 같은 질문을 세 번 해 봤어요',
  split('스피커와 마이크 위치',label('VOICE TEST',plum)+p('[제품 제공 여부, 언어, 거리와 소음 조건]'),'#f7edf6'),
  ...['기본 요청','이어지는 질문','소음 속 요청'].map((s,i)=>label('0'+(i+1)+' · '+s,plum)+
   p('<b>나</b>　[직접 한 말]','background-color:#f2f2f4;padding:14px')+
   p('[실제 답변]　<b>스피커</b>','background-color:#eee1f2;padding:14px;text-align:right')),
  quote('[반복해서 쓰고 싶은 기능 한 가지]'),p('[잘못 인식한 상황과 설정에서 바꿀 점]'));
 full('지식·정보','AI 쟁점 노트','[AI 기술]이 바꾸는 [일의 한 장면]',
  label('ISSUE   /   [기준일]',blue),heading('[검증하려는 질문]'),p('[확인된 사실과 남은 논점]'),
  photo('핵심 수치와 단위가 표시된 도표'),note('[출처 · 집계 기간 · 표본 수]'),
  table(row(cell('<b>가능성</b><br>[근거와 사례]','background-color:#eaf5fc'),cell('<b>제약</b><br>[반례와 한계]','background-color:#faf2e3'))),
  heading('다음에 확인할 숫자'),p('[전망을 바꿀 수 있는 지표와 발표 예정일]'),hr,p('[원자료 제목과 링크]'));
 full('지식·정보','기록 습관을 만든 과정','[기간]의 기록을 돌아보며',
  quote('[처음 남긴 기록 한 줄]'),photo('처음 쓴 노트','중간 점검','최근 기록'),note('처음부터 최근까지'),
  heading('기록이 끊긴 이유'),p('[계속하기 어려웠던 계기]'),
  facts(green,[['남길 것','[매일 확인할 항목]'],['덜어낼 것','[시간을 많이 쓰던 절차]'],['다시 시작할 때','[최소한의 규칙]']]),
  center('<b>[오늘 쓸 한 줄]</b>'));
 full('일기','오늘의 네 컷','[월]월 [일]일, [오늘의 한마디]',
  center('[요일]　/　[날씨]　/　[기분]'),photo('눈 뜨고 처음 본 것','오늘 먹은 음식'),photo('오후의 길','집으로 돌아오는 순간'),
  note('왼쪽 위부터 [네 장면의 짧은 설명]'),p('[오늘 가장 오래 마음에 남은 순간]'),p('[내일의 나에게 남기는 말]','text-align:right'));
 full('일기','생일 파티 앨범','[이름]의 [나이]번째 생일',
  band(plum,'<b style="font-size:28px">HAPPY BIRTHDAY</b><br>[날짜와 주인공]'),
  photo('케이크와 주인공'),quote('[축하하면서 건넨 말]'),photo('테이블 장식','선물 포장','초를 켠 순간'),
  heading('준비하며 생긴 일',plum),p('[준비한 사람과 뜻밖의 에피소드]'),center('[다음 생일에 다시 읽고 싶은 약속]'));
 full('일기','하루를 닫는 편지','[날짜] 오늘의 나에게',
  label('DEAR  [이름]',rust),p('[가장 먼저 건네고 싶은 말]'),p('[당시에는 하지 못했던 이야기]'),
  table(row(cell(photoSlot('편지에 붙일 작은 사진'),'padding:10px;background-color:#fff9ec;border:0')),'width:55%'),
  note('[사진 뒷면에 적고 싶은 문장]'),p('[스스로에게 바라는 작고 구체적인 변화]'),p('<i>[날짜와 서명]</i>','text-align:right'));
 const ranks=[1,2,3,4,5];
 full('순위','내 책장의 다섯 권','[연도] 다시 펼치고 싶은 책 BEST 5',
  heading('다섯 권을 고른 기준'),p('[읽은 기간과 선정 기준]'),
  ...ranks.map(i=>split(i+'위 책 표지',label('BOOK 0'+i,blue)+p('<b>[제목과 저자]</b>')+p('[기억에 남는 대목과 읽어 볼 사람]'),'#edf4f7',i%2===0)));
 full('순위','다시 찾아간 식당 순위','[동네]에서 다시 찾아간 다섯 곳',
  photo('가장 기억에 남는 한 상'),note('[방문 기간 · 직접 결제 또는 제공 여부]'),
  facts(rust,ranks.map(i=>[i+'위','[가게 이름] · [대표 메뉴와 가격]'])),
  ...ranks.slice().reverse().map(i=>label('NO. '+i+'    [가게 이름]',rust)+photo(i+'위 메뉴',i+'위 가게 입구')+p('[다시 찾은 이유와 피하고 싶은 시간대]')));
 full('여행','스페인 도시별 엽서','[기간] 스페인, 세 도시에서 보낸 엽서',
  ...['첫 번째','두 번째','마지막'].map((s,i)=>band([rust,blue,green][i],s+' 도시　·　[지명]')+photo(s+' 도시의 전경')+
   p('[이 도시에서 만난 한 사람이나 하루의 사건]')+note('[다음 목적지까지 교통편과 소요 시간]')));
 full('여행','제주 자유여행 경비 장부','[인원]명이 제주를 여행한 실제 비용',
  band(blue,'[여행 기간]　·　총 [금액]원<br><b style="font-size:24px">1인당 [금액]원</b>'),
  facts(blue,['항공','숙소','렌터카','식사','기타'].map(k=>[k,'[예산]원 → [결제액]원'])),
  photo('숙소 객실','이동 수단'),heading('돈을 더 써도 좋았던 곳'),p('[가격 차이와 체감한 점]'),hr,p('[정산 기준과 제외한 항목]'));
 full('레시피','엔초비 파스타 조리 노트','[인분]인분의 엔초비 파스타',
  photo('완성한 파스타'),center('[준비 시간]　/　[조리 시간]　/　[난이도]'),
  facts(rust,[['주재료','[면과 엔초비 분량]'],['양념','[오일, 마늘 등 계량]']]),
  ...['면 삶기','소스 만들기','버무리기'].map((s,i)=>split(s,label('STEP 0'+(i+1),rust)+p('<b>'+s+'</b>')+p('[불 세기와 시간, 다음 단계로 넘어갈 신호]'),'#f8f3e8')),
  note('[간을 맞출 때 주의할 점]'));
 full('영화','한 장면으로 쓰는 영화평','[작품명]을 보고 극장을 나서며',
  band(ink,'[개봉 연도]　/　[감독]　/　[상영 시간]<br><b style="font-size:28px">[작품명]</b>'),
  quote('[스포일러 없이 남기는 한 줄 평]'),photo('직접 찍은 관람 인증 사진'),hr,
  center('<b>이 아래에는 결말에 대한 이야기가 있습니다.</b>'),heading('[다시 보고 싶은 장면]'),p('[장면의 구도와 인물의 선택]'),p('[결말을 보고 바뀐 생각]'));
 full('뷰티','계절 네일 컬러북','[계절] 프렌치 네일 컬러 조합',
  photo('자연광에서 본 양손'),note('[사용 제품과 제공 여부]'),
  photo('베이스 색','끝선 색','포인트 색'),center('BASE　　　 TIP　　　 POINT'),
  heading('같은 컬러, 다른 조명',plum),photo('창가에서','실내등 아래'),p('[실제 발색에 가까운 사진과 피부 톤]'),
  facts(plum,[['시술 시간','[소요 시간과 비용]'],['유지력','[며칠 뒤 달라진 부분]']]));
 full('서평','여행서를 읽고 그린 지도','[책 이름]이 데려간 곳',
  split('책과 지도',heading('[책 이름]')+p('[저자 · 출판사 · 발행일]'),'#f2eee4'),
  quote('[직접 고른 짧은 구절과 쪽수]'),p('[이 구절에 멈춘 이유]'),
  photo('직접 그린 여행 동선'),note('[책 속의 지명과 실제로 가고 싶은 곳]'),
  heading('책을 덮고 정한 첫 목적지'),p('[가서 하고 싶은 일과 확인할 정보]'));
 full('육아','백일 성장 앨범','[애칭]과 함께한 첫 100일',
  center('<b style="font-size:34px;color:#984323">D + 100</b>'),photo('백일을 기념한 소품'),
  ...[1,30,60,100].map((day,i)=>split(day+'일의 기록',label('D + '+day,rust)+p('[그날의 작은 변화와 가족의 기억]'),'#fff5ea',i%2===1)),
  quote('[훗날 함께 읽고 싶은 편지 한 줄]'));

 part('표지','마켓 리뷰 표지',cover());
 part('사진','나란히 두 컷',photo('왼쪽 사진','오른쪽 사진'),note('[두 사진을 잇는 설명]'));
 part('사진','과정 세 컷',photo('준비','진행','완성'),center('[준비]　→　[진행]　→　[완성]'));
 part('사진','네 컷 앨범',photo('첫 장면','둘째 장면'),photo('셋째 장면','마지막 장면'));
 part('사진과 글','왼쪽 사진과 소개',split('소개할 대상',heading('[이름]')+p('[짧은 소개와 특징]'),'#edf4f7'));
 part('사진과 글','오른쪽 사진과 시간',clock('[시각]','[장소]','그 시각의 모습',true));
 part('소제목','구성품 중간 표지',smallCover);
 part('정보','가로형 사진과 제품 정보',photo('제품 전경'),facts(green,[['모델','[정확한 모델명]'],['가격','[실제 결제 금액]'],['기간','[사용 기간]']]));
 return result
}
if(typeof module!=='undefined')module.exports=visualTemplates;
