import { useContext, useState } from 'react';
import { LanguageContext } from '../../context/LanguageContext';
import { useOptionalAuth } from '../../context/AuthContext';
import { lookup, reasons, sites, topics } from './catalog';
import { blank, checks, freshness, offlineFile, restore, stages, summary, validate } from './draft';
import './wetlands.css';

const endpoint = '/api/wetland-reviews';
const labels = {
  boundary: ['Boundary clarification', 'सीमा की पुष्टि'], works: ['Possible filling or construction', 'संभावित भराव या निर्माण'],
  water: ['Water flow change', 'जल प्रवाह में बदलाव'], unknown: ['Not checked', 'जाँच बाकी'],
  compared: ['Compared by me', 'मैंने तुलना की'], failed: ['Map lookup failed', 'नक्शा नहीं मिला'],
  conflict: ['Conflicting sources', 'स्रोतों में अंतर'], prepare: ['Preparing', 'तैयारी'],
  compare: ['Checking sources', 'स्रोत जाँच'], contacted: ['I contacted the authority', 'मैंने संपर्क किया'],
  followup: ['Follow-up', 'अनुवर्ती कार्रवाई'], closed: ['Closed by me', 'मैंने बंद किया'],
  location: ['Location uncertain', 'स्थान अस्पष्ट'], correction: ['Record correction', 'रिकॉर्ड सुधार'],
  point: ['Enter both coordinates in decimal degrees, latitude ±90 and longitude ±180, up to six decimal places.', 'दोनों निर्देशांक दें। अक्षांश ±90 और देशांतर ±180, अधिकतम छह दशमलव।'],
  date: ['Check the date. Future dates are unavailable.', 'भविष्य की तारीख न दें।'],
  sensitive: ['Remove identifiers or credentials.', 'पहचान या लॉगिन विवरण हटाएँ।']
};

const prompts = {
  boundary: [
    ['Compare the inventory name and district.', 'सूची में नाम और ज़िला मिलाएँ।'],
    ['Note the sheet number and map scale.', 'नक्शे की संख्या और पैमाना लिखें।'],
    ['Ask for the applicable boundary notification.', 'लागू सीमा अधिसूचना पूछें।']
  ],
  works: [
    ['Describe only changes you observed.', 'केवल देखे गए बदलाव लिखें।'],
    ['Keep dated evidence privately without identifying others.', 'दिनांकित प्रमाण निजी रखें। किसी की पहचान न लिखें।'],
    ['Ask the authority to check the location and relevant permissions.', 'स्थान और अनुमति की जाँच का अनुरोध करें।']
  ],
  water: [
    ['Note the inlet or outlet affected.', 'प्रभावित जल मार्ग लिखें।'],
    ['Record seasonal conditions and the date.', 'मौसम और तारीख लिखें।'],
    ['Ask whether comparable surveys are available.', 'पुराने सर्वेक्षण के बारे में पूछें।']
  ]
};

function Moderator({ auth }) {
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function run(id, decision) {
    setBusy(true);
    try {
      const token = await auth.getSessionToken();
      const res = await fetch(endpoint, {
        method: id ? 'PATCH' : 'GET', cache: 'no-store', credentials: 'omit',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: id ? JSON.stringify({ id, decision }) : undefined
      });
      if (id && res.status === 204) {
        setRows(old => old.filter(item => item.id !== id));
        setMessage('Review recorded. No public boundary was changed.');
      } else if (!id && res.ok) {
        const { items } = await res.json();
        if (!Array.isArray(items)) throw Error();
        setRows(items);
        setMessage(items.length + ' pending source checks loaded.');
      } else throw Error();
    } catch { setMessage('Queue unavailable or decision already recorded. Refresh before retrying.'); }
    finally { setBusy(false); }
  }
  return (
    <details>
      <summary>Administrator source review</summary>
      <button disabled={busy} onClick={() => run()}>Refresh review queue</button>
      <p role="status">{message}</p>
      {rows.map(item => {
        const site = sites.find(s => s.id === item.site);
        return (
          <fieldset key={item.id} disabled={busy}>
            <legend>{site?.name || item.site} · {item.topic} · {item.reason} · revision {item.revision}</legend>
            {site?.revision === item.revision ?
              <p>Compare the <a href={site.registry}>inventory</a> and <a href={site.map}>state record</a> before deciding.</p> :
              <p>Source changed. Check the archived revision.</p>}
            {['correction-needed', 'dismissed', 'unresolved'].map(decision =>
              <button key={decision} onClick={() => run(item.id, decision)}>{decision}</button>)}
          </fieldset>
        );
      })}
    </details>
  );
}

