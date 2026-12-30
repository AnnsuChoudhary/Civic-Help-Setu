import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useOptionalAuth } from '../../context/AuthContext';
import {
  districts,
  lookup,
  stale,
  occasions,
  overlapsSpecialWindow,
  kinds,
  stages,
  add,
  restore,
  revision,
  summary,
  reasons,
  review,
} from './model';
import './noise.css';

function download(text, extension) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'timeline.' + extension;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function NoiseCases() {
  const [hi, setHi] = useState(false);
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [offline, setOffline] = useState(!navigator.onLine);
  const [session, reset] = useState(0);
  const user = useOptionalAuth()?.user;
  const t = (en, hindi) => (hi ? hindi : en);
  const route = lookup(state, district);
  useEffect(() => {
    const update = (event) => setOffline(event.type === 'offline');
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return (
    <section className="ew-card noise-cases" lang={hi ? 'hi' : 'en'} aria-labelledby="noise-title">
      <button type="button" onClick={() => setHi(!hi)}>
        {hi ? 'English' : 'हिन्दी'}
      </button>
      <h2 id="noise-title">{t('Repeated noise case builder', 'बार-बार होने वाले शोर का विवरण')}</h2>
      {offline && (
        <p role="status">
          {t(
            'Offline. Drafts work here. Reconnect for official links.',
            'ऑफ़लाइन। मसौदा बना सकते हैं। सरकारी लिंक के लिए इंटरनेट चाहिए।',
          )}
        </p>
      )}
      <p>
        {t(
          'Use the district list or check the area on the map. Save before switching areas or leaving. Unsaved entries clear.',
          'सूची या नक्शे से जिला जाँचें। क्षेत्र बदलने या जाने से पहले मसौदा सहेजें, वरना विवरण मिट जाएगा।',
        )}
      </p>
      <div className="nc-row">
        <label>
          {t('State or territory', 'राज्य या क्षेत्र')}
          <select
            value={state}
            onChange={(e) => {
              setState(e.target.value);
              setDistrict('');
            }}
          >
            <option value="">—</option>
            <option>Goa</option>
            <option>Delhi</option>
            <option value="other">{t('Other', 'अन्य')}</option>
          </select>
        </label>
        <label>
          {t('District', 'जिला')}
          <select disabled={!state} value={district} onChange={(e) => setDistrict(e.target.value)}>
            <option value="">—</option>
            {districts
              .filter((r) => r.state === state)
              .map((r) => (
                <option key={r.district}>{r.district}</option>
              ))}
            <option value="unknown">{t('Other or unsure', 'अन्य या अनिश्चित')}</option>
          </select>
        </label>
      </div>
      {typeof route === 'string' ? (
        <p role="status">
          {route === 'incomplete'
            ? t('Select both fields for local guidance.', 'स्थानीय जानकारी के लिए दोनों चुनें।')
            : t(
                'Location unknown, conflicting or unavailable. Confirm the district with the local authority.',
                'क्षेत्र अज्ञात, विवादित या अनुपलब्ध है। स्थानीय अधिकारी से जिला जाँचें।',
              )}
        </p>
      ) : (
        <CasePanel
          key={[user?.uid, user?.id, district, session].join(':')}
          route={route}
          t={t}
          clear={() => reset(session + 1)}
        />
      )}
    </section>
  );
}

function CasePanel({ route, t, clear }) {
  const [events, setEvents] = useState([]);
  const [stage, setStage] = useState('draft');
  const [kind, setKind] = useState('speaker');
  const [message, setMessage] = useState('');
  const [reason, setReason] = useState('incomplete_record');
  const [reviewMessage, setReviewMessage] = useState('');
  const goa = route.state === 'Goa';
  const outdated = stale(route.checked);
  const labels = {
    speaker: t('Outdoor loudspeaker', 'खुले में लाउडस्पीकर'),
    equipment: t('Machinery', 'मशीन'),
    draft: t('Draft', 'मसौदा'),
    checking: t('Checking sources', 'स्रोत की जाँच'),
    contacted: t('I contacted the office', 'मैंने कार्यालय से संपर्क किया'),
    closed: t('Closed by me', 'मैंने बंद किया'),
    incomplete_record: t('Location uncertainty', 'स्थान अनिश्चित'),
    correction: t('Correction', 'सुधार'),
    source_conflict: t('Conflicting notices', 'विरोधी सूचनाएँ'),
  };
  function record(e) {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      setEvents(add(events, { ...Object.fromEntries(new FormData(form)), kind }));
      form.reset();
      setMessage(t('Entry added.', 'विवरण जुड़ा।'));
    } catch (error) {
      setMessage(
        error.message === 'duplicate'
          ? t('Already logged.', 'पहले से दर्ज है।')
          : t(
              'Check the past time range, remove sensitive details and keep within 100 entries.',
              'बीते समय की जाँच करें, निजी जानकारी हटाएँ और अधिकतम 100 प्रविष्टियाँ रखें।',
            ),
      );
    }
  }
  async function load(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 250000 || !/\.json$/i.test(file.name)) throw Error();
      const data = restore(await file.text(), route);
      setEvents(data.events);
      setStage(data.stage);
      setMessage(
        data.changed
          ? t('Source changed. Check again.', 'स्रोत बदला है। फिर जाँचें।')
          : t('Draft restored.', 'मसौदा खुला।'),
      );
    } catch {
      setMessage(
        t(
          'Cannot open draft. Check district, dates and JSON file (250 KB maximum).',
          'मसौदा नहीं खुला। जिला, तारीख और JSON फ़ाइल (250 KB तक) जाँचें।',
        ),
      );
    }
  }
  function save(privateFile) {
    try {
      download(
        privateFile
          ? JSON.stringify({
              version: 1,
              state: route.state,
              district: route.district,
              revision: revision(route),
              stage,
              events,
            })
          : summary(route, events, stage),
        privateFile ? 'json' : 'txt',
      );
    } catch {
      setMessage(
        t('Download unavailable. Try another browser.', 'डाउनलोड विफल। दूसरा ब्राउज़र आज़माएँ।'),
      );
    }
  }
  function queue() {
    try {
      const result = review(route, reason);
      if (result.ok)
        return setReviewMessage(t('Queued for local human review.', 'स्थानीय समीक्षा हेतु दर्ज।'));
      if (result.errorCode === 'DUPLICATE_REVIEW_ITEM')
        return setReviewMessage(t('Already pending.', 'समीक्षा लंबित है।'));
    } catch {
      /* Show a local recovery message below. */
    }
    setReviewMessage(t('Queue unavailable. Retry later.', 'सूची अनुपलब्ध। बाद में प्रयास करें।'));
  }
  return (
    <>
      <h3>
        {route.district} · {route.authority}
      </h3>
      <a
        href={
          'https://www.openstreetmap.org/search?query=' +
          encodeURIComponent(route.district + ', ' + route.state + ', India')
        }
        target="_blank"
        rel="noreferrer"
      >
        {t('District map (approximate)', 'जिला नक्शा (अनुमानित)')}
      </a>
      <p>
        {t('Official references checked', 'सरकारी स्रोत जाँचे गए')} {route.checked} ·{' '}
        {t('Validity', 'अवधि')} {route.period || t('end unknown', 'अंत अज्ञात')}
      </p>
      {outdated && (
        <strong role="alert">
          {t(
            'Stale or uncertain source date. Recheck with the office.',
            'पुराना या अनिश्चित स्रोत। कार्यालय से जाँचें।',
          )}
        </strong>
      )}
      <p>
        {goa
          ? t(
              'Goa lists 22:00 to midnight IST for specified celebrations only. Each application is decided separately. Dates (MM-DD) in 2026',
              'गोवा में केवल सूचीबद्ध उत्सवों के लिए रात 10 से मध्यरात्रि तक। हर आवेदन पर अलग निर्णय। 2026 की तारीखें (माह-दिन)',
            ) +
            ' · ' +
            occasions.join(', ')
          : t(
              'Delhi describes a night restriction for outdoor loudspeakers from 22:00 to 06:00 IST. Confirm written permission and any applicable exceptions with police.',
              'दिल्ली में खुले लाउडस्पीकर पर रात 10 से सुबह 6 तक प्रतिबंध का उल्लेख है। लिखित अनुमति और अपवाद पुलिस से जाँचें।',
            )}
      </p>
      <nav aria-label={t('Official sources', 'सरकारी स्रोत')}>
        {[
          [route.notice, t('Loudspeaker notice', 'लाउडस्पीकर सूचना')],
          [route.office, t('Permission guidance', 'अनुमति प्रक्रिया')],
          [
            route.complaint,
            goa
              ? t('Goa Police citizen services', 'गोवा पुलिस नागरिक सेवा')
              : t('Delhi noise complaint', 'दिल्ली शोर शिकायत'),
          ],
        ].map(([url, label]) => (
          <a key={url} href={url} target="_blank" rel="noreferrer">
            {label}
          </a>
        ))}
      </nav>
      <p>
        {goa
          ? t(
              'Ask the district office about a sound permission application for the specific venue and hours. For a complaint, open Goa Police citizen services and choose Grievance Registration.',
              'स्थान और समय के लिए ध्वनि अनुमति आवेदन की जानकारी जिला कार्यालय से लें। शिकायत के लिए गोवा पुलिस नागरिक सेवा में Grievance Registration चुनें।',
            )
          : t(
              'Ask the local police office which authority handles your venue. For a complaint, use the Delhi noise portal.',
              'स्थल के संबंधित अधिकारी की जानकारी स्थानीय पुलिस से लें। शिकायत के लिए दिल्ली शोर पोर्टल खोलें।',
            )}
      </p>
      <p>
        {t(
          'Only the authority can confirm event permission. Missing or conflicting records leave it unknown. Nothing is filed here.',
          'अनुमति की पुष्टि अधिकारी करेंगे। अधूरे या विरोधी रिकॉर्ड में स्थिति अज्ञात है। यहाँ शिकायत जमा नहीं होती।',
        )}
      </p>
      <h3>{t('Private observations · unverified', 'निजी विवरण · अपुष्ट')}</h3>
      <label>
        {t('Source of noise', 'शोर का स्रोत')}
        <select value={kind} onChange={(e) => setKind(e.target.value)}>
          {kinds.map((k) => (
            <option key={k} value={k}>
              {labels[k]}
            </option>
          ))}
        </select>
      </label>
      <ul>
        <li>
          {kind === 'speaker'
            ? t(
                'Check the event, venue, notice dates and permitted hours.',
                'कार्यक्रम, स्थान, सूचना की तिथि और समय जाँचें।',
              )
            : t(
                'Note operating cycles and ask about site-specific conditions. Loudspeaker hours do not apply to this comparison.',
                'मशीन का समय लिखें और स्थल की शर्तें पूछें। लाउडस्पीकर समय से तुलना नहीं होती।',
              )}
        </li>
        <li>
          {t(
            'From a safe place, note impact without confrontation, recordings, names, addresses or ID numbers.',
            'सुरक्षित स्थान से असर लिखें। टकराव, रिकॉर्डिंग, नाम, पते और पहचान संख्या से बचें।',
          )}
        </li>
        <li>
          {t(
            'Review facts before using the complaint portal. Keep any acknowledgement privately.',
            'शिकायत से पहले तथ्य जाँचें। रसीद निजी रखें।',
          )}
        </li>
      </ul>
      <form onSubmit={record} autoComplete="off">
        <div className="nc-row">
          <label>
            {t('Start', 'आरंभ')} (IST)
            <input type="datetime-local" name="start" required />
          </label>
          <label>
            {t('End', 'समाप्ति')} (IST)
            <input type="datetime-local" name="end" required />
          </label>
        </div>
        <label>
          {t('Private note', 'निजी टिप्पणी')}
          <textarea name="note" maxLength={400} spellCheck={false} />
        </label>
        <button>{t('Log incident', 'घटना जोड़ें')}</button>
      </form>
      <p role="status">
        {message} · {t('Entries', 'प्रविष्टियाँ')} {events.length}
      </p>
      <ol>
        {events.map((e, i) => (
          <li key={e.kind + e.start + e.end}>
            {labels[e.kind]} · {e.start} – {e.end} IST
            {overlapsSpecialWindow(route, e) && (
              <strong>
                {' '}
                ·{' '}
                {t('Listed time overlap only. Permission unknown.', 'समय मिलता है। अनुमति अज्ञात।')}
              </strong>
            )}
            <p>{e.note}</p>
            <button onClick={() => setEvents(events.filter((item) => item !== e))}>
              {t('Remove', 'हटाएँ')} {i + 1}
            </button>
          </li>
        ))}
      </ol>
      <label>
        {t('My status', 'मेरी स्थिति')}
        <select value={stage} onChange={(e) => setStage(e.target.value)}>
          {stages.map((s) => (
            <option value={s} key={s}>
              {labels[s]}
            </option>
          ))}
        </select>
      </label>
      <p>
        {t(
          'Memory only. Files stay readable on your device until deleted. Private JSON includes notes. Review times before sharing a summary.',
          'केवल मेमोरी में। फ़ाइलें मिटाने तक पढ़ी जा सकती हैं। JSON में टिप्पणियाँ हैं। सारांश साझा करने से पहले समय जाँचें।',
        )}
      </p>
      <button onClick={() => save(true)}>{t('Save private draft', 'निजी मसौदा सहेजें')}</button>
      <button onClick={() => save(false)}>
        {t('Summary without notes', 'बिना टिप्पणी सारांश')}
      </button>
      <button onClick={clear}>{t('Clear session', 'सत्र मिटाएँ')}</button>
      <label>
        {t('Replace log with local JSON draft', 'स्थानीय JSON से सूची बदलें')}
        <span id="noise-cases-import-help" className="noise-cases__import-help">
          {t(
            'Choose a previously exported JSON case-log backup (maximum 250 KB). This restores the log locally; it does not accept audio, video or photo evidence and does not upload files to an authority.',
            'पहले निर्यात की गई JSON केस-लॉग फ़ाइल चुनें (अधिकतम 250 KB)। यह सूची को केवल स्थानीय रूप से पुनर्स्थापित करती है; इसमें ऑडियो, वीडियो या फ़ोटो साक्ष्य स्वीकार नहीं होते और फ़ाइलें किसी प्राधिकरण को अपलोड नहीं होतीं।',
          )}
        </span>
        <input type="file" accept=".json,application/json" onChange={load} aria-describedby="noise-cases-import-help" id="noise-cases-import-file" />
      </label>
      <details>
        <summary>{t('Request human review', 'मानव समीक्षा')}</summary>
        <p>
          {t(
            'Queue only the district, source and reason on this device. Save your draft before opening the Review tab.',
            'इस उपकरण पर केवल जिला, स्रोत और कारण दर्ज करें। समीक्षा खोलने से पहले मसौदा सहेजें।',
          )}
        </p>
        <label>
          {t('Reason', 'कारण')}
          <select value={reason} onChange={(e) => setReason(e.target.value)}>
            {Object.keys(reasons).map((r) => (
              <option value={r} key={r}>
                {labels[r]}
              </option>
            ))}
          </select>
        </label>
        <button onClick={queue}>{t('Add to local queue', 'स्थानीय सूची में जोड़ें')}</button>
        <p role="status">{reviewMessage}</p>
        <Link to="/environmental-consultation-builder">
          {t('Environmental consultation · Review', 'पर्यावरण परामर्श · समीक्षा')}
        </Link>
      </details>
    </>
  );
}
