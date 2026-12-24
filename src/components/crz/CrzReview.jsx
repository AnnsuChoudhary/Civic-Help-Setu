import { useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext';
import { blank, crzTabs, freshness, lookup, queue, regions, restore, safeDraft } from './model';
import './crz.css';

function Workspace({ record, t, onQueue }) {
  const [draft, setDraft] = useState(blank);
  const [message, setMessage] = useState('');
  const [reason, setReason] = useState('incomplete_record');
  const [reading, setReading] = useState(false);
  const change = patch => { setDraft({ ...draft, ...patch }); setMessage(''); };
  const categories = { access: t('Fishing access', 'मछली पकड़ने का रास्ता', 'மீன்பிடி அணுகல்', 'মাছ ধরার পথ'),
    livelihood: t('Livelihoods', 'आजीविका', 'வாழ்வாதாரம்', 'জীবিকা') };
  const stages = {
    collect: t('Collect evidence', 'प्रमाण जुटाएँ', 'சான்று சேகரிக்க', 'প্রমাণ সংগ্রহ'),
    compare: t('Compare sources', 'स्रोत मिलाएँ', 'ஆதாரங்களை ஒப்பிடவும்', 'সূত্র মেলান'),
    draft: t('Prepare comment', 'टिप्पणी लिखें', 'கருத்து எழுதவும்', 'মতামত লিখুন'),
    follow: t('Follow up', 'अनुवर्ती कार्रवाई', 'பின்தொடரவும்', 'অনুসরণ')
  };
  const certainty = { unknown: 'Unchecked', ambiguous: 'Location uncertain', failed: 'Lookup failed',
    conflict: 'Sources conflict', compared: 'Compared by me' };
  const checks = draft.category === 'access' ? [
    t('Identify a landing site or approach path.', 'उतरने का स्थान या रास्ता पहचानें।', 'படகுத்துறை அல்லது பாதையை அடையாளம் காணவும்.', 'ঘাট বা পথ চিহ্নিত করুন।'),
    t('Compare tidal and seasonal access.', 'ज्वार और मौसम का असर देखें।', 'பருவம் மற்றும் அலைகளை ஒப்பிடவும்.', 'জোয়ার ও ঋতুর প্রভাব দেখুন।'),
    t('Ask for an alternative route.', 'वैकल्पिक रास्ता पूछें।', 'மாற்றுப் பாதை கேட்கவும்.', 'বিকল্প পথ চান।')
  ] : [
    t('Describe drying, repair or market space.', 'सुखाने, मरम्मत या बाज़ार की जगह लिखें।', 'உலர்த்தும் அல்லது விற்பனை இடத்தை விவரிக்கவும்.', 'শুকানো বা বাজারের জায়গা লিখুন।'),
    t('Note affected seasons without household data.', 'परिवार की जानकारी बिना मौसम लिखें।', 'குடும்பத் தகவலின்றி பருவங்களை எழுதவும்.', 'পারিবারিক তথ্য ছাড়া ঋতু লিখুন।'),
    t('Ask about continued access during works.', 'काम के दौरान पहुँच के बारे में पूछें।', 'பணியின்போது அணுகல் பற்றி கேட்கவும்.', 'কাজ চলাকালীন প্রবেশ নিয়ে জিজ্ঞাসা করুন।')
  ];
  const fields = { evidence: t('Evidence reference (sheet, page or dated record)', 'प्रमाण संदर्भ', 'சான்று குறிப்பு', 'প্রমাণের সূত্র'),
    observation: t('Observed impact', 'देखा गया प्रभाव', 'கண்ட தாக்கம்', 'পর্যবেক্ষণ'),
    request: t('Requested action', 'अनुरोध', 'கோரிக்கை', 'অনুরোধ'),
    notes: t('Private notes', 'निजी नोट्स', 'தனிப்பட்ட குறிப்புகள்', 'ব্যক্তিগত নোট') };
  const status = freshness(record);
  const warning = status === 'fresh' ? 'Recent source check only' : status + ' — verify the source again';
  const safe = safeDraft(draft);
  const ready = safe && ['evidence', 'observation', 'request'].every(key => draft[key].trim());
  const caution = t('Current validity, site classification and comment deadline are unconfirmed. No legal or compensation decision.',
    'वर्तमान वैधता, क्षेत्र और समय सीमा अपुष्ट हैं। यह कानूनी निर्णय नहीं है।',
    'செல்லுபடி, மண்டலம், காலக்கெடு உறுதியாகவில்லை. சட்ட முடிவு இல்லை.',
    'বর্তমান বৈধতা, অঞ্চল ও সময়সীমা অনিশ্চিত। এটি আইনি সিদ্ধান্ত নয়।');

  function save(resumable) {
    const text = resumable ? JSON.stringify({ schema: 1, state: record.state, district: record.district, version: record.version, draft }) :
      ['Unofficial impact comment · no submission', record.state + ' / ' + record.district, record.authority,
        caution, 'Source check ' + record.checked + ' · ' + status, record.maps,
        ...record.sources.map(s => [s.date, s.title, s.url].join(' · ')),
        'Citizen observation · unverified', categories[draft.category], stages[draft.stage], certainty[draft.uncertainty],
        ...checks.map((task, i) => (draft.checks.includes(i) ? '[x] ' : '[ ] ') + task),
        ...['evidence', 'observation', 'request'].map(key => fields[key] + '\n' + draft[key])].join('\n');
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: resumable ? 'application/json' : 'text/plain;charset=utf-8' }));
      a.download = resumable ? 'coastal-draft.json' : 'impact-comment.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch { setMessage('Download unavailable. Check your browser settings.'); }
  }

  async function load(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setReading(true);
    try {
      if (file.size > 32768 || !/\.json$/i.test(file.name)) throw Error();
      const result = restore(await file.text(), record);
      setDraft(result.draft);
      setMessage(result.changed ? 'Source changed. Recheck the evidence and amendments.' : 'Draft restored.');
    } catch { setMessage('Invalid draft or different district. Your text is unchanged.'); }
    finally { setReading(false); }
  }

  function select(key, label, values) {
    return <label>{label}<select value={draft[key]} onChange={e => change({ [key]: e.target.value,
      ...(key === 'category' ? { checks: [] } : {}) })}>
      {Object.entries(values).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
    </select></label>;
  }

  return (
    <>
      <h3>{record.district} · {record.state}</h3>
      <p>{record.authority} · <a href={record.maps} target="_blank" rel="noreferrer">Official coastal plan portal</a></p>
      <p role="status">Sources checked {record.checked} · {warning}. {caution}</p>
      <p>Plan approval recorded {record.validity.approval} · End date unknown · No verified open consultation.</p>
      <h4>Selected official notices and amendments</h4>
      <ol>{record.sources.map(s => <li key={s.url}>{s.date} · <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>)}</ol>
      <p>These dates describe published records. Check for later amendments and confirm the exact sheet with the authority before commenting.</p>
      <details>
        <summary>CRZ glossary · simplified explanation of the 2019 notification</summary>
        <p>CRZ means Coastal Regulation Zone. A CZMP is a Coastal Zone Management Plan. An amendment changes earlier wording.</p>
        <dl>
          <dt>CRZ-I</dt><dd>Environmentally sensitive areas and the strip between high and low tide.</dd>
          <dt>CRZ-II</dt><dd>Developed coastal land in specified urban areas.</dd>
          <dt>CRZ-III</dt><dd>Other coastal land, including relatively undisturbed rural areas.</dd>
          <dt>CRZ-IV</dt><dd>Specified coastal and tidal waters and their beds.</dd>
        </dl>
        <p>Use the linked notification for precise definitions. District selection cannot establish a parcel’s zone.</p>
      </details>
      <fieldset disabled={reading}>
        <legend>{t('Private community observations', 'निजी अवलोकन', 'தனிப்பட்ட குறிப்புகள்', 'ব্যক্তিগত পর্যবেক্ষণ')}</legend>
        {select('category', t('Impact', 'प्रभाव', 'தாக்கம்', 'প্রভাব'), categories)}
        {select('stage', t('Manual stage', 'चरण', 'நிலை', 'ধাপ'), stages)}
        {select('uncertainty', 'Your source check', certainty)}
        {draft.uncertainty !== 'compared' && <p role="note">Unresolved. A missing map or failed lookup cannot establish a violation or eligibility.</p>}
        {checks.map((task, i) => <label key={i}><input type="checkbox" checked={draft.checks.includes(i)}
          onChange={e => change({ checks: e.target.checked ? [...draft.checks, i] : draft.checks.filter(n => n !== i) })} /> {task}</label>)}
        <p>Keep precise fishing grounds, names, IDs, credentials and biometrics out of notes. Use non-identifying references only.
          Compare the observation with the plan and propose a practical change.</p>
        {Object.entries(fields).map(([key, label]) => <label key={key}>{label}
          <textarea autoComplete="off" maxLength={800} value={draft[key]} onChange={e => change({ [key]: e.target.value })} /></label>)}
        {!safe && <p role="alert">Remove sensitive information before saving.</p>}
        <p>The summary includes evidence, impact and requested action. Private notes appear only in the unencrypted offline draft.
          Delete downloaded files separately. No official submission occurs.</p>
        <button className="ecb-btn" disabled={!ready} onClick={() => save(false)}>{t('Download summary', 'सार डाउनलोड करें', 'சுருக்கம் பதிவிறக்கு', 'সারাংশ ডাউনলোড')}</button>
        <button className="ecb-btn" disabled={!safe} onClick={() => save(true)}>{t('Save offline draft', 'मसौदा सहेजें', 'வரைவை சேமிக்கவும்', 'খসড়া সংরক্ষণ')}</button>
        <button className="ecb-btn" onClick={() => change(blank)}>Clear draft</button>
        <label>Replace from local JSON draft<input type="file" accept=".json" onChange={load} /></label>
      </fieldset>
      <h4>Local human review</h4>
      <p>Queue only the district, source and reason in the Review tab for a person using this device.
        The builder’s storage consent applies to queue items. No private text is sent or added.</p>
      <label>Reason<select value={reason} onChange={e => setReason(e.target.value)}>
        <option value="incomplete_record">Unclear location</option><option value="correction">Correction</option>
        <option value="source_conflict">Conflicting sources</option>
      </select></label>
      <button className="ecb-btn" onClick={() => {
        const result = queue(record, reason);
        if (result.ok) onQueue('Added to local review queue.');
        setMessage(result.ok ? 'Added to local review queue.' : result.errorMessage);
      }}>Queue for review</button>
      <p role="status">{message}</p>
    </>
  );
}

