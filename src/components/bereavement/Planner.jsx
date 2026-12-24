import { useState } from 'react';
import StandardPageHeader from '../common/StandardPageHeader';
import { cities, groups, tasks, validPlan } from './tasks';
import './planner.css';

const labels = {
  transport: ['Transport', 'परिवहन'],
  facility: ['Facility access', 'स्थल तक पहुँच'],
  registration: ['Death registration', 'मृत्यु पंजीकरण'],
  insurance: ['Life insurance', 'जीवन बीमा'],
  pension: ['Pension', 'पेंशन'],
};

const toggle = (list, key) => list.includes(key) ? list.filter(id => id !== key) : [...list, key];

function Guidance({ item, lang }) {
  return <p>{item.text[lang]} <a href={item.url} rel="noreferrer">{lang ? 'आधिकारिक स्रोत' : 'Official source'}</a> · {lang ? 'जाँच' : 'Checked'} 2026-12-24</p>;
}

function Checklist({ plan, lang, change }) {
  const local = tasks(plan.city);
  return <article>
    <h2>{local.name[lang]} · {change ? (lang ? 'मेरी सूची' : 'My checklist') : (lang ? 'साझा प्रति' : 'Shared snapshot')}</h2>
    <p role="status">{plan.done.length} / {plan.selected.length} {lang ? 'पूरे' : 'completed'}</p>
    {groups.map(group => {
      const rows = group.keys.filter(id => plan.selected.includes(id));
      return rows.length > 0 && <section key={group.keys[0]}>
        <h3>{group.title[lang]}</h3>
        {rows.map(id => <div key={id}>
          <label><input type="checkbox" disabled={!change} checked={plan.done.includes(id)}
            onChange={() => change({ ...plan, done: toggle(plan.done, id) })} /> {labels[id][lang]}</label>
          <Guidance item={local[id]} lang={lang} />
          {id === 'registration' && local.evidence && <Guidance item={local.evidence} lang={lang} />}
        </div>)}
      </section>;
    })}
    <h3>{lang ? 'मानवीय सहायता और शिकायतें' : 'Personal assistance and complaints'}</h3>
    <Guidance item={local.support} lang={lang} />
  </article>;
}

