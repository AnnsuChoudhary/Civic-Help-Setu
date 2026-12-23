import { useState, useEffect } from 'react';
import { useOptionalAuth } from '../../context/AuthContext';
import {
  airTabs,
  sources,
  sensor,
  categories,
  stages,
  reasons,
  lookup,
  stale,
  add,
  summary,
  draft,
  restore,
  queue,
} from './model';
import './air.css';

function Select({ label, value, options, change, labels = {}, required = false }) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {!required && <option value="">—</option>}
        {options.map((k) => (
          <option key={k} value={k}>
            {labels[k] || k}
          </option>
        ))}
      </select>
    </label>
  );
}

function External({ url, children }) {
  return (
    <a href={url} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

export default function AirGrievance({ language = 'en', onQueue }) {
  const t = (en, hi, bn, ta) => ({ hi, bn, ta })[language] || en;
  const user = useOptionalAuth()?.user;
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [kind, setKind] = useState('');
  const [epoch, reset] = useState(0);
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const change = (e) => setOffline(e.type === 'offline');
    window.addEventListener('online', change);
    window.addEventListener('offline', change);
    return () => {
      window.removeEventListener('online', change);
      window.removeEventListener('offline', change);
    };
  }, []);
  const labels = {
    other: t('Other or unsure', 'अन्य या अनिश्चित', 'অন্য বা অনিশ্চিত', 'மற்றவை அல்லது தெரியாது'),
    dust: t('Dust', 'धूल', 'ধুলো', 'தூசி'),
    burning: t('Open burning', 'खुले में जलाना', 'খোলা স্থানে পোড়ানো', 'திறந்தவெளி எரிப்பு'),
    industry: t(
      'Industrial emissions',
      'औद्योगिक उत्सर्जन',
      'শিল্প নির্গমন',
      'தொழிற்சாலை வெளியேற்றம்',
    ),
    vehicle: t('Vehicle smoke', 'वाहन का धुआँ', 'গাড়ির ধোঁয়া', 'வாகனப் புகை'),
    draft: t('Draft', 'मसौदा', 'খসড়া', 'வரைவு'),
    checked: t('Reviewed by me', 'मैंने जाँचा', 'আমি যাচাই করেছি', 'நான் பார்த்தேன்'),
    contacted: t(
      'I contacted the office',
      'मैंने संपर्क किया',
      'যোগাযোগ করেছি',
      'தொடர்பு கொண்டேன்',
    ),
    followUp: t('Following up', 'अनुवर्ती कार्रवाई', 'খোঁজ নিচ্ছি', 'தொடர் நடவடிக்கை'),
    closed: t('Closed by me', 'मैंने बंद किया', 'আমি বন্ধ করেছি', 'முடித்தேன்'),
    incomplete_record: t(
      'Location uncertainty',
      'स्थान अनिश्चित',
      'স্থান অনিশ্চিত',
      'இடம் தெளிவில்லை',
    ),
    correction: t('Correction', 'सुधार', 'সংশোধন', 'திருத்தம்'),
    source_conflict: t(
      'Conflicting sources',
      'विरोधी स्रोत',
      'বিরোধী সূত্র',
      'முரண்படும் ஆதாரங்கள்',
    ),
  };
  const route = lookup(state, district, kind);
  const areas = sources.find((r) => r.state === state)?.districts || [];
  return (
    <div className="air-case ecb-panel" lang={language}>
      <h2>{airTabs[language]}</h2>
      {offline && (
        <p role="status">
          {t(
            'Offline. Keep drafting here and reconnect to open portals.',
            'ऑफ़लाइन। मसौदा जारी रखें, पोर्टल के लिए इंटरनेट चाहिए।',
            'অফলাইন। খসড়া লিখুন, পোর্টালে যেতে ইন্টারনেট দরকার।',
            'இணைப்பு இல்லை. வரைவைத் தொடரலாம்.',
          )}
        </p>
      )}
      <p>
        {t(
          'Choose the incident area. Save before changing selections or leaving. Unsaved entries will clear.',
          'घटना का क्षेत्र चुनें। विकल्प बदलने या पृष्ठ छोड़ने से पहले सहेजें।',
          'ঘটনার এলাকা বেছে নিন। বদলানোর আগে সংরক্ষণ করুন।',
          'சம்பவ இடத்தைத் தேர்ந்தெடுக்கவும். மாற்றும் முன் சேமிக்கவும்.',
        )}
      </p>
      <div className="air-fields">
        <Select
          label={t('State or territory', 'राज्य या क्षेत्र', 'রাজ্য', 'மாநிலம்')}
          value={state}
          options={[...new Set(sources.map((r) => r.state)), 'other']}
          labels={labels}
          change={(v) => {
            setState(v);
            setDistrict('');
          }}
        />
        <Select
          label={t('District', 'जिला', 'জেলা', 'மாவட்டம்')}
          value={district}
          options={[...new Set(areas), 'other']}
          labels={labels}
          change={setDistrict}
        />
        <Select
          label={t('Concern', 'समस्या', 'সমস্যা', 'பிரச்சினை')}
          value={kind}
          options={categories}
          labels={labels}
          change={setKind}
        />
      </div>
      {typeof route === 'string' ? (
        <p role="status">
          {route === 'empty'
            ? t(
                'Select all three to see official channels.',
                'तीनों विकल्प चुनें।',
                'তিনটি বাছুন।',
                'மூன்றையும் தேர்வு செய்யவும்.',
              )
            : t(
                'Unknown, conflicting or unavailable location. Verify the district with the local office.',
                'क्षेत्र अज्ञात या विवादित है। स्थानीय कार्यालय से जाँचें।',
                'এলাকা অনিশ্চিত। স্থানীয় দপ্তরে যাচাই করুন।',
                'இடம் உறுதியாகவில்லை. உள்ளூரில் சரிபார்க்கவும்.',
              )}
        </p>
      ) : (
        <CaseLog
          key={[state, district, kind, user?.uid, user?.id, epoch].join(':')}
          route={route}
          t={t}
          labels={labels}
          onQueue={onQueue}
          clear={() => reset(epoch + 1)}
        />
      )}
    </div>
  );
}

