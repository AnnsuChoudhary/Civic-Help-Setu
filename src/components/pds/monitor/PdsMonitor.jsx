import { useContext, useState } from 'react';
import { LanguageContext } from '../../../context/LanguageContext';
import { useOptionalAuth } from '../../../context/AuthContext';
import { blank, categories, checked, locate, personal, readDraft, reasons, revision, stale, statuses, validMonth } from './model';
import './monitor.css';

const labels = {
  allocation: ['Shop assignment', 'दुकान आवंटन'], dealer: ['Dealer change', 'विक्रेता बदलाव'],
  stock: ['Stock disclosure', 'स्टॉक विवरण'], denial: ['Service denial', 'सेवा से इनकार'],
  location: ['Location unclear', 'स्थान अस्पष्ट'], correction: ['Directory correction', 'सूची सुधार'],
  conflict: ['Sources disagree', 'स्रोतों में अंतर'], unknown: ['Not checked', 'जाँच बाकी'],
  found: ['Record seen by me', 'मैंने रिकॉर्ड देखा'], failed: ['Lookup failed', 'जानकारी नहीं मिली'],
  draft: ['Preparing', 'तैयारी'], checked: ['Source checked', 'स्रोत देखा'],
  contacted: ['Office contacted by me', 'मैंने कार्यालय से संपर्क किया'], waiting: ['Awaiting response', 'उत्तर बाकी'],
  closed: ['Closed by me', 'मैंने बंद किया']
};

const tasks = {
  allocation: [
    ['Compare the assigned FPS code with the state register.', 'राज्य सूची में दुकान कोड मिलाएँ।'],
    ['Check locality and effective date.', 'स्थान और लागू होने की तारीख जाँचें।'],
    ['Ask the supply office about any transfer order.', 'आपूर्ति कार्यालय से बदलाव का आदेश पूछें।']
  ],
  dealer: [
    ['Compare the previous and new operator for the same shop code.', 'एक ही कोड के पुराने और नए विक्रेता मिलाएँ।'],
    ['Keep the dated change order privately.', 'दिनांकित आदेश निजी रखें।'],
    ['Confirm whether the change is temporary.', 'पूछें कि बदलाव अस्थायी है या नहीं।']
  ],
  stock: [
    ['Match shop code, commodity and published month.', 'दुकान कोड, वस्तु और प्रकाशित माह मिलाएँ।'],
    ['Separate allocation, delivery and balance.', 'आवंटन, आपूर्ति और शेष अलग देखें।'],
    ['Keep a dated copy of the disclosure privately.', 'दिनांकित विवरण निजी रखें।']
  ],
  denial: [
    ['Record the visit date and service requested.', 'तारीख और माँगी गई सेवा लिखें।'],
    ['Keep the stated reason and any receipt privately.', 'बताया गया कारण और रसीद निजी रखें।'],
    ['Use the state grievance route and retain its acknowledgement.', 'राज्य शिकायत सेवा की पावती रखें।']
  ]
};

