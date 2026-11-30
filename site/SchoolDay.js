// Scriptable: widget parameter = https://YOUR-HOST/your-repo/|both
// Modes: both, both-dinner, timetable, meal, meal-dinner. Run once inside Scriptable to preview.
const param=(args.widgetParameter||'').trim().split('|').map(x=>x.trim());
const base=(param[0]||'').replace(/\/$/,'');const mode=['both','both-dinner','timetable','meal','meal-dinner'].includes(param[1])?param[1]:'both';
const fm=FileManager.local();const w=new ListWidget();w.backgroundColor=new Color('#ffffff');w.setPadding(10,12,10,12);const ink=new Color('#171717');const muted=new Color('#626262');const accent=new Color('#171717');
function line(stack,value,size=12,bold=false,color=ink){const t=stack.addText(String(value));t.font=bold?Font.semiboldSystemFont(size):Font.systemFont(size);t.textColor=color;t.lineLimit=1;t.minimumScaleFactor=.82;return t;}
const clock=new Date();const formatter=new DateFormatter();formatter.locale='en_US_POSIX';formatter.timeZone='Asia/Seoul';formatter.dateFormat='yyyy-MM-dd';const today=formatter.string(clock);formatter.dateFormat='HH';const hour=Number(formatter.string(clock));const date=hour>=17?new Date(Date.parse(today+'T00:00:00Z')+86400000).toISOString().slice(0,10):today;const mealLabel=mode.endsWith('-dinner')&&hour>=13&&hour<17?'석식':'중식';const mealOnly=mode.startsWith('meal');let data,stale=false;const valid=/^https?:\/\/[^\s|]+$/.test(base);
if(valid){const file=fm.joinPath(fm.documentsDirectory(),`SchoolDay-${encodeURIComponent(base).replace(/%/g,'_')}-${date}.json`);try{const req=new Request(`${base}/data.json${args.widgetAction?.id==='refresh'?'?refresh='+Date.now():''}`);req.timeoutInterval=15;const snapshot=await req.loadJSON();data=snapshot.days?.[date];if(!data||!data.timetable||!data.meals)throw Error('invalid');if(data.timetable.status==='error'||data.meals.status==='error'){if(fm.fileExists(file)){const old=JSON.parse(fm.readString(file));for(const k of ['meals','timetable'])if(data[k].status==='error'&&old.grade===data.grade&&old.cls===data.cls&&old[k].status!=='error'){data[k]=old[k];stale=true;}}}if(data.timetable.status!=='error'||data.meals.status!=='error')fm.writeString(file,JSON.stringify({...data,widgetStale:stale}));}catch{try{if(fm.fileExists(file)){data=JSON.parse(fm.readString(file));stale=true;}}catch{}}}
const delayed=!!data&&Date.now()-Date.parse(data.generatedAt)>3*3600000;
const family=config.widgetFamily||'medium';const accessory=family.startsWith('accessory');const lunch=data?.meals.items.find(x=>x.name===mealLabel);const lessons=data?.timetable.items||[];
// Use the available space for content, not flexible spacers inside each row.
const showLessons=!mealOnly,showMeal=mode!=='timetable';
const combined=showLessons&&showMeal,small=family==='small',large=family==='large';
const compactMeal=small&&mealOnly;
const refined=small||family==='medium';
if(refined)w.setPadding(12,13,12,13);
else if(valid)w.url=base;
const menu=(lunch?.items||[]).map(item=>item.replace(/\s*\([\d.]+\)\s*$/,'').trim()).filter(Boolean);
const status=stale||data?.widgetStale?'저장본':delayed?'갱신 지연':'';
const dayName=['일','월','화','수','목','금','토'][new Date(date+'T00:00:00Z').getUTCDay()];
const dateLabel=date.slice(5).replace('-','.')+' ('+dayName+')';
if(accessory){
  line(w,dateLabel,11,true,accent);
  line(w,!valid?'설정 필요':!data?'조회 실패':mealOnly?(menu.slice(0,2).join(' · ')||mealLabel+' 없음'):(lessons.map(x=>x.subject+(x.teacher?' '+x.teacher:'')).join(' · ')||'수업 없음'),12);
  if(valid&&data&&combined&&family==='accessoryRectangular')line(w,menu.slice(0,2).join(' · ')||mealLabel+' 없음',10);
  if(status)line(w,status,9,false,muted);
}else if(refined&&valid&&data){
  const pad=typeof Device.isPad==='function'&&Device.isPad();
  const padShift=pad&&showLessons?5:0;
  const phoneShift=!pad&&small&&!combined&&showLessons?2:0;
  w.spacing=0;
  const header=w.addStack();header.layoutHorizontally();header.centerAlignContent();
  if(padShift)header.addSpacer(padShift);
  const dateTap=header.addStack();dateTap.layoutHorizontally();
  line(dateTap,dateLabel,small?14:15,true);
  if(typeof dateTap.setAction==='function'){
    try{dateTap.setAction('새로고침',{id:'refresh'});}catch(e){console.warn('날짜 새로고침 설정 실패: '+e);}
  }else{console.warn('날짜 터치 새로고침에는 Scriptable 1.8 이상이 필요합니다. 위젯 편집에서 Run Script를 선택하세요.');}
  header.addSpacer();
  if(!combined&&(!small||mealOnly))line(header,mealOnly?mealLabel:'시간표',11,true,muted);
  if(status){header.addSpacer(4);line(header,status,9,false,muted);}
  w.addSpacer(6);
  const limit=small&&combined?7:8;
  function entries(items,format){
    if(!items.length)return [];
    if(items.length<=limit)return items.map(format);
    return [...items.slice(0,limit-1).map(format),{subject:'외 '+(items.length-limit+1)+'개',label:'외 '+(items.length-limit+1)+'개',period:'',teacher:''}];
  }
  const schedule=entries(lessons,x=>({period:String(x.period),subject:x.subject+(x.changed?' *':''),teacher:x.teacher||''}));
  const meals=entries(menu,x=>({label:x}));
  const count=Math.max(showLessons?schedule.length:0,showMeal?meals.length:0,1);
  const mediumCombined=!small&&combined;
  const font=small&&combined?(count>=7?9:10):count>=8?12:small?14:pad&&mediumCombined?15:pad?14:13;
  const spacing=count>=8?0:small&&combined?1:pad&&mediumCombined&&count===7?1:count===7?2:count===6?3:4;
  // True vertical columns: each column computes its natural width once.
  // Matching font metrics keep the period, subject, teacher and meal rows aligned.
  const body=w.addStack();body.layoutHorizontally();body.topAlignContent();body.spacing=0;
  function column(parent){const c=parent.addStack();c.layoutVertically();c.spacing=0;return c;}
  function list(parent){const c=column(parent);c.spacing=spacing;return c;}
  function heading(parent,label){if(combined){line(parent,label,11,true,muted);parent.addSpacer(3);}}
  function drawSchedule(parent){
    const c=column(parent);heading(c,'시간표');
    if(!schedule.length){line(c,data.timetable.status==='error'?'조회 실패':'수업 없음',font);return;}
    const table=c.addStack();table.layoutHorizontally();table.topAlignContent();table.spacing=0;
    const numbers=list(table);
    table.addSpacer(small&&combined?2:7);
    const subjects=list(table);
    const hasTeacher=schedule.some(x=>x.teacher);
    if(hasTeacher)table.addSpacer(small&&combined?2:small?9:18);
    const teachers=hasTeacher?list(table):null;
    for(const x of schedule){
      line(numbers,x.period||'\u00a0',font,false,muted);
      const subjectText=line(subjects,x.subject,font,true);
      if(small&&!combined)subjectText.font=Font.mediumSystemFont(font);
      if(teachers)line(teachers,x.teacher||'\u00a0',font,false,muted);
    }
  }
  function drawMeals(parent){
    const c=column(parent);heading(c,mealLabel);
    if(!meals.length){line(c,data.meals.status==='error'?'조회 실패':mealLabel+' 없음',font);return;}
    const rows=list(c);for(const x of meals)line(rows,x.label,font);
  }
  if(showLessons){if(phoneShift||padShift)body.addSpacer(phoneShift||(padShift+7));drawSchedule(body);}
  if(combined){
    if(small)body.addSpacer(5);
    else{
      body.addSpacer();
      const rule=body.addStack();rule.layoutVertically();rule.size=new Size(1,0);rule.backgroundColor=new Color('#e5e5e5');rule.addSpacer();
      body.addSpacer(23);
    }
  }
  if(showMeal)drawMeals(body);
  // Keep the timetable intrinsic; unused width belongs outside its three columns.
  if(!combined||mediumCombined)body.addSpacer();
  if(padShift&&mediumCombined)body.addSpacer(padShift);
  // The medium divider owns the remaining vertical space, not a trailing spacer.
  if(!mediumCombined)w.addSpacer();
}else{
  w.spacing=0;
  const header=w.addStack();header.layoutHorizontally();header.centerAlignContent();
  line(header,dateLabel,small?14:15,true);
  header.addSpacer();
  if(!combined)line(header,mealOnly?mealLabel:'시간표',11,!compactMeal,muted);
  if(status){header.addSpacer(4);line(header,status,9,false,muted);}
  w.addSpacer(compactMeal?7:small?5:4);
  if(!valid||!data){
    line(w,!valid?'위젯 설정 필요':'데이터 조회 실패',13,true);
    w.addSpacer(3);line(w,!valid?'URL|both':'데이터 배포를 확인하세요.',11,false,muted);
  }else{
    const maxRows=large?14:small&&combined?7:8;
    const count=Math.max(showLessons?lessons.length:0,showMeal?menu.length:0,1);
    const crowded=count>=8;
    const font=large?17:small&&combined?10.5:crowded?12:small?14:13;
    const teacherFont=large?14:small&&combined?8.5:crowded?10:11;
    const gap=large?4:compactMeal?(count>=8?0:count===7?2:count===6?3:4):small&&combined?1:crowded?0:1;
    const periodWidth=small&&combined?10:large?22:16;
    const subjectWidth=small&&combined?27:large?76:small?56:62;
    const teacherGap=small&&combined?2:5;
    const body=w.addStack();
    if(combined){body.layoutHorizontally();body.topAlignContent();}
    else body.layoutVertically();
    const heading=(stack,label)=>{if(combined){line(stack,label,small?10:11,true,muted);stack.addSpacer(2);}};
    function rows(stack,items,draw){
      const list=stack.addStack();list.layoutVertically();list.spacing=gap;
      const truncated=items.length>maxRows;
      const visible=items.slice(0,truncated?maxRows-1:maxRows);
      visible.forEach(x=>draw(list,x));
      if(truncated)line(list,'외 '+(items.length-visible.length)+'개',10,false,muted);
    }
    if(showLessons){
      const col=body.addStack();col.layoutVertically();
      // Fixed timetable width prevents period rows from pushing the meal column away.
      if(combined)col.size=new Size(small?68:large?168:137,0);
      heading(col,'시간표');
      if(!lessons.length)line(col,data.timetable.status==='error'?'조회 실패':'수업 없음',font);
      rows(col,lessons,(list,x)=>{
        const row=list.addStack();row.layoutHorizontally();row.centerAlignContent();row.spacing=0;
        const period=row.addStack();period.size=new Size(periodWidth,0);
        line(period,String(x.period),small&&combined?9:11,true,muted);
        const subject=row.addStack();subject.size=new Size(subjectWidth,0);
        line(subject,x.subject+(x.changed?' *':''),font,true);
        if(x.teacher){row.addSpacer(teacherGap);line(row,x.teacher,teacherFont,false,muted);}
      });
    }
    if(showMeal){
      if(combined)body.addSpacer(small?5:large?18:10);
      const col=body.addStack();col.layoutVertically();
      heading(col,mealLabel);
      if(!menu.length)line(col,data.meals.status==='error'?'조회 실패':mealLabel+' 없음',font);
      rows(col,menu,(list,item)=>line(list,item,font));
    }
    w.addSpacer();
  }
}
const kstMidnight=Date.parse(today+'T00:00:00+09:00');const boundaries=[13,17,24].map(h=>kstMidnight+h*3600000).filter(t=>t>Date.now());w.refreshAfterDate=new Date(Math.min(Date.now()+15*60000,...boundaries));if(config.runsInWidget)Script.setWidget(w);else await w.presentMedium();Script.complete();
