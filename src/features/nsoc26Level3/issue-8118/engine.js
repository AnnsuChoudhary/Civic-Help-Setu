import { hasSensitiveContent } from './privacy.js';

export const normalize = (value = '') => String(value ?? '').normalize('NFKC').replace(/[\u0000-\u001F\u007F]/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
export const clean = (value = '', limit = 500) => String(value ?? '').replace(/[\u0000-\u001F\u007F]/g,' ').replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,limit);
export function validDate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(String(value||'')))return false;const d=new Date(value+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;}
export function safeSource(value){try{const u=new URL(String(value||''));return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}
export function validate(values,config,today=new Date().toISOString().slice(0,10)){
 const errors={};
 for(const field of config.fields){const value=clean(values[field.name]||'',field.maxLength||500);
  if(field.required&&!value)errors[field.name]='This field is required.';
  if(!value)continue;
  if(field.type==='date'&&(!validDate(value)||value>today))errors[field.name]='Enter a valid date that is not in the future.';
  if(field.type==='url'&&!safeSource(value))errors[field.name]='Use a credential-free HTTPS source URL.';
  if(field.type==='select'&&!(field.options||[]).includes(value))errors[field.name]='Choose one of the listed options.';
  if(field.type==='textarea'&&hasSensitiveContent(value))errors[field.name]='Remove personal identifiers, phone numbers, email addresses, OTPs and confidential details.';
 }
 return {valid:Object.keys(errors).length===0,errors};
}
export function duplicateKey(values,config){return (config.duplicateFields||[]).map((key)=>normalize(values[key])).join('|');}
export function findDuplicate(records,values,config){const key=duplicateKey(values,config);if(!key||key===(config.duplicateFields||[]).map(()=> '').join('|'))return null;return records.find((record)=>duplicateKey(record.fields||{},config)===key)||null;}
export function createDraft(values,config,now=new Date()){
 const fields=Object.fromEntries(config.fields.map((field)=>[field.name,clean(values[field.name]||'',field.maxLength||500)]));
 return {id:'local-'+now.getTime().toString(36)+'-'+Math.random().toString(36).slice(2,7),issue:config.issue,status:'unverified',fields,createdAt:now.toISOString(),updatedAt:now.toISOString(),history:[{from:null,to:'unverified',at:now.toISOString(),actor:'local-user',action:'draft-created'}],provenance:{sourceUrl:fields.sourceUrl||'',jurisdiction:fields.jurisdiction||fields.district||'',origin:'browser-local-draft'}};
}
export function freshness(record,config,today=new Date().toISOString().slice(0,10)){const date=record?.fields?.[config.freshnessField];if(!date||!validDate(date)||date>today)return 'unknown';const age=Math.floor((Date.parse(today+'T00:00:00Z')-Date.parse(date+'T00:00:00Z'))/86400000);return age>(config.staleAfterDays||30)?'stale':'current';}
export function stats(records,config,today){return records.reduce((out,record)=>{out.total++;out[record.status]=(out[record.status]||0)+1;out[freshness(record,config,today)]++;return out;},{total:0,unverified:0,reviewed:0,stale:0,withdrawn:0,current:0,unknown:0});}
export function filter(records,query,status){const q=normalize(query);return records.filter((record)=>(status==='all'||record.status===status)&&(!q||normalize(Object.values(record.fields||{}).join(' ')).includes(q)));}
export function changeStatus(records,id,status,now=new Date()){if(!['unverified','reviewed','stale','withdrawn'].includes(status))return records;return records.map((record)=>record.id===id?{...record,status,updatedAt:now.toISOString(),history:[...(record.history||[]),{from:record.status,to:status,at:now.toISOString(),actor:'local-user',action:'status-changed'}]}:record);}
export function csvCell(value){let text=String(value??'').replace(/\r?\n/g,' ').replace(/"/g,'""');if(/^\s*[=+@-]/.test(text))text="'"+text;return '"'+text+'"';}
export function toCsv(records,config){const fields=config.fields;const rows=[['Record ID','Status','Created at',...fields.map((f)=>f.label)],...records.map((r)=>[r.id,r.status,r.createdAt,...fields.map((f)=>r.fields[f.name]||'')])];return rows.map((row)=>row.map(csvCell).join(',')).join('\r\n');}
export function preparationNote(values,checked,config){return [config.title,'','Preparation details:',...config.fields.map((f)=>f.label+': '+(clean(values[f.name])||'Not provided')),'','Readiness checklist:',...config.checklist.map((item)=>(checked.includes(item.id)?'[x] ':'[ ] ')+item.label),'','Next steps:',...config.steps.map((step,i)=>(i+1)+'. '+step),'','This is a browser-local preparation note. It has not been submitted, published or verified by an authority.'].join('\n');}
export function readLocal(key){try{if(typeof window==='undefined')return [];const data=JSON.parse(window.localStorage.getItem(key)||'[]');return Array.isArray(data)?data.filter((item)=>item&&item.issue):[];}catch{return [];}}
export function writeLocal(key,records){try{if(typeof window==='undefined')return false;window.localStorage.setItem(key,JSON.stringify(records));return true;}catch{return false;}}