function CaseLog({ route: r, t, labels, onQueue, clear }) {
  const [log, setLog] = useState([]);
  const [stage, setStage] = useState('draft');
  const [reason, setReason] = useState(reasons[0]);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');
  const prompts = {
    dust: t(
      'Note road or construction activity and how far dust spread.',
      'सड़क या निर्माण गतिविधि और धूल का फैलाव लिखें।',
      'রাস্তা বা নির্মাণকাজ ও ধুলোর বিস্তার লিখুন।',
      'சாலை அல்லது கட்டுமானப் பணியையும் தூசி பரவலையும் குறிக்கவும்.',
    ),
    burning: t(
      'Describe visible smoke and duration from a safe distance.',
      'सुरक्षित दूरी से धुआँ और अवधि लिखें।',
      'নিরাপদ দূরত্ব থেকে ধোঁয়া ও সময় লিখুন।',
      'பாதுகாப்பான தூரத்தில் புகை மற்றும் நேரத்தைக் குறிக்கவும்.',
    ),
    industry: t(
      'Note plume direction and frequency without assigning blame.',
      'बिना आरोप धुएँ की दिशा और आवृत्ति लिखें।',
      'দোষারোপ ছাড়া ধোঁয়ার দিক ও পুনরাবৃত্তি লিখুন।',
      'குற்றம் சாட்டாமல் புகையின் திசை மற்றும் அடிக்கடியைக் குறிக்கவும்.',
    ),
    vehicle: t(
      'Note traffic direction and vehicle type. Avoid plates and faces.',
      'दिशा और वाहन प्रकार लिखें। नंबर और चेहरे छोड़ें।',
      'দিক ও গাড়ির ধরন লিখুন। নম্বর বা মুখ এড়ান।',
      'திசை மற்றும் வாகன வகையைக் குறிக்கவும். எண்கள், முகங்கள் வேண்டாம்.',
    ),
  };
  function record(e) {
    e.preventDefault();
    const form = e.currentTarget;
    try {
      setLog(add(log, Object.fromEntries(new FormData(form))));
      form.reset();
      setMessage(t('Added', 'जोड़ा गया', 'যোগ হয়েছে', 'சேர்க்கப்பட்டது'));
    } catch (err) {
      setMessage(
        err.message === 'duplicate'
          ? t(
              'Minute already logged.',
              'समय पहले दर्ज है।',
              'সময় আগেই লেখা হয়েছে।',
              'நேரம் ஏற்கனவே உள்ளது.',
            )
          : t(
              'Use a past time and a short non-identifying note. Limit 100 entries.',
              'बीता समय और बिना पहचान का विवरण दें। सीमा 100।',
              'অতীতের সময় ও পরিচয়হীন বিবরণ দিন। সীমা ১০০।',
              'கடந்த நேரம் மற்றும் தனிவிவரமற்ற குறிப்பு தேவை. வரம்பு 100.',
            ),
      );
    }
  }
  async function open(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      if (file.size > 200000 || !/\.json$/i.test(file.name)) throw Error();
      const data = restore(r, await file.text());
      setLog(data.log);
      setStage(data.stage);
      setMessage(
        data.changed
          ? t(
              'Sources changed. Recheck the route.',
              'स्रोत बदला है। फिर जाँचें।',
              'সূত্র বদলেছে। আবার দেখুন।',
              'ஆதாரம் மாறியது. சரிபார்க்கவும்.',
            )
          : t('Restored', 'बहाल', 'পুনরুদ্ধার', 'மீட்டெடுக்கப்பட்டது'),
      );
    } catch {
      setMessage(
        t(
          'Check district, concern and JSON file (200 KB maximum).',
          'जिला, समस्या और JSON फ़ाइल जाँचें (200 KB तक)।',
          'জেলা, বিষয় ও JSON যাচাই করুন।',
          'மாவட்டம், வகை, JSON சரிபார்க்கவும்.',
        ),
      );
    }
  }
  function save(full) {
    try {
      const a = document.createElement('a');
      const url = URL.createObjectURL(
        new Blob([full ? draft(r, log, stage) : summary(r, log, stage)], {
          type: 'text/plain;charset=utf-8',
        }),
      );
      a.download = full ? 'draft.json' : 'summary.txt';
      a.href = url;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setMessage(t('Download unavailable', 'डाउनलोड विफल', 'ডাউনলোড ব্যর্থ', 'பதிவிறக்கம் தோல்வி'));
    }
  }
  function request() {
    try {
      const result = queue(r, reason);
      if (result.ok) {
        const msg = t(
          'Queued locally',
          'स्थानीय सूची में जोड़ा',
          'স্থানীয় তালিকায় যুক্ত',
          'உள்ளூரில் சேர்க்கப்பட்டது',
        );
        setFeedback(msg);
        onQueue?.(msg);
        return;
      }
      if (result.errorCode === 'DUPLICATE_REVIEW_ITEM')
        return setFeedback(
          t('Already pending', 'पहले से लंबित', 'আগেই অপেক্ষায়', 'ஏற்கனவே நிலுவையில்'),
        );
    } catch {
      /* Keep the private log available if the queue fails. */
    }
    setFeedback(
      t(
        'Queue unavailable. Retry later.',
        'बाद में प्रयास करें।',
        'পরে চেষ্টা করুন।',
        'பிறகு முயற்சிக்கவும்.',
      ),
    );
  }
  return (
    <>
      <h3>
        1 · {r.district}, {r.state} · {labels[r.kind]}
      </h3>
      <External
        url={
          'https://www.openstreetmap.org/search?query=' +
          encodeURIComponent(r.district + ', ' + r.state + ', India')
        }
      >
        {t(
          'Optional district map · approximate',
          'वैकल्पिक जिला नक्शा · अनुमानित',
          'ঐচ্ছিক জেলা মানচিত্র',
          'விருப்ப மாவட்ட வரைபடம்',
        )}
      </External>
      <p>
        {t(
          'Official channels checked',
          'सरकारी स्रोत जाँचे',
          'সরকারি সূত্র যাচাই',
          'அரசு வழி சரிபார்ப்பு',
        )}{' '}
        {r.checked} · {t('Validity', 'वैधता', 'মেয়াদ', 'செல்லுபடி')}{' '}
        {r.from || r.until
          ? [r.from || '?', r.until || '?'].join(' – ')
          : t('unknown', 'अज्ञात', 'অজানা', 'தெரியாது')}
      </p>
      {(stale(r) || stale(sensor)) && (
        <strong role="alert">
          {t(
            'Stale or uncertain. Recheck before use.',
            'पुराना या अनिश्चित। फिर जाँचें।',
            'পুরনো বা অনিশ্চিত। যাচাই করুন।',
            'பழைய தகவல். சரிபார்க்கவும்.',
          )}
        </strong>
      )}
      <p>
        <External url={r.url}>{r.authority}</External> ·{' '}
        {r.indirect
          ? t(
              'General pollution contact. Confirm who handles this category.',
              'सामान्य प्रदूषण संपर्क। अधिकारी की पुष्टि करें।',
              'সাধারণ যোগাযোগ। দায়িত্ব যাচাই করুন।',
              'பொது தொடர்பு. பொறுப்பை உறுதி செய்யவும்.',
            )
          : t(
              'Listed reporting category',
              'सूचीबद्ध श्रेणी',
              'তালিকাভুক্ত বিভাগ',
              'பட்டியலிட்ட வகை',
            )}
      </p>
      <p>
        <External url={r.help}>{r.referral}</External> ·{' '}
        {r.alternate
          ? t(
              'Check the published dust and waste burning contact.',
              'धूल और कचरा जलाने के लिए प्रकाशित संपर्क जाँचें।',
              'ধুলো ও বর্জ্য পোড়ানোর যোগাযোগ দেখুন।',
              'தூசி மற்றும் கழிவு எரிப்பு தொடர்பைச் சரிபார்க்கவும்.',
            )
          : t(
              'For service issues, ask for referral to the responsible department.',
              'सेवा समस्या पर संबंधित विभाग पूछें।',
              'পরিষেবা সমস্যা হলে সংশ্লিষ্ট দপ্তর জিজ্ঞাসা করুন।',
              'சேவை பிரச்சினைக்கு உரிய துறையைக் கேட்கவும்.',
            )}
      </p>
      <h3>2 · {t('Evidence checklist', 'साक्ष्य सूची', 'প্রমাণ তালিকা', 'ஆதாரப் பட்டியல்')}</h3>
      <ul>
        <li>{prompts[r.kind]}</li>
        <li>
          {t(
            'Record time and a public landmark only if safe. Avoid personal details.',
            'सुरक्षित हो तो समय और सार्वजनिक स्थल लिखें। निजी विवरण न दें।',
            'নিরাপদ হলে সময় ও প্রকাশ্য স্থান লিখুন। পরিচয় দেবেন না।',
            'பாதுகாப்பாக இருந்தால் நேரம், பொது இடம் மட்டும் குறிக்கவும்.',
          )}
        </li>
        <li>
          {t(
            'Sensors can be biased. Record units and averaging period. A reading cannot establish a source or violation.',
            'सेंसर गलत हो सकते हैं। इकाई और औसत अवधि लिखें। रीडिंग से स्रोत या उल्लंघन सिद्ध नहीं होता।',
            'সেন্সরে ভুল হতে পারে। একক ও গড় সময় লিখুন। রিডিং লঙ্ঘনের প্রমাণ নয়।',
            'கருவியில் பிழை இருக்கலாம். அலகு, சராசரி நேரம் குறிக்கவும். அளவீடு மீறலை நிரூபிக்காது.',
          )}{' '}
          <External url={sensor.url}>{sensor.authority}</External> · {sensor.checked}
        </li>
      </ul>
      <form onSubmit={record} autoComplete="off">
        <label>
          {t('Observed at', 'देखने का समय', 'সময়', 'நேரம்')} (IST)
          <input type="datetime-local" name="when" required />
        </label>
        <label>
          {t(
            'Private observation · unverified',
            'निजी अवलोकन · अपुष्ट',
            'ব্যক্তিগত পর্যবেক্ষণ · অযাচাইকৃত',
            'தனிப்பட்ட பதிவு · உறுதியற்றது',
          )}
          <textarea name="note" spellCheck={false} required maxLength={300} />
        </label>
        <button>{t('Add entry', 'जोड़ें', 'যোগ করুন', 'சேர்க்க')}</button>
      </form>
      <p role="status">
        {message} · {log.length}/100
      </p>
      <ol>
        {log.map((e, i) => (
          <li key={e.when}>
            {e.when} IST · {e.note}{' '}
            <button onClick={() => setLog(log.filter((item) => item !== e))}>
              {t('Remove', 'हटाएँ', 'মুছুন', 'நீக்கவும்')} {i + 1}
            </button>
          </li>
        ))}
      </ol>
      <h3>
        3 ·{' '}
        {t(
          'Review and follow up',
          'जाँच और अनुवर्ती कार्रवाई',
          'পর্যালোচনা ও অনুসরণ',
          'சரிபார்ப்பு மற்றும் தொடர்ச்சி',
        )}
      </h3>
      <p>
        {t(
          'Only the authority decides. Nothing is filed here. Keep any acknowledgement privately.',
          'निर्णय अधिकारी करेंगे। यहाँ शिकायत दर्ज नहीं होती। रसीद निजी रखें।',
          'সিদ্ধান্ত কর্তৃপক্ষের। এখানে অভিযোগ জমা হয় না। রসিদ রাখুন।',
          'அதிகாரி முடிவு செய்வார். இங்கு புகார் சமர்ப்பிக்கப்படாது. ரசீதை வைத்திருங்கள்.',
        )}
      </p>
      <Select
        required
        label={t('My status', 'मेरी स्थिति', 'আমার অবস্থা', 'என் நிலை')}
        value={stage}
        options={stages}
        labels={labels}
        change={setStage}
      />
      <p>
        {t(
          'Memory only, even with local storage enabled. JSON includes readable notes until you delete the file. Review dates before sharing.',
          'केवल मेमोरी में। JSON मिटाने तक टिप्पणियाँ पढ़ी जा सकती हैं। साझा करने से पहले जाँचें।',
          'শুধু মেমরিতে। JSON মুছে ফেলা পর্যন্ত নোট পড়া যায়।',
          'நினைவகத்தில் மட்டும். JSON கோப்பை நீக்கும் வரை குறிப்புகளைப் படிக்கலாம்.',
        )}
      </p>
      <button onClick={() => save(true)}>
        {t('Save private JSON', 'निजी JSON सहेजें', 'ব্যক্তিগত JSON রাখুন', 'தனிப்பட்ட JSON சேமி')}
      </button>
      <button onClick={() => save(false)}>
        {t(
          'Summary without notes',
          'बिना टिप्पणी सारांश',
          'নোট ছাড়া সারাংশ',
          'குறிப்பில்லா சுருக்கம்',
        )}
      </button>
      <button onClick={clear}>{t('Clear case', 'विवरण मिटाएँ', 'মুছুন', 'அழிக்கவும்')}</button>
      <label>
        {t(
          'Replace log with local JSON',
          'स्थानीय JSON से सूची बदलें',
          'JSON দিয়ে তালিকা বদলান',
          'JSON மூலம் மாற்றவும்',
        )}
        <input type="file" accept=".json" onChange={open} />
      </label>
      <details>
        <summary>
          {t('Human review', 'मानव समीक्षा', 'মানব পর্যালোচনা', 'மனித மதிப்பாய்வு')}
        </summary>
        <p>
          {t(
            'Only district, category, source and reason enter the local Review tab. No external report.',
            'स्थानीय समीक्षा में सिर्फ जिला, श्रेणी, स्रोत और कारण जाएँगे।',
            'স্থানীয় পর্যালোচনায় শুধু জেলা, ধরন, সূত্র ও কারণ যাবে।',
            'உள்ளூர் மதிப்பாய்வில் மாவட்டம், வகை, ஆதாரம், காரணம் மட்டும்.',
          )}
        </p>
        <Select
          required
          label={t('Reason', 'कारण', 'কারণ', 'காரணம்')}
          value={reason}
          options={reasons}
          labels={labels}
          change={setReason}
        />
        <button onClick={request}>
          {t('Queue for review', 'समीक्षा में जोड़ें', 'পর্যালোচনায় পাঠান', 'மதிப்பாய்வில் சேர்')}
        </button>
        <p role="status">{feedback}</p>
      </details>
    </>
  );
}