function Case({ record, t }) {
  const { shop, route, nfsa } = record;
  const [draft, setDraft] = useState(blank);
  const [reason, setReason] = useState('location');
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { category, published, month, notes, done, progress, lookup } = draft;
  const update = patch => { setDraft({ ...draft, ...patch }); setMessage(''); setConsent(false); };
  const options = values => values.map(k => <option key={k} value={k}>{t(...labels[k])}</option>);
  const dated = value => value + (stale(value) ? t(' · stale or unknown', ' · पुराना या अज्ञात') : '');
  const invalid = (published !== '' && !validMonth(published)) || personal(notes) || (month !== '' && !validMonth(month));
  const links = [nfsa, shop.auditMetadata.sourceUrl, route.registry, route.stock, route.distribution, route.notice].filter(Boolean);
  const tasksForCase = tasks[category].map((pair, i) => (done.includes(i) ? '[x] ' : '[ ] ') + t(...pair));
  const caveat = t('Directory snapshot only. Confirm assignment, dealer and period with the authority. No live stock, violation, eligibility or compensation finding.',
    'यह सूची का पुराना विवरण हो सकता है। कार्यालय से पुष्टि करें। यह मौजूदा स्टॉक, उल्लंघन, पात्रता या मुआवज़े का निर्णय नहीं है।');

  function download(file) {
    try {
      const text = file ? JSON.stringify({ ...draft, schema: 1, shopId: shop.id, revision: revision(shop) }) :
        [caveat, shop.state, shop.district, shop.fpsId, shop.managingAuthority, shop.dealerName,
          t('Directory checked ', 'सूची जाँच ') + dated(shop.auditMetadata.lastVerified),
          t('Effective from ', 'लागू ') + shop.auditMetadata.effectiveDate, ...links,
          t('Routes checked ', 'स्रोत जाँच ') + dated(checked),
          t('Private observation', 'निजी टिप्पणी'), t(...labels[category]), month || t('Period unknown', 'अवधि अज्ञात'),
          t('Publication month seen by me — ', 'मेरे अनुसार प्रकाशन माह — ') + (published || t('Unknown', 'अज्ञात')),
          t(...labels[lookup]), t(...labels[progress]), ...tasksForCase, notes].join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: file ? 'application/json' : 'text/plain;charset=utf-8' }));
      a.download = file ? 'pds-draft.json' : 'pds-summary.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch { setMessage(t('Download failed.', 'डाउनलोड विफल।')); }
  }

  async function restore(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      if (file.size > 16384 || !/\.json$/i.test(file.name)) throw Error();
      const result = readDraft(await file.text(), shop);
      setDraft(result.draft);
      setReason('location');
      setConsent(false);
      setMessage(result.changed ? t('Source changed. Recheck the record and checklist.', 'स्रोत बदला है। दोबारा जाँचें।') :
        t('Draft restored.', 'मसौदा खोला गया।'));
    } catch { setMessage(t('Choose a valid draft for this shop.', 'इसी दुकान का सही मसौदा चुनें।')); }
    finally { setBusy(false); }
  }

  async function report() {
    setBusy(true);
    try {
      const res = await fetch('/api/pds-review', { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shopId: shop.id, month, category, reason, consent }) });
      if (res.status === 409) setMessage(t('Already recorded for review.', 'समीक्षा के लिए पहले से दर्ज है।'));
      else if (res.status === 204) setMessage(t('Queued for human review only.', 'केवल मानवीय समीक्षा के लिए दर्ज।'));
      else throw Error();
    } catch { setMessage(t('Receipt unavailable. No automatic retry.', 'पुष्टि नहीं हुई। दोबारा अपने आप नहीं भेजा जाएगा।')); }
    finally { setConsent(false); setBusy(false); }
  }

  return (
    <fieldset disabled={busy}>
      <legend>{shop.state} / {shop.district} / {shop.locality} · {shop.fpsId}</legend>
      <p>{caveat}</p>
      <p>{shop.managingAuthority} · {t('Listed dealer', 'सूचीबद्ध विक्रेता')} — {shop.dealerName}</p>
      <p>{t('Directory effective from', 'सूची लागू')} {shop.auditMetadata.effectiveDate} · {t('End unknown. Last checked', 'अंत अज्ञात। अंतिम जाँच')} {dated(shop.auditMetadata.lastVerified)}</p>
      <a href={shop.auditMetadata.sourceUrl}>{t('State department', 'राज्य विभाग')}</a>
      <h4>{t('Official routes checked', 'आधिकारिक स्रोत जाँच')} {dated(checked)}</h4>
      <a href={nfsa}>{t('NFSA state directory and grievance options', 'राज्य सूची और शिकायत विकल्प')}</a>
      {route.registry && <p><a href={route.registry}>{t('District shop registry', 'ज़िला दुकान सूची')}</a> · <a href={route.stock}>{t('Check FPS stock by month and year', 'माह और वर्ष से स्टॉक देखें')}</a></p>}
      {route.period && <p><a href={route.distribution}>{t('State distribution period', 'राज्य वितरण अवधि')} {route.period}</a> ·
        <a href={route.notice}>{t('Delhi linking order for a different FPS (example only)', 'दूसरी दुकान का दिल्ली आदेश (केवल उदाहरण)')}</a></p>}
      <p>{t('Shop stock period and dealer change order unconfirmed. A failed lookup does not mean zero stock.', 'दुकान की स्टॉक अवधि और बदलाव आदेश अपुष्ट हैं। खोज विफल होने का मतलब शून्य स्टॉक नहीं है।')}</p>
      <h4>{t('Private case · your observations only', 'निजी मामला · आपकी जानकारी')}</h4>
      <label>{t('Service', 'सेवा')}<select value={category} onChange={e => {
        update({ ...blank, category: e.target.value }); setReason('location');
      }}>{options(categories)}</select></label>
      <p>{t('Save before changing service, shop or filters. These actions can clear the draft.', 'सेवा, दुकान या फ़िल्टर बदलने से पहले मसौदा सहेजें।')}</p>
      <label>{t('Month under review', 'समीक्षा माह')}<input type="month" value={month} onChange={e => update({ month: e.target.value, published: '', done: [], lookup: 'unknown', progress: 'draft' })} /></label>
      <label>{t('Month on published disclosure (if seen)', 'प्रकाशित विवरण का माह (यदि उपलब्ध)')}
        <input type="month" value={published} onChange={e => update({ published: e.target.value, done: [], lookup: 'unknown' })} /></label>
      {month && published && month !== published && <p role="alert">{t('Different periods. Do not apply this disclosure to the selected month.', 'अलग अवधि। इस विवरण को चुने हुए माह पर लागू न करें।')}</p>}
      <label>{t('Official lookup result (self-reported)', 'खोज परिणाम (आपके अनुसार)')}<select value={lookup} onChange={e => update({ lookup: e.target.value })}>{options(['unknown', 'found', 'failed', 'conflict'])}</select></label>
      {['failed', 'conflict'].includes(lookup) && <p role="alert">{t('Unresolved. Confirm with the district office before relying on this record.', 'स्थिति स्पष्ट नहीं है। ज़िला कार्यालय से पुष्टि करें।')}</p>}
      {tasksForCase.map((task, i) => <label key={i}><input type="checkbox" checked={done.includes(i)}
        onChange={e => update({ done: e.target.checked ? [...done, i] : done.filter(n => n !== i) })} /> {task.slice(4)}</label>)}
      <label>{t('Manual status', 'आपकी स्थिति')}<select value={progress} onChange={e => update({ progress: e.target.value })}>{options(statuses)}</select></label>
      <label>{t('Private notes · omit names, card numbers, credentials and biometrics', 'निजी टिप्पणी · नाम, कार्ड नंबर, पासवर्ड और बायोमेट्रिक न लिखें')}
        <textarea maxLength={800} value={notes} onChange={e => update({ notes: e.target.value })} /></label>
      {invalid && <p role="alert">{t('Remove identifiers and check the month.', 'पहचान विवरण हटाएँ और माह जाँचें।')}</p>}
      <p>{t('Memory only. Downloads include notes in plain text. Keep them private and delete separately.', 'केवल मेमोरी में। डाउनलोड में निजी टिप्पणी होगी। फ़ाइल अलग से हटाएँ।')}</p>
      <button type="button" disabled={invalid} onClick={() => download(false)}>{t('Download summary', 'सार डाउनलोड करें')}</button>
      <button type="button" disabled={invalid} onClick={() => download(true)}>{t('Save offline draft', 'मसौदा सहेजें')}</button>
      <button type="button" onClick={() => { update(blank); setReason('location'); }}>{t('Clear case', 'मामला हटाएँ')}</button>
      <label>{t('Replace from local JSON draft', 'स्थानीय मसौदा खोलें')}<input type="file" accept=".json" onChange={restore} /></label>
      <h4>{t('Request human review', 'मानवीय समीक्षा')}</h4>
      <label>{t('Review reason', 'कारण')}<select value={reason} onChange={e => { setReason(e.target.value); setConsent(false); }}>{options(reasons.filter(r => r !== 'denial' || category === 'denial'))}</select></label>
      <label><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /> {t('Share only shop, month, service and reason with moderators. No government grievance is filed.', 'केवल दुकान, माह, सेवा और कारण समीक्षक से साझा करें। यह सरकारी शिकायत नहीं है।')}</label>
      <button type="button" disabled={!consent || !validMonth(month)} onClick={report}>{t('Send for review', 'समीक्षा हेतु भेजें')}</button>
      <p role="status">{message}</p>
    </fieldset>
  );
}

