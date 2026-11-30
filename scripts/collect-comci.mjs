import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {cfg,today,temp} from './config.mjs';
import {addDays,monday,parseComciRows} from './core.mjs';
let output={date:today,grade:cfg.grade,cls:cfg.class,status:'error',fetchedAt:null,days:{}};
let page;
try{
 const require=createRequire(import.meta.url);
 const {default:Loader}=await import(pathToFileURL(join(dirname(require.resolve('parse-comcigan')),'loader.js')).href);
 const {load}=await import('cheerio');
 page=await Loader.load();
 let code=Number(process.env.COMCIGAN_CODE)||0;
 if(!code){const matches=(await page.search('천안오성')).filter(s=>/^천안오성고(등학교)?$/.test(s.name.trim())&&/충남|충청남도/.test(s.region));if(matches.length!==1)throw Error('학교 코드 확인 필요');code=matches[0].code;}
 const raw=await page.data(code,1);
 if(cfg.class>raw.학급수[cfg.grade]-(raw.가상학급수?.[cfg.grade]||0))throw Error('학급 확인 필요');
 const $=load(page.render(raw,cfg.grade,cfg.class));
 const rows=$('tr').toArray().flatMap(tr=>{
  const cells=$(tr).children('td');if(cells.length!==6||!cells.eq(0).hasClass('교시'))return [];
  const match=cells.eq(0).text().trim().match(/^\s*(\d+)/);if(!match)return [];
  const period=Number(match[1]);const start=String(raw.일과시간?.[period-1]||'').match(/\d{1,2}:\d{2}/)?.[0]||null;
  const days=cells.slice(1).toArray().map(c=>{const parts=($(c).html()||'').split(/<br\s*\/?\s*>/i).map(x=>load(x).text().trim());return {subject:parts.length>=2?parts[0].replace(/^[A-Z]_/,''):'',teacher:parts.length>=2?parts[1]:'',changed:$(c).hasClass('변경')};});
  return [{period,start,days}];
 });
 if(!rows.length)throw Error('교시 해석 실패');
 output={...output,status:'ok',fetchedAt:new Date().toISOString(),days:Object.fromEntries(Array.from({length:5},(_,i)=>[addDays(monday(today),i),parseComciRows(rows,i)]))};
 const all=Object.values(output.days).flat();console.log(`컴시간 수집: ${all.length}교시, 교사명 포함 ${all.filter(x=>x.teacher).length}교시`);
}catch(e){console.warn('컴시간 조회 실패:',e?.message||'unknown');}finally{page?.dispose();}
await mkdir(temp,{recursive:true});await writeFile(new URL('comci.json',temp),JSON.stringify(output));
