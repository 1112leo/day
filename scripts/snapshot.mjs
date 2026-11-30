import {SCHOOL,canUseComci} from './core.mjs';
function result(source,record,date){const items=record?.days?.[date];return {source,status:record?.status==='ok'&&Array.isArray(items)?(items.length?'ok':'empty'):'error',items:Array.isArray(items)?items:[],fetchedAt:record?.fetchedAt||null};}
export function buildSnapshot({cfg,today,dates,neis,comci,now=new Date()}){
 const valid=r=>r?.date===today&&r.grade===cfg.grade&&r.cls===cfg.class;
 if(!valid(neis))neis=null;if(!valid(comci))comci=null;
 const days={};
 for(const date of dates){
  const warnings=[];const meals=result('NEIS',neis?.meals,date);let timetable=result('NEIS',neis?.timetable,date);
  if(canUseComci(date,today)){const c=result('COMCIGAN',comci,date);if(c.status==='ok')timetable=c;else warnings.push(timetable.status==='error'?'컴시간·나이스 시간표 조회 실패':'컴시간 조회 불가 또는 빈 시간표 · 나이스 기준');}
  days[date]={school:SCHOOL.name,date,grade:cfg.grade,cls:cfg.class,meals,timetable,warnings,generatedAt:now.toISOString()};
 }
 return {version:1,school:SCHOOL.name,grade:cfg.grade,cls:cfg.class,generatedAt:now.toISOString(),days};
}
