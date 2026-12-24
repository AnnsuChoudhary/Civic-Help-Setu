import { useEffect, useState } from 'react';
import { areas, later, routes, steps, validPlan } from './plan';
import './planner.css';

const toggle = (list, id) => list.includes(id) ? list.filter(value => value !== id) : [...list, id];

function Guidance({ entry, lang }) {
  if (!entry) return null;
  const [[label, url]] = entry;
  return <p>{entry[lang + 1]} <a target="_blank" rel="noreferrer" href={url}>{label}</a> · {lang ? 'जाँचा गया' : 'Checked'} 2026-12-24</p>;
}

function Checklist({ plan, lang, change }) {
  const { area, tasks, done } = plan;
  const local = routes[area];
  return <article>
    <h2>{areas[area][lang]}</h2>
    <p>{lang ? 'ये तैयारी के सुझाव हैं। केवल लागू काम चुनें।' : 'These are planning prompts. Use only what applies.'}</p>
    {local ? <Guidance entry={local.help} lang={lang} /> :
      <p>{lang ? 'स्थानीय नियम अज्ञात हैं। अस्पताल के सहायता कक्ष या नगर निकाय से सुलभ सहायता और सही पंजीयक पूछें।' : 'Local rules unverified. Ask the hospital help desk or municipal office for accessible assistance and the correct registrar.'}</p>}
    {[false, true].map(after => {
      const group = Object.keys(steps).filter(id => tasks.includes(id) && later.includes(id) === after);
      if (!group.length) return null;
      return <section key={String(after)}>
        <h3>{after ? (lang ? 'बाद में' : 'Later administration') : (lang ? 'पहले ध्यान दें' : 'First arrangements')}</h3>
        {group.map(id => <div className="bp-step" key={id}>
          <label><input type="checkbox" checked={done.includes(id)} disabled={!change}
            onChange={() => change?.({ ...plan, done: toggle(done, id) })} /> {steps[id][lang]}</label>
          <Guidance entry={local?.[id]} lang={lang} />
          {id === 'register' && <Guidance entry={local?.home} lang={lang} />}
        </div>)}
      </section>;
    })}
    <button type="button" disabled={!tasks.length} className="btn btn-secondary" onClick={() => window.print()}>{lang ? 'सूची प्रिंट करें' : 'Print checklist'}</button>
  </article>;
}

async function request(body) {
  const response = await fetch('/api/bereavement', {
    method: 'POST', credentials: 'omit', cache: 'no-store',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error();
  return response.json();
}

function SharedView({ code, lang, close }) {
  const [plan, setPlan] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let timer;
    async function check() {
      try {
        const result = await request({ action: 'read', code });
        if (!validPlan(result.plan)) throw new Error();
        if (active) {
          setPlan(result.plan);
          timer = setTimeout(check, 15000);
        }
      } catch {
        if (active) {
          setPlan(null);
          setFailed(true);
        }
      }
    }
    check();
    return () => { active = false; clearTimeout(timer); };
  }, [code]);
  return <>
    <button type="button" className="btn btn-secondary" onClick={close}>{lang ? 'बंद करें' : 'Close shared view'}</button>
    {failed ? <p role="alert">{lang ? 'कोड गलत, समाप्त या रद्द हो सकता है। कनेक्शन जाँचें।' : 'Unavailable. Check your connection. The code may be invalid, expired or revoked.'}</p>
      : plan ? <Checklist plan={plan} lang={lang} /> : <p role="status">{lang ? 'जाँच जारी है…' : 'Checking access…'}</p>}
  </>;
}

