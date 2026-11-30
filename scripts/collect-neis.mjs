import {mkdir,writeFile} from 'node:fs/promises';
import {SCHOOL,parseMeal,parseNeisSchedule} from './core.mjs';
import {cfg,dates,today,temp} from './config.mjs';
const key=process.env.NEIS_API_KEY;
const compact=d=>d.replaceAll('-','');
async function fetchRows(endpoint,params){
 if(!key)throw Error('NEIS_API_KEY missing');
 const all=[];
 for(let p=1;p<=50;p++){
  const u=new URL('https://open.neis.go.kr/hub/'+endpoint);
  u.search=new URLSearchParams({KEY:key,Type:'json',pIndex:String(p),pSize:'1000',ATPT_OFCDC_SC_CODE:SCHOOL.office,SD_SCHUL_CODE:SCHOOL.code,...params});
  const r=await fetch(u,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('NEIS HTTP '+r.status);
  const json=await r.json(),groups=json[endpoint],head=groups?.[0]?.head;
  const result=json.RESULT||head?.find(x=>x.RESULT)?.RESULT;
  if(result?.CODE==='INFO-200')return all;
  const rows=groups?.[1]?.row;if(result?.CODE!=='INFO-000'||!Array.isArray(rows))throw Error('NEIS rejected request');
  all.push(...rows);const total=Number(head?.find(x=>'list_total_count'in x)?.list_total_count);
  if(rows.length<1000||(Number.isFinite(total)&&all.length>=total))return all;
 }
 throw Error('NEIS pagination limit');
}
async function collect(endpoint,params,field,parse){
 try{const rows=await fetchRows(endpoint,params);const at=new Date().toISOString();return {status:'ok',fetchedAt:at,days:Object.fromEntries(dates.map(d=>[d,parse(rows.filter(r=>String(r[field])===compact(d)))]))};}
 catch(e){console.error(endpoint+': 조회 실패 (인증키/네트워크/API 상태 확인)');return {status:'error',fetchedAt:null,days:{}};}
}
const first=compact(dates[0]),last=compact(dates.at(-1));
const [meals,timetable]=await Promise.all([
 collect('mealServiceDietInfo',{MLSV_FROM_YMD:first,MLSV_TO_YMD:last},'MLSV_YMD',parseMeal),
 collect('hisTimetable',{TI_FROM_YMD:first,TI_TO_YMD:last,GRADE:String(cfg.grade),CLASS_NM:String(cfg.class)},'ALL_TI_YMD',parseNeisSchedule)
]);
await mkdir(temp,{recursive:true});await writeFile(new URL('neis.json',temp),JSON.stringify({date:today,grade:cfg.grade,cls:cfg.class,meals,timetable}));
if(meals.status==='error'||timetable.status==='error')console.warn('NEIS 일부 또는 전체 실패: 빌드에서 오류를 표시합니다.');
