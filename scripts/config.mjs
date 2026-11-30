import {readFile} from 'node:fs/promises';
import {kstDate,addDays,validDate} from './core.mjs';
export const cfg=JSON.parse(await readFile(new URL('../config.json',import.meta.url),'utf8'));
if(![1,2,3].includes(cfg.grade)||!Number.isInteger(cfg.class)||cfg.class<1||cfg.class>30||![cfg.pastDays,cfg.futureDays].every(v=>Number.isInteger(v)&&v>=0&&v<=31))throw Error('Invalid config.json');
export const today=process.env.SNAPSHOT_DATE||kstDate();
if(!validDate(today))throw Error('Invalid snapshot date');
export const dates=Array.from({length:cfg.pastDays+cfg.futureDays+1},(_,i)=>addDays(today,i-cfg.pastDays));
export const temp=new URL('../.cache/',import.meta.url);
