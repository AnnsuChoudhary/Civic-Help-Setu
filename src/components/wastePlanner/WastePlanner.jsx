import {useState,useEffect} from 'react';
import {Link} from 'react-router-dom';
import {useOptionalAuth} from '../../context/AuthContext';
import {wards,tasks,changes,stages,reasons,national,briefing,lookup,stale,blank,today,addChange,save,restore,summary,review} from './model';
import './planner.css';

function Select({label,options,value,change,l,empty=false}){
 return <label>{label}<select value={value} onChange={e=>change(e.target.value)}>
 {empty&&<option value="">—</option>}
 {[...new Set(options)].map(k=><option key={k} value={k}>{l[k]||k}</option>)}
 </select></label>;
}

export default function WastePlanner(){
 const [hi,setHi]=useState(false);
 const [state,setState]=useState('');
 const [district,setDistrict]=useState('');
 const [ward,setWard]=useState('');
 const [kind,setKind]=useState('');
 const [session,reset]=useState(0);
 const [offline,setOffline]=useState(!navigator.onLine);
 const user=useOptionalAuth()?.user;
 useEffect(()=>{
 const change=e=>setOffline(e.type==='offline');
 window.addEventListener('online',change);
 window.addEventListener('offline',change);
 return ()=>{window.removeEventListener('online',change);window.removeEventListener('offline',change);};
 },[]);
 const t=(en,hindi)=>hi?hindi:en;
 const l={
 other:t('Other or unsure','अन्य या अनिश्चित'),home:t('Household','घर'),society:t('Housing society','आवासीय सोसाइटी'),bulk:t('Possible bulk generator','संभावित थोक अपशिष्ट उत्पादक'),
 empty:t('Select all four fields to start.','चारों विकल्प चुनें।'),unknown:t('Ward not covered. Confirm boundaries with the municipality.','वार्ड उपलब्ध नहीं है। नगर निकाय से सीमा जाँचें।'),
 conflict:t('Records disagree. Ask the ward office to confirm the correct notice.','रिकॉर्ड अलग हैं। वार्ड कार्यालय से सही सूचना पूछें।'),
 failed:t('Lookup failed. Check the municipal source directly.','जानकारी नहीं मिली। नगर निकाय से जाँचें।'),
 checked:t('Checked','जाँचा'),stale:t('Stale or uncertain · verify again','पुराना या अनिश्चित · फिर जाँचें'),
 sort:t('Separate wet, dry, sanitary and special care waste where generated.','गीला, सूखा, स्वच्छता संबंधी और विशेष देखभाल वाला कचरा स्रोत पर अलग करें।'),
 pickup:t('Confirm collection days and separate handover instructions.','संग्रह के दिन और अलग हस्तांतरण की प्रक्रिया पूछें।'),
 fee:t('Request the current fee and penalty schedule with its effective date.','शुल्क और जुर्माना सूची की प्रभावी तारीख पूछें।'),
 bins:t('Label shared bins and brief residents and staff on separate storage.','साझा डिब्बों पर नाम लिखें और निवासियों व कर्मचारियों को समझाएँ।'),
 vendor:t('Check the collector’s authority and retain handover records privately.','संग्रहकर्ता की अनुमति जाँचें और रसीदें निजी रखें।'),
 screen:t('Review area, daily water use and waste logs with the municipality.','नगर निकाय से क्षेत्रफल, दैनिक पानी और कचरे का रिकॉर्ड जाँचें।'),
 wet:t('Confirm the wet waste processing plan and any applicable exceptions.','गीले कचरे के प्रसंस्करण और अपवादों की पुष्टि करें।'),
 register:t('Ask which registration and reporting steps apply.','लागू पंजीकरण और रिपोर्टिंग के बारे में पूछें।'),
 planning:t('Preparing','तैयारी'),asked:t('Asked ward office','वार्ड से पूछा'),working:t('In progress','कार्य जारी'),reviewed:t('Reviewed by me','मैंने जाँचा'),
 schedule:t('Pickup time','संग्रह समय'),fees:t('Fee notice','शुल्क सूचना'),collection:t('Collection method','संग्रह विधि'),boundary:t('Ward boundary','वार्ड सीमा'),
 incomplete_record:t('Location uncertainty','स्थान अनिश्चित'),correction:t('Correction','सुधार'),source_conflict:t('Conflicting sources','विरोधी स्रोत'),
 caution:t('Local validity and current rates are unknown. Confirm later amendments with the ward. No violation or liability is determined.','स्थानीय वैधता और वर्तमान दरें अज्ञात हैं। वार्ड से संशोधन पूछें। उल्लंघन या देयता तय नहीं की गई है।'),
 personal:t('Personal checklist and observations · unverified','निजी सूची और अवलोकन · अपुष्ट')
 };
 const districts=wards.filter(w=>w.state===state);
 const r=lookup(state,district,ward,kind);
 return <section id="waste-planner" className="sw-plan" aria-labelledby="sw-title" lang={hi?'hi':'en'}>
 <button className="sw-lang" lang={hi?'en':'hi'} onClick={()=>setHi(!hi)}>{hi?'English':'हिन्दी'}</button>
 <h2 id="sw-title">{t('Ward waste planner','वार्ड कचरा योजना')}</h2>
 <p>{t('Save before switching selections or leaving. Unsaved work clears.','विकल्प बदलने या पृष्ठ छोड़ने से पहले सहेजें। बिना सहेजा काम मिट जाएगा।')}</p>
 {offline&&<p role="status">{t('Offline. Keep planning here and reconnect for official links.','ऑफ़लाइन। योजना जारी रखें। लिंक के लिए इंटरनेट चाहिए।')}</p>}
 <div className="sw-grid">
 <Select empty label={t('State','राज्य')} value={state} options={[...wards.map(w=>w.state),'other']} l={l} change={v=>{setState(v);setDistrict('');setWard('');}}/>
 <Select empty label={t('District','जिला')} value={district} options={[...districts.map(w=>w.district),'other']} l={l} change={v=>{setDistrict(v);setWard('');}}/>
 <Select empty label={t('Ward','वार्ड')} value={ward} options={[...districts.filter(w=>w.district===district).map(w=>w.ward),'other']} l={l} change={setWard}/>
 <Select empty label={t('Planning for','योजना किसके लिए')} value={kind} options={Object.keys(tasks)} l={l} change={setKind}/>
 </div>
 {typeof r==='string'?<p role="status">{l[r]}</p>:<Plan key={[state,district,ward,kind,session,user?.uid,user?.id].join(':')} {...{r,l,t}} clear={()=>reset(session+1)}/>}
 </section>;
}