export default function PdsMonitor({ shops, failed }) {
  const auth = useOptionalAuth();
  const [hi, setHi] = useState(useContext(LanguageContext)?.language === 'hi');
  const [id, setId] = useState('');
  const t = (en, hindi) => hi ? hindi : en;
  const record = locate(failed ? [] : shops, id);
  return (
    <section className="card pds-monitor" lang={hi ? 'hi' : 'en'} aria-labelledby="pds-monitor-title">
      <h2 id="pds-monitor-title">{t('Allocation, dealer and stock monitor', 'आवंटन, विक्रेता और स्टॉक')}</h2>
      <button type="button" onClick={() => setHi(!hi)}>{hi ? 'English' : 'हिन्दी'}</button>
      <details>
        <summary>{t('Location map by district (schematic)', 'ज़िला मानचित्र (सांकेतिक)')}</summary>
        <ul>{!failed && [...new Set(shops.map(s => s.state))].map(state => (
          <li key={state}>{state}
            <ul>{shops.filter(s => s.state === state).map(s => (
              <li key={s.id}>{s.district} → <button type="button" aria-pressed={id === s.id}
                onClick={() => setId(s.id)}>{s.locality} · {s.fpsId}</button></li>
            ))}</ul>
          </li>
        ))}</ul>
      </details>
      <label>{t('Shop list by location', 'स्थान के अनुसार दुकान')}<select value={record.shop ? id : ''} onChange={e => setId(e.target.value)}>
        <option value="">{t('Choose exact shop', 'दुकान चुनें')}</option>
        {!failed && shops.map(shop => <option key={shop.id} value={shop.id}>{shop.state} / {shop.district} / {shop.locality} · {shop.fpsId}</option>)}
      </select></label>
      {record.error ? <p role="status">{record.error === 'choose' ? t('Match the FPS code. A district may contain several shops.', 'दुकान कोड मिलाएँ। एक ज़िले में कई दुकानें हो सकती हैं।') :
        t('No confirmed match. Reset filters or select another shop.', 'मिलान नहीं मिला। फ़िल्टर हटाएँ या दुकान बदलें।')}</p> :
        <Case key={id + ':' + (auth?.user?.id || 'guest')} record={record} t={t} />}
    </section>
  );
}