function Observation({ site, t, offline }) {
  const [draft, setDraft] = useState(blank);
  const [reason, setReason] = useState('location');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const tasks = prompts[draft.topic].map(pair => t(...pair));
  const error = validate(draft);
  const status = freshness(site);
  const options = values => values.map(key => <option key={key} value={key}>{t(...labels[key])}</option>);
  function change(patch) {
    setDraft({ ...draft, ...patch });
    setConsent(false);
    setMessage('');
  }

  function download(privateFile) {
    try {
      const text = privateFile ? offlineFile(site, draft) : summary(site, draft, tasks);
      const link = document.createElement('a');
      link.download = privateFile ? 'wetland-private.json' : 'wetland-summary.txt';
      link.href = URL.createObjectURL(new Blob([text], { type: privateFile ? 'application/json' : 'text/plain;charset=utf-8' }));
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch { setMessage(t('Download failed.', 'डाउनलोड विफल।')); }
  }

  async function load(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      if (file.size > 16384 || !/\.json$/i.test(file.name)) throw Error();
      const result = restore(await file.text(), site);
      change(result.draft);
      setReason('location');
      setMessage(result.changed ? t('Source changed. Repeat your checks.', 'स्रोत बदला। जाँच दोहराएँ।') :
        t('Private draft restored.', 'निजी मसौदा खुला।'));
    } catch { setMessage(t('Invalid file or different wetland.', 'फ़ाइल या आर्द्रभूमि गलत है।')); }
    finally { setBusy(false); }
  }

  async function send() {
    if (!consent || offline || busy) return;
    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site: site.id, revision: site.revision, topic: draft.topic, reason, consent })
      });
      if (res.status === 409) setMessage(t('This source check is already recorded.', 'यह जाँच पहले ही दर्ज है।'));
      else if (res.status === 204) setMessage(t('Queued for human review only.', 'केवल मानवीय समीक्षा के लिए दर्ज।'));
      else throw Error();
    } catch { setMessage(t('Review request unconfirmed. No automatic retry.', 'समीक्षा की पुष्टि नहीं हुई। स्वतः पुनः प्रयास नहीं होगा।')); }
    finally { setConsent(false); setBusy(false); }
  }

  return (
    <>
      <h3>{site.name} · {site.district}, {site.state}</h3>
      <p>{t('Official sources checked', 'आधिकारिक स्रोत जाँच')} {site.checked} · {status} · {t('Validity period unknown', 'वैधता अवधि अज्ञात')}</p>
      {status !== 'fresh' && <p role="alert">{t('Recheck these records with the authority.', 'प्राधिकरण से दोबारा जाँचें।')}</p>}
      <ul>
        <li><a href={site.registry} target="_blank" rel="noreferrer">{t('Wetlands of India inventory', 'भारत की आर्द्रभूमि सूची')}</a></li>
        <li><a href={site.map} target="_blank" rel="noreferrer">{t('Official map or location record (PDF)', 'आधिकारिक नक्शा या स्थान विवरण (PDF)')}</a></li>
        <li><a href={site.portal} target="_blank" rel="noreferrer">{site.authority}</a></li>
      </ul>
      <p>{t('Ask the state authority for the latest notified map, changes and reporting channel. A map point cannot establish encroachment, eligibility or compensation.',
        'नवीनतम अधिसूचित नक्शे, बदलाव और शिकायत मार्ग के लिए राज्य प्राधिकरण से पूछें। बिंदु से अतिक्रमण, पात्रता या मुआवज़ा तय नहीं होता।')}</p>
      <fieldset disabled={busy}>
        <legend>{t('Private observation · unverified', 'निजी अवलोकन · अपुष्ट')}</legend>
        <label>{t('Service category', 'सेवा प्रकार')}<select value={draft.topic} onChange={e => change({ topic: e.target.value, done: [], stage: 'prepare' })}>{options(topics)}</select></label>
        <label>{t('Source comparison', 'स्रोत तुलना')}<select value={draft.check} onChange={e => change({ check: e.target.value })}>{options(checks)}</select></label>
        <p role="status">{['failed', 'conflict'].includes(draft.check) ?
          t('Unresolved. Request human review. A failed lookup does not exclude wetland coverage.', 'स्थिति अस्पष्ट। समीक्षा माँगें। खोज विफल होने से सीमा तय नहीं होती।') :
          t('Exact boundary unknown. No point-in-boundary test is performed.', 'सटीक सीमा अज्ञात। स्थान की सीमा जाँच नहीं होती।')}</p>
        {tasks.map((task, i) => <label key={i}><input type="checkbox" checked={draft.done.includes(i)}
          onChange={e => change({ done: e.target.checked ? [...draft.done, i] : draft.done.filter(n => n !== i) })} /> {task}</label>)}
        <label>{t('Manual stage', 'चरण')}<select value={draft.stage} onChange={e => change({ stage: e.target.value })}>{options(stages)}</select></label>
        <label>{t('Observation date', 'अवलोकन तारीख')}<input type="date" value={draft.date} onChange={e => change({ date: e.target.value })} /></label>
        <p>{t('Optional private geotag in decimal degrees. No GPS access. Avoid home addresses and sensitive habitat locations.',
          'दशमलव डिग्री में वैकल्पिक निजी स्थान। जीपीएस का उपयोग नहीं होता। घर या संवेदनशील आवास की जानकारी न दें।')}</p>
        <div className="wetland-coordinates">
          {['lat', 'lon'].map(key => <label key={key}>{key === 'lat' ? t('Latitude', 'अक्षांश') : t('Longitude', 'देशांतर')}
            <input inputMode="decimal" autoComplete="off" maxLength={11} value={draft[key]} onChange={e => change({ [key]: e.target.value })} /></label>)}
        </div>
        <label>{t('Private notes · omit names, identifiers, credentials and biometrics', 'निजी टिप्पणी · नाम, पहचान, पासवर्ड और बायोमेट्रिक न दें')}
          <textarea maxLength={800} autoComplete="off" value={draft.notes} onChange={e => change({ notes: e.target.value })} /></label>
        {error && <p role="alert">{t(...labels[error])}</p>}
        <p>{t('The summary omits notes and coordinates. The unencrypted draft includes both. Keep it private and delete downloads separately.',
          'सार में टिप्पणी और निर्देशांक नहीं हैं। असुरक्षित मसौदे में दोनों हैं। निजी रखें और डाउनलोड अलग हटाएँ।')}</p>
        <button disabled={!!error} onClick={() => download(false)}>{t('Download summary', 'सार डाउनलोड करें')}</button>
        <button disabled={!!error} onClick={() => download(true)}>{t('Save private draft', 'निजी मसौदा सहेजें')}</button>
        <button onClick={() => { change(blank); setReason('location'); }}>{t('Clear observation', 'अवलोकन हटाएँ')}</button>
        <label>{t('Replace from offline JSON draft', 'ऑफ़लाइन मसौदा खोलें')}<input type="file" accept=".json" onChange={load} /></label>
      </fieldset>
      <fieldset disabled={busy}>
        <legend>{t('Human review', 'मानवीय समीक्षा')}</legend>
        <label>{t('Review reason', 'कारण')}<select value={reason} onChange={e => { setReason(e.target.value); setConsent(false); }}>{options(reasons)}</select></label>
        <label><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /> {t('Share only wetland, revision, category and reason with moderators. This does not file a government complaint.',
          'समीक्षकों को केवल आर्द्रभूमि, संस्करण, श्रेणी और कारण भेजें। यह सरकारी शिकायत नहीं है।')}</label>
        <button disabled={!consent || offline} onClick={send}>{t('Request review', 'समीक्षा माँगें')}</button>
        {offline && <p>{t('Offline. Save the draft and reconnect to request review.', 'ऑफ़लाइन। मसौदा सहेजें और समीक्षा के लिए फिर जुड़ें।')}</p>}
      </fieldset>
      <p role="status">{message}</p>
    </>
  );
}