export default function CrzReview({ language = 'en', onQueue }) {
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const auth = useOptionalAuth();
  const t = (en, hi, ta, bn) => ({ hi, ta, bn }[language] || en);
  const record = lookup(state, district);
  return (
    <section className="ecb-card crz-review" aria-label="Coastal plan review">
      <h2>{crzTabs[language]}</h2>
      <p>Choose a plan area below. Save before changing areas or tabs. Private drafts stay in memory until you leave.
        Translations are unofficial. The linked documents control.</p>
      <label>{t('Coastal state', 'राज्य', 'மாநிலம்', 'রাজ্য')}
        <select value={state} onChange={e => { setState(e.target.value); setDistrict(''); }}>
          <option value="">—</option>{Object.keys(regions).map(s => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label>{t('District list', 'ज़िला सूची', 'மாவட்ட பட்டியல்', 'জেলার তালিকা')}
        <select disabled={!state} value={district} onChange={e => setDistrict(e.target.value)}>
          <option value="">—</option>{regions[state]?.districts.map(d => <option key={d}>{d}</option>)}
        </select>
      </label>
      {state && <div className="crz-coast" role="group" aria-label="Coastal district diagram, north to south, not to scale">
        <span>North ↓</span>{regions[state].districts.map(d => <button className="ecb-btn" key={d} aria-pressed={d === district} onClick={() => setDistrict(d)}>{d}</button>)}
        <span>South · schematic only</span>
      </div>}
      {record.error ? <p role="status">{state ? 'Choose an exact district. Other locations are not covered.' : 'Select a supported state and district.'}</p> :
        <Workspace key={state + district + (auth?.user?.id || 'guest')} record={record} t={t} onQueue={onQueue} />}
    </section>
  );
}