export default function Planner() {
  const [lang, setLang] = useState(0);
  const [plan, setPlan] = useState({ city: '', selected: [], done: [] });
  const [consent, setConsent] = useState(false);
  const [codes, setCodes] = useState(null);
  const [input, setInput] = useState('');
  const [shared, setShared] = useState(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const t = (en, hi) => lang ? hi : en;
  const ready = validPlan(plan);
  function change(next) {
    setPlan(next);
    setConsent(false);
  }

  async function exchange(action, code) {
    setBusy(true);
    setShared(null);
    setStatus('');
    try {
      const response = await fetch('/api/bereavement', {
        method: 'POST', credentials: 'omit', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action === 'create' ? { action, plan, consent } : { action, code }),
      });
      if (!response.ok) {
        setStatus(response.status === 404 ? 'missing' : 'failed');
        return;
      }
      const data = await response.json();
      if (action === 'create' && data.read && data.revoke) {
        setCodes(data);
        setConsent(false);
      } else if (action === 'read' && validPlan(data.plan)) {
        setShared(data.plan);
      } else if (action === 'revoke' && data.revoked) {
        if (codes?.revoke === code) setCodes(null);
        setStatus('revoked');
      } else throw new Error();
      setInput('');
    } catch {
      setStatus('failed');
    } finally {
      setBusy(false);
    }
  }

  return <div className="bereavement" lang={t('en', 'hi')}>
    <div className="paper-hide">
      <StandardPageHeader title={t('Funeral and bereavement planner', 'अंतिम संस्कार और शोक सहायता')}
        subtitle={t('Take one step at a time. Choose only what helps you. This guide does not file notices or make bookings.',
          'एक समय में एक कदम लें। केवल उपयोगी काम चुनें। यहाँ से सूचना नहीं भेजी जाती और बुकिंग नहीं होती।')} />
      <button className="btn btn-secondary" lang={t('hi', 'en')} onClick={() => setLang(1 - lang)}>{t('हिन्दी', 'English')}</button>
      <fieldset disabled={busy || !!shared}>
        <legend>{t('Choose your tasks', 'अपने काम चुनें')}</legend>
        <label>{t('Municipality where the death occurred', 'जहाँ मृत्यु हुई वहाँ का नगर निगम')}
          <select value={plan.city} onChange={e => change({ ...plan, city: e.target.value, done: [] })}>
            <option value="">{t('Choose a municipality', 'नगर निगम चुनें')}</option>
            {Object.entries(cities).map(([id, city]) => <option key={id} value={id}>{city.name[lang]}</option>)}
            <option value="other">{t('Other or unsure', 'अन्य या अनिश्चित')}</option>
          </select>
        </label>
        {plan.city === 'other' ? <p role="status">{t('Local guidance unavailable. Ask the local registrar to confirm jurisdiction.', 'स्थानीय जानकारी उपलब्ध नहीं है। स्थानीय रजिस्ट्रार से क्षेत्र की पुष्टि करें।')}</p> :
          plan.city && <>
            <p>{t('Changing city resets completed marks. Selecting a task does not make it compulsory.', 'शहर बदलने से पूर्णता चिह्न हटेंगे। काम चुनने से वह अनिवार्य नहीं होता।')}</p>
            {Object.entries(labels).map(([id, label]) => <label key={id}>
              <input type="checkbox" checked={plan.selected.includes(id)} onChange={() => change({
                ...plan, selected: toggle(plan.selected, id), done: plan.done.filter(key => key !== id),
              })} /> {label[lang]}
            </label>)}
          </>}
      </fieldset>
      {(ready || shared) && <button className="btn btn-secondary" onClick={() => window.print()}>{t('Print checklist', 'सूची छापें')}</button>}
    </div>
    {shared ? <Checklist plan={shared} lang={lang} /> : ready ?
      <Checklist plan={plan} lang={lang} change={busy ? undefined : change} /> :
      cities[plan.city] && <Guidance item={cities[plan.city].support} lang={lang} />}
    <section className="paper-hide">
      <h2>{t('Private sharing', 'निजी साझाकरण')}</h2>
      <p>{t('Your working list disappears when you leave. Do not enter names, documents or medical details. Anyone with the view code can read a fixed copy for up to 24 hours. Revoking stops future access but cannot erase copies already viewed or printed.',
        'पेज छोड़ने पर आपकी सूची हट जाएगी। नाम, दस्तावेज़ या चिकित्सा विवरण न दें। देखने के कोड से कोई भी 24 घंटे तक स्थिर प्रति देख सकता है। पहुँच रोकने से पहले देखी या छपी प्रतियाँ नहीं मिटतीं।')}</p>
      {shared && <button onClick={() => setShared(null)}>{t('Close shared copy', 'साझा प्रति बंद करें')}</button>}
      {ready && !shared && !codes && <>
        <label><input type="checkbox" disabled={busy} checked={consent} onChange={e => setConsent(e.target.checked)} />
          {t('I agree to store and share this city, task selection and completion marks.', 'मैं शहर, चुने काम और पूर्णता चिह्न सहेजने और साझा करने से सहमत हूँ।')}</label>
        <button disabled={busy || !consent} onClick={() => exchange('create')}>{t('Create read-only copy', 'केवल पढ़ने की प्रति बनाएँ')}</button>
      </>}
      {codes && <div>
        <label>{t('View code • share privately', 'देखने का कोड • निजी रूप से दें')}<input readOnly value={codes.read} /></label>
        <label>{t('Revocation code • keep privately before leaving', 'पहुँच रोकने का कोड • जाने से पहले निजी रूप से रखें')}<input readOnly value={codes.revoke} /></label>
        <button disabled={busy} onClick={() => exchange('revoke', codes.revoke)}>{t('Revoke access', 'पहुँच रोकें')}</button>
      </div>}
      <label>{t('Open or revoke using a code', 'कोड से खोलें या पहुँच रोकें')}
        <input autoComplete="off" spellCheck={false} maxLength={65} value={input}
          onChange={e => setInput(e.target.value.trim())} />
      </label>
      <button disabled={busy || !/^[a-f0-9]{32}$/.test(input)} onClick={() => exchange('read', input)}>{t('View copy', 'प्रति देखें')}</button>
      <button disabled={busy || !/^[a-f0-9]{32}\.[a-f0-9]{32}$/.test(input)} onClick={() => exchange('revoke', input)}>{t('Revoke by code', 'कोड से पहुँच रोकें')}</button>
      <p role="status">{busy ? t('Please wait…', 'प्रतीक्षा करें…') : {
        missing: t('Code unknown, expired or revoked.', 'कोड अज्ञात, समाप्त या रद्द है।'),
        failed: t('Sharing unavailable. Check your connection and try again.', 'साझाकरण उपलब्ध नहीं है। कनेक्शन जाँचकर फिर प्रयास करें।'),
        revoked: t('Access revoked.', 'पहुँच रोक दी गई है।'),
      }[status]}</p>
    </section>
  </div>;
}