export default function WetlandReview({ offline }) {
  const auth = useOptionalAuth();
  const [hi, setHi] = useState(useContext(LanguageContext)?.language === 'hi');
  const t = (en, hindi) => hi ? hindi : en;
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [id, setId] = useState('');
  const matching = sites.filter(s => s.state === state && s.district === district);
  const { site, error } = lookup(state, district, id);
  return (
    <section className="glass-panel wetland-review" lang={hi ? 'hi' : 'en'} aria-labelledby="wetland-title">
      <h2 id="wetland-title">{t('Wetland boundaries and observations', 'आर्द्रभूमि सीमाएँ और अवलोकन')}</h2>
      <button onClick={() => setHi(!hi)}>{hi ? 'English' : 'हिन्दी'}</button>
      <p>{t('Choose an inventory entry or its map. Save before switching sites or leaving. Drafts stay in memory only.',
        'सूची या नक्शा चुनें। स्थान बदलने या जाने से पहले सहेजें। मसौदा केवल मेमोरी में है।')}</p>
      <label>{t('Wetland state', 'राज्य')}<select value={state} onChange={e => { setState(e.target.value); setDistrict(''); setId(''); }}>
        <option value="">—</option>{[...new Set(sites.map(s => s.state))].map(name => <option key={name}>{name}</option>)}
      </select></label>
      <label>{t('District', 'ज़िला')}<select value={district} disabled={!state} onChange={e => { setDistrict(e.target.value); setId(''); }}>
        <option value="">—</option>{[...new Set(sites.filter(s => s.state === state).map(s => s.district))].map(name => <option key={name}>{name}</option>)}
      </select></label>
      {district && <ul>{matching.map(s => <li key={s.id}>
        <button aria-pressed={s.id === id} onClick={() => setId(s.id)}>{s.name}</button>
        <a href={s.map} target="_blank" rel="noreferrer">{t('Map record', 'नक्शा')} · {s.name}</a>
      </li>)}</ul>}
      {district && error && <p role="status">{error === 'ambiguous' ? t('Select the exact wetland. District alone is insufficient.', 'सटीक आर्द्रभूमि चुनें। केवल ज़िला पर्याप्त नहीं है।') :
        t('No reliable match. Check the state inventory.', 'सही मिलान नहीं मिला। राज्य सूची जाँचें।')}</p>}
      {site && <Observation key={site.id + (auth?.user?.id || 'guest')} site={site} t={t} offline={offline} />}
      {auth?.user?.isClerk && auth.user.role === 'admin' && <Moderator key={auth.user.id} auth={auth} />}
    </section>
  );
}
