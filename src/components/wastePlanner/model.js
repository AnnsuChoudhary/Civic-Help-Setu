import {scanSensitiveConsultationInput,submitHumanReviewItem} from '../../services/environmentalConsultationService';

const checked='2026-12-23';
export const national={title:'MoEFCC · Solid Waste Management Rules 2026',from:'2026-04-01',until:null,checked,
 url:'https://static.pib.gov.in/WriteReadData/specificdocs/documents/2026/jan/doc2026129773501.pdf#page=84'};
export const briefing={title:'PIB · Bulk waste generators',checked,url:'https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2219676&lang=2&reg=3'};
const chennai={state:'Tamil Nadu',district:'Chennai',authority:'Greater Chennai Corporation · Zone I',from:null,until:null,
 rules:{title:'GCC · SWM · Schedule V',checked,url:'https://chennaicorporation.gov.in/images/swm_bye_laws.pdf#page=19'},
 fees:{title:'GCC · Council 2019 · §6.2',checked,url:'https://chennaicorporation.gov.in/council/resolution/Council%20Resolution%2028.02.2019.pdf#page=303'},
 map:{title:'GCC · 2026',checked,url:'https://chennaicorporation.gov.in/gcc/pdf/CDMP%20DIRECTORY%202026.pdf#page=6'}};
export const wards=[
 {...chennai,ward:'1'}, {...chennai,ward:'2'},
 {state:'Maharashtra',district:'Mumbai City',ward:'B',authority:'BMC · B Ward · Assistant Engineer (SWM)',from:null,until:null,
 rules:{title:'BMC · 2006 · §5',checked,url:'https://portal.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/Solid%20Waste%20Management/Docs/Bye%20laws/02%20Greater%20Mumbai%20Cleanliness%20Byelaws%20-%202006.pdf#page=1'},
 fees:{title:'BMC · B Ward SWM office',checked,url:'https://portal.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/Wards/Assistant%20Commissioner%20%28B-Ward%29/RTI%20Manuals/AE%28SWM%29Bward.pdf#page=6'},
 map:{title:'BMC · B Ward · 1991',checked,url:'https://www.mcgm.gov.in/irj/go/km/docs/documents/MCGM%20Department%20List/Chief%20Engineer%20%28Development%20Plan%29/Sanctioned%20Revised%20Development%20Plan%201991/B_WARD.pdf#page=1'}}
];
export const tasks={
 home:['sort','pickup','fee'],
 society:['sort','bins','vendor','screen','fee'],
 bulk:['sort','screen','wet','register','vendor','fee']
};
export const stages=['planning','asked','working','reviewed'];
export const reasons=['incomplete_record','correction','source_conflict'];
export const changes=['schedule','fees','collection','boundary'];
export function lookup(state,district,ward,kind,records=wards){
 if(!state||!district||!ward||!kind)return 'empty';
 if(!Array.isArray(records)||!Object.hasOwn(tasks,kind))return 'failed';
 const matches=records.filter(r=>r?.state===state&&r.district===district&&r.ward===ward);
 if(matches.length!==1)return matches.length?'conflict':'unknown';
 const r=matches[0];
 if(!r.authority||![r.map,r.rules,r.fees].every(s=>/^https:\/\/(?:chennaicorporation|(?:portal|www)\.mcgm)\.gov\.in\//.test(s?.url)))return 'failed';
 return {...r,kind};
}
export function today(now=Date.now()){return new Date(now+330*60000).toISOString().slice(0,10);}
function valid(d){return typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;}
export function stale(s,day=today()){
 return !valid(s.checked)||s.checked>day||Date.parse(day)-Date.parse(s.checked)>=90*86400000||
 Boolean(s.from&&(!valid(s.from)||s.from>day)||s.until&&(!valid(s.until)||s.until<day));
}
export const sources=r=>[national,briefing,r.rules,r.fees,r.map];
export const blank=()=>({stage:'planning',done:[],note:'',history:[]});
export function addChange(list,date,type){
 if(!valid(date)||date>today()||!changes.includes(type)||list.length>=100)throw Error('invalid');
 if(list.some(item=>item.date===date&&item.type===type))throw Error('duplicate');
 return [...list,{date,type}].sort((a,b)=>b.date.localeCompare(a.date));
}
function validate(r,data){
 const {stage,done,note,history}=data;
 if(!stages.includes(stage)||!Array.isArray(done)||done.some(k=>!tasks[r.kind].includes(k))||new Set(done).size!==done.length||
 typeof note!=='string'||note.length>400||scanSensitiveConsultationInput(note).blocked||/@|\d{8}|\b(otp|password)\b/i.test(note)||!Array.isArray(history))throw Error('invalid');
 return {stage,done,note,history:history.reduce((list,item)=>addChange(list,item.date,item.type),[])};
}
const identity=r=>[r.state,r.district,r.ward,r.kind].join('/');
const revision=r=>JSON.stringify([r.authority,r.from,r.until,sources(r),tasks[r.kind]]);
export function save(r,data){
 return JSON.stringify({schema:1,key:identity(r),revision:revision(r),data:validate(r,data)});
}
export function restore(r,text){
 const d=JSON.parse(text);
 if(d.schema!==1||d.key!==identity(r)||typeof d.revision!=='string')throw Error('invalid');
 const data=validate(r,d.data);
 const changed=d.revision!==revision(r);
 return {changed,data:changed?{...data,done:[],stage:'planning'}:data};
}
export function summary(r,data,l){
 const {stage,done,history}=validate(r,data);
 return [identity(r),r.authority,l[stage],l.caution,l.personal,
 ...tasks[r.kind].map(k=>(done.includes(k)?'[x] ':'[ ] ')+l[k]),
 ...history.map(e=>e.date+' · '+l[e.type]),
 ...sources(r).map(s=>[s.title,s.checked,stale(s)?l.stale:l.checked,s.url].join(' · '))].join('\n');
}
export function review(r,reason,storage){
 if(!reasons.includes(reason))throw Error('invalid');
 const action={incomplete_record:'Confirm ward boundary',correction:'Correct local instructions',source_conflict:'Compare conflicting sources'};
 return submitHumanReviewItem({jurisdictionCode:'SWM-'+identity(r),targetType:reason,impactDomain:'waste',
 summary:[action[reason],r.district,r.ward,r.rules.checked].join(' · '),officialSourceUrl:r.rules.url},storage);
}