function Citation({s,l}){
 return <p className="sw-source"><a target="_blank" rel="noreferrer" href={s.url}>{s.title}</a> · {stale(s)?l.stale:l.checked} {s.checked}</p>;
}

function Plan({r,l,t,clear}){
 const [data,setData]=useState(blank);
 const [type,setType]=useState(changes[0]);
 const [reason,setReason]=useState(reasons[0]);
 const [message,setMessage]=useState('');
 const [feedback,setFeedback]=useState('');
 const update=patch=>setData(prev=>({...prev,...patch}));
 function record(e){
  e.preventDefault();
  try{
   update({history:addChange(data.history,e.currentTarget.elements.day.value,type)});
   setMessage(t('Observation added.','अवलोकन जोड़ा गया।'));
  }catch(err){setMessage(err.message==='duplicate'?t('Already recorded for that date.','उस तारीख में पहले दर्ज है।'):t('Check date or 100-entry limit.','तारीख या 100 प्रविष्टियों की सीमा जाँचें।'));}
 }
 function download(full){
  try{
   const text=full?save(r,data):summary(r,data,l);
   const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
   const link=document.createElement('a');
   link.href=url;link.download=full?'ward-draft.json':'ward-summary.txt';link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
   setMessage(t('Download requested.','डाउनलोड अनुरोध किया।'));
  }catch{setMessage(t('Remove sensitive details or try a different browser.','निजी विवरण हटाएँ या दूसरा ब्राउज़र चुनें।'));}
 }
 async function load(e){
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  try{
   if(file.size>32000||!/\.json$/i.test(file.name))throw Error();
   const result=restore(r,await file.text());
   setData(result.data);
   setMessage(result.changed?t('Sources changed. Check the steps again.','स्रोत बदले। चरण फिर जाँचें।'):t('Restored.','बहाल।'));
  }catch{setMessage(t('Use a matching local JSON draft up to 32 KB.','संबंधित स्थानीय JSON मसौदा चुनें (32 KB तक)।'));}
 }
 function queue(){
  try{
   const result=review(r,reason);
   if(result.ok)return setFeedback(t('Queued on this device.','इस उपकरण पर सूची में जोड़ा गया।'));
   if(result.errorCode==='DUPLICATE_REVIEW_ITEM')return setFeedback(t('Review already pending.','समीक्षा पहले से लंबित है।'));
  }catch{ /* Keep the draft available. */ }
  setFeedback(t('Queue unavailable. Try again later.','सूची अनुपलब्ध। बाद में प्रयास करें।'));
 }
 return <>
 <h3>1 · {r.authority} · {t('Ward','वार्ड')} {r.ward}</h3>
 <p>{t('Official map · check the ward list above if the map is inaccessible. Boundaries may change.','आधिकारिक नक्शा · ऊपर वार्ड सूची भी उपलब्ध है। सीमाएँ बदल सकती हैं।')}</p>
 <Citation s={r.map} l={l}/>
 <p><strong>{t('India · effective','भारत · लागू')} {national.from}</strong> · {l.sort}</p>
 <Citation s={national} l={l}/>
 {r.kind!=='home'&&<>
 <p>{t('Ask about bulk-generator duties if any threshold is reached: floor area 20,000 m², daily water use 40,000 litres or daily solid waste 100 kg. Confirm your premises category separately.','किसी भी सीमा पर थोक उत्पादक के दायित्व पूछें। क्षेत्रफल 20,000 वर्ग मीटर, प्रतिदिन पानी 40,000 लीटर या ठोस कचरा 100 किलो। परिसर की श्रेणी अलग से जाँचें।')}</p>
 <Citation s={briefing} l={l}/>
 </>}
 <h4>{t('Municipal references · historical','नगर निकाय के पुराने स्रोत')}</h4>
 <p>{r.state==='Tamil Nadu'?t('Check Chennai’s segregation and fines schedule and the council record on user charges.','चेन्नई की पृथक्करण और जुर्माना सूची तथा शुल्क का परिषद रिकॉर्ड देखें।'):t('Check Mumbai’s segregation bylaw and fines schedule. Ask the B Ward office for the applicable fee notice.','मुंबई का पृथक्करण उपनियम और जुर्माना सूची देखें। बी वार्ड से लागू शुल्क सूचना माँगें।')}</p>
 <Citation s={r.rules} l={l}/><Citation s={r.fees} l={l}/>
 <p className="sw-note">{l.caution}</p>
 <h3>2 · {l[r.kind]}</h3>
 <fieldset><legend>{l.personal}</legend>
 {tasks[r.kind].map(k=><label key={k}><input type="checkbox" checked={data.done.includes(k)} onChange={e=>update({done:e.target.checked?[...data.done,k]:data.done.filter(id=>id!==k)})}/>{l[k]}</label>)}
 </fieldset>
 <Select label={t('My stage','मेरा चरण')} options={stages} value={data.stage} change={stage=>update({stage})} l={l}/>
 <h3>3 · {t('Ward change history','वार्ड परिवर्तन इतिहास')}</h3>
 <p>{t('No ward-specific amendments verified here. Record observed changes separately and ask for the dated notice.','यहाँ वार्ड संशोधन की पुष्टि नहीं हुई है। देखे गए बदलाव अलग लिखें और तारीख वाली सूचना माँगें।')}</p>
 <form onSubmit={record}>
 <div className="sw-grid"><label>{t('Observed on','अवलोकन तारीख')}<input name="day" type="date" required max={today()}/></label>
 <Select label={t('Change','बदलाव')} value={type} options={changes} change={setType} l={l}/></div>
 <button>{t('Add observation','अवलोकन जोड़ें')}</button>
 </form>
 <ol>{data.history.map((e,i)=><li key={e.date+e.type}>{e.date} · {l[e.type]} <button onClick={()=>update({history:data.history.filter(item=>item!==e)})}>{t('Remove','हटाएँ')} {i+1}</button></li>)}</ol>
 <label>{t('Private note · omit names, addresses and IDs','निजी टिप्पणी · नाम, पते और पहचान न लिखें')}<textarea autoComplete="off" spellCheck={false} maxLength={400} value={data.note} onChange={e=>update({note:e.target.value})}/></label>
 <p>{t('Memory only until downloaded. Private JSON contains readable notes until deleted. Review the dates and ward before sharing a summary.','डाउनलोड तक केवल मेमोरी में। निजी JSON मिटाने तक टिप्पणियाँ पढ़ी जा सकती हैं। साझा करने से पहले तारीख और वार्ड जाँचें।')}</p>
 <button onClick={()=>download(true)}>{t('Save private draft','निजी मसौदा सहेजें')}</button>
 <button onClick={()=>download(false)}>{t('Summary without note','बिना टिप्पणी सारांश')}</button>
 <button onClick={clear}>{t('Clear plan','योजना मिटाएँ')}</button>
 <label>{t('Replace plan with local JSON','स्थानीय JSON से योजना बदलें')}<input type="file" accept=".json" onChange={load}/></label>
 <p role="status">{message}</p>
 <details><summary>{t('Request human review','मानव समीक्षा माँगें')}</summary>
 <p>{t('Only area, category, source and reason enter the local Review tab. Save before leaving. No municipal submission.','स्थानीय समीक्षा में केवल क्षेत्र, श्रेणी, स्रोत और कारण जाएँगे। जाने से पहले सहेजें। नगर निकाय को कुछ नहीं भेजा जाता।')}</p>
 <Select label={t('Reason','कारण')} value={reason} options={reasons} change={setReason} l={l}/>
 <button onClick={queue}>{t('Queue locally','स्थानीय सूची में जोड़ें')}</button>
 <p role="status">{feedback}</p>
 <Link to="/environmental-consultation-builder">{t('Environmental consultation · Review','पर्यावरण परामर्श · समीक्षा')}</Link>
 </details>
 </>;
}
