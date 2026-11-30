import {readFile,writeFile,mkdir,cp,rm} from 'node:fs/promises';
import {cfg,today,dates,temp} from './config.mjs';
import {buildSnapshot} from './snapshot.mjs';
async function read(name){try{return JSON.parse(await readFile(new URL(name,temp),'utf8'));}catch{return null;}}
const [neis,comci]=await Promise.all([read('neis.json'),read('comci.json')]);
const snap=buildSnapshot({cfg,today,dates,neis,comci});
if(!Object.values(snap.days).some(d=>d.meals.status!=='error'||d.timetable.status!=='error'))throw Error('모든 데이터 조회 실패: 이전 배포 유지');
const out=new URL('../dist/',import.meta.url);await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});await cp(new URL('../site/',import.meta.url),out,{recursive:true});await writeFile(new URL('data.json',out),JSON.stringify(snap));await writeFile(new URL('.nojekyll',out),'');
console.log(`Built ${dates.length} dates for ${cfg.grade}-${cfg.class}`);