function Sharing({ plan, lang, open }) {
  const [consent, setConsent] = useState(null);
  const [codes, setCodes] = useState(null);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const t = (en, hi) => lang ? hi : en;
  async function send(revocation) {
    setBusy(true);
    setMessage('');
    try {
      if (revocation) {
        const result = await request({ action: 'revoke', code: revocation });
        if (!result.revoked) throw new Error();
        if (codes?.revoke === revocation) setCodes(null);
        setInput('');
        setMessage('revoked');
      } else {
        const result = await request({ action: 'create', consent: consent === plan, plan });
        if (!result.access || !result.revoke) throw new Error();
        setCodes(result);
        setConsent(null);
      }
    } catch {
      setMessage('error');
    } finally {
      setBusy(false);
    }
  }
  return <section className="bp-private">
    <h2>{t('Share by choice', 'इच्छानुसार साझा करें')}</h2>
    <p>{t('Anyone with the view code can read this snapshot for up to 24 hours. Later edits stay private. Keep the revoke code separately before leaving. Revocation blocks new access but cannot recall copies.', 'देखने का कोड रखने वाला कोई भी व्यक्ति 24 घंटे तक यह प्रति देख सकता है। बाद के बदलाव निजी रहेंगे। जाने से पहले रद्द करने का कोड अलग रखें। रद्द करने से नई पहुँच रुकेगी, बनी हुई प्रतियाँ नहीं मिटेंगी।')}</p>
    {codes ? <>
      <label>{t('View code to share', 'साझा करने का कोड')}<input readOnly value={codes.access} /></label>
      <label>{t('Private revoke code', 'निजी रद्द कोड')}<input readOnly value={codes.revoke} /></label>
      <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => send(codes.revoke)}>{t('Revoke access', 'पहुँच रद्द करें')}</button>
    </> : validPlan(plan) && <>
      <label key={JSON.stringify(plan)}><input type="checkbox" checked={consent === plan}
        onChange={e => setConsent(e.target.checked ? plan : null)} /> {t('I agree to store and share the selected area, tasks and completion marks only.', 'मैं केवल क्षेत्र, चुने काम और पूर्णता चिह्न सहेजने और साझा करने से सहमत हूँ।')}</label>
      <button type="button" className="btn btn-secondary" disabled={busy || consent !== plan}
        onClick={() => send()}>{t('Create view code', 'कोड बनाएँ')}</button>
    </>}
    <label>{t('Enter a view or revoke code', 'देखने या रद्द करने का कोड डालें')}
      <input autoComplete="off" spellCheck={false} value={input} maxLength={97} onChange={e => setInput(e.target.value.trim())} />
    </label>
    <button type="button" className="btn btn-secondary" disabled={busy || !/^[a-f0-9]{48}$/.test(input)} onClick={() => { open(input); setInput(''); }}>{t('Open shared checklist', 'साझा सूची खोलें')}</button>
    <button type="button" className="btn btn-secondary" disabled={busy || !/^[a-f0-9]{48}\.[a-f0-9]{48}$/.test(input)} onClick={() => send(input)}>{t('Revoke using code', 'कोड से रद्द करें')}</button>
    <p role="status">{busy ? t('Please wait…', 'कृपया रुकें…') : message === 'error' ? t('Could not confirm. Check the code and connection before retrying.', 'पुष्टि नहीं हुई। कोड और कनेक्शन जाँचें।') : message === 'revoked' && t('Access revoked.', 'पहुँच रद्द हुई।')}</p>
  </section>;
}

const empty = { area: '', tasks: [], done: [] };
export default function Planner() {
  const [lang, setLang] = useState(0);
  const [plan, setPlan] = useState(empty);
  const [notes, setNotes] = useState('');
  const [view, setView] = useState('');
  const t = (en, hi) => lang ? hi : en;
  return <div className="container section bp" lang={lang ? 'hi' : 'en'}>
    <button className="btn btn-secondary" type="button" onClick={() => setLang(1 - lang)}>{t('हिन्दी', 'English')}</button>
    <h1>{t('Funeral and bereavement checklist', 'अंतिम संस्कार और शोक सहायता सूची')}</h1>
    <p>{t('We are sorry for your loss. Take one step at a time. This page does not book services or notify offices.', 'आपके दुख में हम आपके साथ हैं। एक बार में एक कदम उठाएँ। यह पृष्ठ बुकिंग या सूचना नहीं भेजता।')}</p>
    {view && <SharedView code={view} lang={lang} close={() => setView('')} />}
    <div hidden={Boolean(view)}>
      <section className="bp-private">
        <label>{t('Where did the death occur?', 'मृत्यु कहाँ हुई?')}
          <select value={plan.area} onChange={e => { setPlan({ ...empty, area: e.target.value }); setNotes(''); }}>
            <option value="">{t('Choose area', 'क्षेत्र चुनें')}</option>
            {Object.entries(areas).map(([id, names]) => <option key={id} value={id}>{names[lang]}</option>)}
          </select>
        </label>
        <p>{t('Changing area clears the local draft. Existing shared copies must be revoked separately.', 'क्षेत्र बदलने पर निजी मसौदा मिटेगा। साझा प्रति अलग से रद्द करें।')}</p>
        {plan.area && <fieldset><legend>{t('Select tasks to include', 'काम चुनें')}</legend>
          {Object.keys(steps).map((id, i) => <label key={id}><input type="checkbox" checked={plan.tasks.includes(id)}
            onChange={() => setPlan({ ...plan, tasks: toggle(plan.tasks, id), done: plan.done.filter(value => value !== id) })} />
            {' '}{(lang ? ['कागज़', 'वैकल्पिक परिवहन', 'वैकल्पिक स्थल', 'पंजीकरण', 'प्रमाणपत्र', 'अन्य सूचनाएँ'] : ['Release paperwork', 'Optional transport', 'Optional facility', 'Registration', 'Certificate', 'Other notifications'])[i]}</label>)}
        </fieldset>}
      </section>
      {plan.area && <Checklist plan={plan} lang={lang} change={setPlan} />}
      <section className="bp-private">
        <label>{t('Private reminders • Leave out names, identity numbers and medical details. Notes disappear on leaving and are never printed or shared.', 'निजी नोट • नाम, पहचान संख्या या चिकित्सा विवरण न लिखें। पृष्ठ छोड़ने पर नोट मिटेंगे। ये साझा या प्रिंट नहीं होंगे।')}
          <textarea autoComplete="off" spellCheck={false} maxLength={500} value={notes} onChange={e => setNotes(e.target.value)} />
        </label>
        <button type="button" className="btn btn-secondary" onClick={() => setNotes('')}>{t('Clear notes', 'नोट मिटाएँ')}</button>
      </section>
      <Sharing plan={plan} lang={lang} open={setView} />
    </div>
  </div>;
}
