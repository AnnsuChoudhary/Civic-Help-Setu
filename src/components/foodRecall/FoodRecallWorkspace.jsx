import { useState } from 'react';
import { ARCHIVE_KEY, compareLabel, FDA_FEED, FDA_SOURCE, FSSAI_SOURCE, mergeHistory, normalizeNotice, noticeState, readArchive, saveArchive } from './recall';
import './foodRecall.css';

export default function FoodRecallWorkspace() {
  const [lang, setLang] = useState(0);
  const [history, setHistory] = useState(() => {
    try { return readArchive(window.localStorage); } catch { return {}; }
  });
  const [ids, setIds] = useState([]);
  const [status, setStatus] = useState('idle');
  const [checked, setChecked] = useState('');
  const [product, setProduct] = useState('');
  const [batch, setBatch] = useState('');
  const [reviewed, setReviewed] = useState({});
  const [manufactured, setManufactured] = useState('');
  const [expiry, setExpiry] = useState('');
  const [observation, setObservation] = useState('');
  const t = (en, hi) => lang ? hi : en;

  async function refresh() {
    setStatus('loading');
    setReviewed({});
    try {
      const response = await fetch(FDA_FEED, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!Array.isArray(data.results)) throw new Error();
      const notices = data.results.map(normalizeNotice).filter(Boolean);
      const time = new Date().toISOString();
      const updated = mergeHistory(history, notices, time);
      setHistory(updated);
      try { saveArchive(window.localStorage, updated); } catch { /* Storage may be disabled. */ }
      setIds([...new Set(notices.map(n => n.id))]);
      setChecked(time);
      setStatus(notices.length ? 'ready' : 'empty');
    } catch {
      setStatus('error');
    }
  }

  return <section className="food-recall" lang={lang ? 'hi' : 'en'}>
    <h2>{t('Food recall label comparison', 'खाद्य रिकॉल लेबल तुलना')}</h2>
    <button className="btn btn-secondary" lang={lang ? 'en' : 'hi'} onClick={() => setLang(1 - lang)}>{lang ? 'English' : 'हिन्दी'}</button>
    <p>{t('For India, check the official FSSAI recall register. US notices below apply to the US market. A missing match cannot establish safety.',
      'भारत के लिए आधिकारिक FSSAI रिकॉल रजिस्टर देखें। नीचे अमेरिकी सूचनाएँ अमेरिकी बाज़ार के लिए हैं। मिलान न मिलने से सुरक्षा की पुष्टि नहीं होती।')}</p>
    <a href={FSSAI_SOURCE} rel="noreferrer">{t('FSSAI food recall register', 'FSSAI खाद्य रिकॉल रजिस्टर')}</a>
    <h3>{t('Compare a label locally', 'लेबल की स्थानीय तुलना')}</h3>
    <p>{t('Enter the product or brand and a single batch or lot code. These fields stay in this page and are never sent to the feed.',
      'उत्पाद या ब्रांड और एक बैच या लॉट कोड लिखें। ये विवरण इसी पेज पर रहते हैं और फ़ीड को नहीं भेजे जाते।')}</p>
    <label>{t('Product or brand', 'उत्पाद या ब्रांड')}<input value={product} maxLength={100} autoComplete="off" onChange={e => { setProduct(e.target.value); setReviewed({}); }} /></label>
    <label>{t('Batch or lot code', 'बैच या लॉट कोड')}<input value={batch} maxLength={80} autoComplete="off" onChange={e => { setBatch(e.target.value); setReviewed({}); }} /></label>
    <p>{t('Optional label dates for manual comparison. Check them against the published code details below.',
      'वैकल्पिक लेबल तारीखें स्वयं तुलना के लिए हैं। नीचे प्रकाशित कोड विवरण से जाँचें।')}</p>
    <label>{t('Manufacturing date', 'निर्माण तारीख')}<input type="date" value={manufactured} onChange={e => setManufactured(e.target.value)} /></label>
    <label>{t('Expiry date', 'समाप्ति तारीख')}<input type="date" value={expiry} onChange={e => setExpiry(e.target.value)} /></label>
    {manufactured && expiry && expiry < manufactured && <p role="alert">{t('Expiry precedes manufacture. Recheck the label.', 'समाप्ति निर्माण से पहले है। लेबल फिर जाँचें।')}</p>}
    <button className="btn btn-secondary" onClick={() => { setProduct(''); setBatch(''); setReviewed({}); setObservation(''); setManufactured(''); setExpiry(''); }}>{t('Clear local inputs', 'स्थानीय विवरण हटाएँ')}</button>
    <h3>{t('US FDA enforcement reports', 'अमेरिकी FDA प्रवर्तन रिपोर्ट')}</h3>
    <p>{t('Load the latest 20 published reports from openFDA. The source updates weekly and may omit recent alerts. Check FDA notices directly for urgent updates.',
      'openFDA से नवीनतम 20 प्रकाशित रिपोर्ट लोड करें। स्रोत साप्ताहिक अपडेट होता है और हाल की सूचना छूट सकती है। तत्काल अपडेट के लिए FDA सूचनाएँ देखें।')}</p>
    <a href={FDA_SOURCE} rel="noreferrer">{t('FDA recall notices', 'FDA रिकॉल सूचनाएँ')}</a>
    <button className="btn btn-primary" disabled={status === 'loading'} onClick={refresh}>{t('Load or refresh US reports', 'अमेरिकी रिपोर्ट लोड या अपडेट करें')}</button>
    <p role="status">{({
      loading: t('Loading…', 'लोड हो रहा है…'),
      error: t('Feed unavailable. Retry or use the official links.', 'फ़ीड उपलब्ध नहीं है। फिर प्रयास करें या आधिकारिक लिंक देखें।'),
      empty: t('No reports returned.', 'कोई रिपोर्ट नहीं मिली।'),
      ready: t('Last retrieved ', 'पिछली प्राप्ति ') + checked,
    })[status]}</p>
    {status === 'ready' && <div>
      <p>{t('Product words contribute up to 50 points in proportion to words found. An exact batch code adds 50 points. At least half the product words or a batch match flags a possibility. Scores are clues only. Check the full label, dates and code ranges manually.',
        'मिले उत्पाद शब्दों के अनुपात में 50 तक अंक और सटीक बैच कोड पर 50 अंक मिलते हैं। आधे उत्पाद शब्द या बैच मिलने पर संभावित मिलान दिखता है। अंक केवल संकेत हैं। पूरा लेबल, तारीखें और कोड सीमा स्वयं जाँचें।')}</p>
      {ids.map(id => {
        const { notice, versions } = history[id];
        const match = compareLabel({ product, batch }, notice);
        return <article key={id}>
          <h4>{notice.firm || id} · {id}</h4>
          <p>{notice.authority} · {t('Report date', 'रिपोर्ट की तारीख')} {notice.published || t('Unknown', 'अज्ञात')}</p>
          <p>{noticeState(notice)} · {notice.status} {notice.terminated}</p>
          <p>{notice.category} · {notice.product}</p>
          <p>{t('Published codes', 'प्रकाशित कोड')} · {notice.codes || t('Not specified', 'उल्लेख नहीं')}</p>
          <p>{notice.reason}</p>
          <a href={notice.source} rel="noreferrer">{t('Original FDA record', 'मूल FDA रिकॉर्ड')}</a>
          {(product.trim() || batch.trim()) && <div>
            <p>{match.possible ? t('Possible match', 'संभावित मिलान') : t('No matching tokens', 'शब्द नहीं मिले')} · {match.score}/100</p>
            <p>{t('Product words', 'उत्पाद शब्द')} {match.productHit ? '✓' : '—'} · {t('Batch token', 'बैच कोड')} {match.batchHit ? '✓' : '—'}</p>
            {match.possible && <label><input type="checkbox" checked={!!reviewed[id]} onChange={e => setReviewed(old => ({ ...old, [id]: e.target.checked }))} />
              {t('I checked the label manually', 'मैंने लेबल स्वयं जाँचा')}</label>}
            {reviewed[id] && <p>{t('Manual review noted locally. Confirm scope with the regulator.', 'स्थानीय जाँच दर्ज है। दायरे की पुष्टि नियामक से करें।')}</p>}
          </div>}
          {versions.length > 1 && <details><summary>{t('Changes seen this session', 'इस सत्र में देखे गए बदलाव')}</summary>
            {versions.map(({ checkedAt, notice: n }) => <p key={checkedAt}>{checkedAt} · {n.status} · {n.codes} · {n.product} · {n.reason}</p>)}
          </details>}
        </article>;
      })}
    </div>}
    {Object.keys(history).some(id => !ids.includes(id)) && <details>
      <summary>{t('Previously retrieved reports', 'पहले प्राप्त रिपोर्ट')}</summary>
      <p>{t('Saved reports outside the current display. Absence does not mean withdrawal.', 'सहेजी गई रिपोर्ट वर्तमान दृश्य से बाहर हैं। अनुपस्थिति का अर्थ वापसी नहीं है।')}</p>
      {Object.values(history).filter(({ notice }) => !ids.includes(notice.id)).map(({ notice, versions }) =>
        <article key={notice.id}>
          <h4>{notice.id} · {notice.firm}</h4>
          <p>{notice.authority} · {notice.published || t('Unknown date', 'तारीख अज्ञात')} · {noticeState(notice)}</p>
          <p>{notice.product} · {notice.codes}</p>
          <p>{t('Retrieved', 'प्राप्त')} {versions[0].checkedAt}</p>
          <a href={notice.source} rel="noreferrer">{t('Original FDA record', 'मूल FDA रिकॉर्ड')}</a>
        </article>)}
    </details>}
    {Object.keys(history).length > 0 && <button className="btn btn-secondary" onClick={() => {
      try { window.localStorage.removeItem(ARCHIVE_KEY); } catch { /* Storage may be disabled. */ }
      setHistory({}); setIds([]); setStatus('idle'); setChecked(''); setReviewed({});
    }}>{t('Clear saved public reports', 'सहेजी सार्वजनिक रिपोर्ट हटाएँ')}</button>}
    <p>{t('Public reports and up to ten versions per report are cached on this device when storage is available. Label inputs are never saved.',
      'भंडारण उपलब्ध होने पर सार्वजनिक रिपोर्ट और प्रति रिपोर्ट दस संस्करण इस डिवाइस पर सहेजे जाते हैं। लेबल विवरण सहेजे नहीं जाते।')}</p>
    <h3>{t('Private observation', 'निजी अवलोकन')}</h3>
    <p>{t('Your observation remains separate from regulator records. Do not include health, purchase or identity details. Nothing is submitted here.',
      'आपका अवलोकन नियामक रिकॉर्ड से अलग रहता है। स्वास्थ्य, खरीद या पहचान का विवरण न दें। यहाँ कुछ जमा नहीं होता।')}</p>
    <label>{t('Observation type', 'अवलोकन का प्रकार')}
      <select value={observation} onChange={e => setObservation(e.target.value)}>
        <option value="">{t('Choose if useful', 'चाहें तो चुनें')}</option>
        <option value="label">{t('Label unclear', 'लेबल अस्पष्ट')}</option>
        <option value="code">{t('Code missing', 'कोड नहीं मिला')}</option>
        <option value="different">{t('Details differ', 'विवरण अलग हैं')}</option>
      </select>
    </label>
    {observation && <p>{t('Private observation selected. Use the relevant regulator’s official reporting channel if needed.', 'निजी अवलोकन चुना गया। ज़रूरत होने पर संबंधित नियामक के आधिकारिक माध्यम का उपयोग करें।')}</p>}
    <p><a href={FSSAI_SOURCE} rel="noreferrer">{t('Check Indian regulator portal', 'भारतीय नियामक पोर्टल देखें')}</a> · <a href={FDA_SOURCE} rel="noreferrer">{t('Check FDA instructions', 'FDA निर्देश देखें')}</a></p>
  </section>;
}
