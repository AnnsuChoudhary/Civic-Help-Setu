import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOptionalAuth } from '../../context/AuthContext';
import {
  areas,
  channels,
  stages,
  reasons,
  receipt,
  checklist,
  lookup,
  freshness,
  validity,
  sources,
  blank,
  snapshot,
  restore,
  summary,
  requestReview,
} from './model';
import './handover.css';

function Select({ label, value, options, change, labels, optional = true }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {optional && <option value="">—</option>}
        {options.map((k) => (
          <option key={k} value={k}>
            {labels[k] || k}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function Handover() {
  const [hi, setHi] = useState(false);
  const t = (en, hindi) => (hi ? hindi : en);
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [id, setId] = useState('');
  const [offline, setOffline] = useState(!navigator.onLine);
  const [session, reset] = useState(0);
  const user = useOptionalAuth()?.user;
  useEffect(() => {
    const change = (e) => setOffline(e.type === 'offline');
    window.addEventListener('offline', change);
    window.addEventListener('online', change);
    return () => {
      window.removeEventListener('offline', change);
      window.removeEventListener('online', change);
    };
  }, []);
  const labels = {
    other: t('Other or unsure', 'अन्य या अनिश्चित'),
    recycler: t('State recycler directory', 'राज्य पुनर्चक्रण सूची'),
    lg: 'LG India',
    samsung: 'Samsung India',
    draft: t('Preparing', 'तैयारी'),
    contacted: t('Contacted channel', 'संपर्क किया'),
    handed: t('Handed over', 'सौंपा'),
    followup: t('Following up', 'अनुवर्ती कार्रवाई'),
    closed: t('Closed by me', 'मैंने बंद किया'),
    dated: t('Source checked', 'स्रोत जाँचा'),
    stale: t('Stale or uncertain date · recheck', 'पुराना या अनिश्चित स्रोत · फिर जाँचें'),
    unknown: t('Validity unknown', 'वैधता अज्ञात'),
    expired: t(
      'Listed period expired. Check for a renewal before travel.',
      'दर्ज अवधि समाप्त। जाने से पहले नवीनीकरण जाँचें।',
    ),
    unconfirmed: t(
      'Listed period only. Current status unconfirmed.',
      'केवल दर्ज अवधि। वर्तमान स्थिति अपुष्ट।',
    ),
    personal: t('My checklist · unverified', 'मेरी सूची · अपुष्ट'),
    facility: t(
      'Confirm current registration, site address and consumer drop-off directly with the recycler.',
      'पुनर्चक्रण केंद्र का पंजीकरण, पता और उपभोक्ता से संग्रह की पुष्टि करें।',
    ),
    brand: t(
      'Confirm the item, district coverage and named partner through the producer’s own channel.',
      'निर्माता से वस्तु, जिला और संग्रह सहयोगी की पुष्टि करें।',
    ),
    agent: t(
      'Match the collector and location with an independently confirmed booking.',
      'संग्रहकर्ता और स्थान को स्वतंत्र रूप से पुष्ट बुकिंग से मिलाएँ।',
    ),
    date: t('Handover date and place match', 'तारीख और स्थान मिले'),
    recipient: t('Receiving organisation matches', 'प्राप्तकर्ता संस्था मिली'),
    items: t('Device types and quantities match', 'उपकरण प्रकार और संख्या मिले'),
    reference: t('Receipt reference confirmed with issuer', 'जारीकर्ता से रसीद संदर्भ पुष्ट'),
    pause: t(
      'Pause handover. Contact the official channel independently. Never share passwords or OTPs.',
      'सौंपना रोकें। आधिकारिक माध्यम से अलग से पुष्टि करें। पासवर्ड या ओटीपी न दें।',
    ),
    caution: t(
      'Directory entries do not establish current authorisation, walk-in access or a producer partnership.',
      'सूची से वर्तमान अनुमति, सीधे जमा करने की सुविधा या निर्माता की साझेदारी सिद्ध नहीं होती।',
    ),
    incomplete_record: t('Location closed or unclear', 'स्थान बंद या अस्पष्ट'),
    source_conflict: t('Conflicting sources', 'विरोधी स्रोत'),
    correction: t('Listing correction', 'सूची में सुधार'),
  };
  const route = lookup(state, district, id);
  const choices = areas.filter((a) => a.state === state).map((a) => a.district);
  return (
    <section
      className="ewaste-section takeback"
      aria-labelledby="takeback-heading"
      lang={hi ? 'hi' : 'en'}
    >
      <button className="tb-lang" lang={hi ? 'en' : 'hi'} onClick={() => setHi(!hi)}>
        {hi ? 'English' : 'हिन्दी'}
      </button>
      <h2 id="takeback-heading">
        {t('Check a take-back channel and receipt', 'वापसी सेवा और रसीद जाँचें')}
      </h2>
      <p>
        {t(
          'Choose the handover district. Save before switching selections or leaving. Unsaved work clears.',
          'हस्तांतरण जिला चुनें। विकल्प बदलने या पृष्ठ छोड़ने से पहले सहेजें। बिना सहेजा काम मिट जाएगा।',
        )}
      </p>
      {offline && (
        <p role="status">
          {t(
            'Offline. Drafts work here. Reconnect for official sources.',
            'ऑफ़लाइन। मसौदा बना सकते हैं। स्रोत खोलने के लिए इंटरनेट चाहिए।',
          )}
        </p>
      )}
      <div className="tb-grid">
        <Select
          label={t('State', 'राज्य')}
          value={state}
          options={[...new Set(areas.map((a) => a.state)), 'other']}
          change={(v) => {
            setState(v);
            setDistrict('');
          }}
          labels={labels}
        />
        <Select
          label={t('District', 'जिला')}
          value={district}
          options={[...new Set(choices), 'other']}
          change={setDistrict}
          labels={labels}
        />
        <Select
          label={t('Handover channel', 'हस्तांतरण माध्यम')}
          value={id}
          options={channels.map((c) => c.id)}
          change={setId}
          labels={labels}
        />
      </div>
      {typeof route === 'string' ? (
        <p role="status">
          {route === 'empty'
            ? t('Select all three fields to start.', 'तीनों विकल्प चुनें।')
            : t(
                'Location unavailable, uncertain or conflicting. Confirm the district with your state pollution control board.',
                'स्थान अनुपलब्ध या विवादित है। राज्य प्रदूषण नियंत्रण बोर्ड से जिला जाँचें।',
              )}
        </p>
      ) : (
        <Workspace
          key={[state, district, id, user?.uid, user?.id, session].join(':')}
          route={route}
          t={t}
          labels={labels}
          clear={() => reset(session + 1)}
        />
      )}
    </section>
  );
}

function Workspace({ route, t, labels, clear }) {
  const { area, channel } = route;
  const [data, setData] = useState(blank);
  const [message, setMessage] = useState('');
  const [reason, setReason] = useState(reasons[0]);
  const [feedback, setFeedback] = useState('');
  const update = (patch) => setData((prev) => ({ ...prev, ...patch }));
  const pending = receipt.filter((k) => !data.checks.includes(k));
  function save(full) {
    try {
      const text = full ? snapshot(data, route) : summary(data, route, labels);
      const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = full ? 'handover.json' : 'checklist.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage(
        t('Download requested. Check your browser.', 'डाउनलोड अनुरोध किया। ब्राउज़र जाँचें।'),
      );
    } catch {
      setMessage(
        t(
          'Cannot export. Remove identifiers and sensitive details or try another browser.',
          'निर्यात विफल। पहचान और निजी जानकारी हटाएँ या दूसरा ब्राउज़र आज़माएँ।',
        ),
      );
    }
  }
  async function load(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 16000 || !/\.json$/i.test(file.name)) throw Error();
      const result = restore(await file.text(), route);
      setData(result.data);
      setMessage(
        result.changed
          ? t(
              'Sources changed. Checks and stage reset for review.',
              'स्रोत बदले। सूची और चरण फिर जाँचें।',
            )
          : t('Draft restored.', 'मसौदा बहाल।'),
      );
    } catch {
      setMessage(
        t(
          'Check selections and use a matching JSON draft up to 16 KB.',
          'विकल्प जाँचें और 16 KB तक का संबंधित JSON मसौदा चुनें।',
        ),
      );
    }
  }
  function queue() {
    try {
      const result = requestReview(route, reason);
      if (result.ok) return setFeedback(t('Queued on this device.', 'इस उपकरण पर सूची में जोड़ा।'));
      if (result.errorCode === 'DUPLICATE_REVIEW_ITEM')
        return setFeedback(t('Already pending review.', 'समीक्षा पहले से लंबित है।'));
    } catch {
      /* Leave the private case intact. */
    }
    setFeedback(
      t('Review queue unavailable. Retry later.', 'समीक्षा सूची अनुपलब्ध। बाद में प्रयास करें।'),
    );
  }
  return (
    <>
      <h3>
        1 · {area.district} · {labels[channel.id]}
      </h3>
      <p>
        {t('Historical district example', 'जिले का ऐतिहासिक उदाहरण')} · {area.name} ·{' '}
        {area.authority} {area.edition}
      </p>
      <p>
        {area.issued && (
          <span>
            {area.issued} – {area.until} ·{' '}
          </span>
        )}
        <strong>{labels[validity(area)]}</strong>
      </p>
      <p>{labels.caution}</p>
      <ul>
        {sources(route).map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noreferrer">
              {s.authority || s.name}
            </a>{' '}
            · {labels[freshness(s)]} {s.checked}
          </li>
        ))}
      </ul>
      {channel.name && (
        <p>
          {t(
            'Producer policy · local availability and validity unknown.',
            'निर्माता नीति · स्थानीय उपलब्धता और वैधता अज्ञात।',
          )}
        </p>
      )}
      <a
        href={
          'https://www.openstreetmap.org/search?query=' +
          encodeURIComponent(area.district + ', ' + area.state + ', India')
        }
        target="_blank"
        rel="noreferrer"
      >
        {t('Optional district map · approximate', 'वैकल्पिक जिला नक्शा · अनुमानित')}
      </a>
      <h3>2 · {labels.personal}</h3>
      <fieldset>
        <legend>{t('Before collection', 'संग्रह से पहले')}</legend>
        {checklist(channel.id)
          .slice(0, 2)
          .map((k) => (
            <Check key={k} field={k} {...{ labels, data, update }} />
          ))}
        <label>
          <input
            type="checkbox"
            checked={data.warning}
            onChange={(e) => update({ warning: e.target.checked })}
          />
          {t(
            'Agent details differ, pickup is unexpected or someone requests a secret code',
            'संग्रहकर्ता अलग है, अचानक आया या गुप्त कोड माँगा',
          )}
        </label>
        {data.warning && <strong role="alert">{labels.pause}</strong>}
      </fieldset>
      <fieldset>
        <legend>{t('Compare your receipt privately', 'अपनी रसीद निजी रूप से मिलाएँ')}</legend>
        {receipt.map((k) => (
          <Check key={k} field={k} {...{ labels, data, update }} />
        ))}
        <p role="status">
          {pending.length
            ? t(
                'Confirm missing or mismatched details with the issuer. Remaining checks',
                'अधूरी या अलग जानकारी जारीकर्ता से जाँचें। बाकी जाँच',
              ) +
              ' · ' +
              pending.length
            : t(
                'Checks marked by you. Receipt authenticity remains unverified.',
                'जाँच आपने चिह्नित की। रसीद की प्रामाणिकता अपुष्ट है।',
              )}
        </p>
      </fieldset>
      <h3>3 · {t('Private follow-up', 'निजी अनुवर्ती कार्रवाई')}</h3>
      <Select
        label={t('My stage', 'मेरा चरण')}
        value={data.stage}
        options={stages}
        labels={labels}
        change={(stage) => update({ stage })}
        optional={false}
      />
      <label>
        {t(
          'Private note · omit names, identifiers and codes',
          'निजी टिप्पणी · नाम, पहचान और कोड न लिखें',
        )}
        <textarea
          autoComplete="off"
          spellCheck={false}
          maxLength={400}
          value={data.note}
          onChange={(e) => update({ note: e.target.value })}
        />
      </label>
      <p>
        {t(
          'Memory only unless you download. Private JSON includes readable notes until deleted. Review the summary before sharing. Nothing is submitted.',
          'डाउनलोड करने तक केवल मेमोरी में। निजी JSON मिटाने तक टिप्पणियाँ पढ़ी जा सकती हैं। साझा करने से पहले सारांश जाँचें। कुछ जमा नहीं होता।',
        )}
      </p>
      <button onClick={() => save(true)}>{t('Save private draft', 'निजी मसौदा सहेजें')}</button>
      <button onClick={() => save(false)}>
        {t('Summary without note', 'बिना टिप्पणी सारांश')}
      </button>
      <button onClick={clear}>{t('Clear case', 'विवरण मिटाएँ')}</button>
      <label>
        {t('Replace with local JSON draft', 'स्थानीय JSON मसौदे से बदलें')}
        <input type="file" accept=".json" onChange={load} />
      </label>
      <p role="status">{message}</p>
      <details>
        <summary>{t('Request human review', 'मानव समीक्षा का अनुरोध')}</summary>
        <p>
          {t(
            'Only area, channel, source and reason enter the local queue. Save before opening the Review tab.',
            'स्थानीय सूची में केवल क्षेत्र, माध्यम, स्रोत और कारण जाते हैं। समीक्षा खोलने से पहले सहेजें।',
          )}
        </p>
        <Select
          label={t('Reason', 'कारण')}
          value={reason}
          options={reasons}
          labels={labels}
          change={setReason}
          optional={false}
        />
        <button onClick={queue}>{t('Queue locally', 'स्थानीय सूची में जोड़ें')}</button>
        <p role="status">{feedback}</p>
        <Link to="/environmental-consultation-builder">
          {t('Environmental consultation · Review', 'पर्यावरण परामर्श · समीक्षा')}
        </Link>
      </details>
    </>
  );
}

function Check({ field, labels, data, update }) {
  return (
    <label>
      <input
        type="checkbox"
        checked={data.checks.includes(field)}
        onChange={(e) =>
          update({
            checks: e.target.checked
              ? [...data.checks, field]
              : data.checks.filter((k) => k !== field),
          })
        }
      />
      {labels[field]}
    </label>
  );
}
