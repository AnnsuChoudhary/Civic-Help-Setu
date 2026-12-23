import { useEffect, useRef, useState } from 'react'
import { withCsrfHeaders } from '../../../utils/csrf.js'
import { safeHttpUrl } from '../../../utils/safeContent'
import { graph, sample } from './graph.js'
import './rules.css'

const copy = {
  title: ['Scheme rule review', 'योजना नियम समीक्षा'],
  intro: ['Follow each scheme to its region, benefit and source. Differences are computed. A review records a preference only and cannot change benefits.', 'योजना से क्षेत्र, लाभ और स्रोत तक देखें। अंतर की गणना होती है। समीक्षा में केवल राय दर्ज होती है, लाभ नहीं बदलते।'],
  official: ['Official source', 'आधिकारिक स्रोत'], internal: ['Internal data · unverified', 'आंतरिक डेटा · अपुष्ट'],
  sample: ['Synthetic example', 'काल्पनिक उदाहरण'], active: ['Current', 'वर्तमान'],
  stale: ['Verification overdue or invalid', 'सत्यापन लंबित या अमान्य'], future: ['Upcoming', 'आगामी'],
  old: ['Superseded', 'प्रतिस्थापित'], replaces: ['Replaces', 'की जगह'],
  effective: ['Effective', 'प्रभावी'], verified: ['Last verified', 'पिछला सत्यापन'],
  unknown: ['Unknown', 'अज्ञात'], conflict: ['Computed conflict', 'गणना में विरोध'],
  clear: ['No discrepancy detected', 'कोई अंतर नहीं मिला'], resolved: ['Reviewer preference', 'समीक्षक की पसंद'],
  source: ['Choose a source', 'स्रोत चुनें'], evidence: ['Evidence checked', 'प्रमाण जाँचा'],
  correction: ['Correction confirmed', 'सुधार की पुष्टि'], reason: ['Reason', 'कारण'],
  save: ['Record decision', 'निर्णय दर्ज करें'], recheck: ['Reopen for review', 'पुनः समीक्षा करें'],
  audit: ['Reviewer history', 'समीक्षा इतिहास'], offline: ['Offline. Reconnect and refresh before reviewing.', 'ऑफ़लाइन। समीक्षा से पहले इंटरनेट जोड़ें और फिर लोड करें।'],
  failed: ['Review unavailable. Check your access and refresh to confirm the latest state.', 'समीक्षा उपलब्ध नहीं। अनुमति जाँचें और फिर लोड करें।'],
  changed: ['Record changed or locked. Refresh before retrying.', 'रिकॉर्ड बदला या बंद है। फिर लोड करें।'],
  busy: ['Updating…', 'अपडेट जारी है…'], refresh: ['Refresh', 'फिर लोड करें'],
  empty: ['No matching rules. Change the filter.', 'मिलते नियम नहीं हैं। फ़िल्टर बदलें।'],
  filter: ['Conflicts only', 'केवल विरोध'], preview: ['Read-only synthetic preview', 'केवल पढ़ने के लिए काल्पनिक उदाहरण'],
  saved: ['Decision recorded', 'निर्णय दर्ज हुआ'], language: ['Language', 'भाषा'],
}

export function RuleGroup({ group, t, submit, disabled }) {
  const { records, selected, conflict, active, history } = group
  return <article>
    <h4>{group.scheme} → {group.jurisdiction} → {group.benefit}</h4>
    <strong className={conflict ? 'sr-warning' : ''}>{t(conflict ? 'conflict' : 'clear')}</strong>
    {selected && <p>{t('resolved')} · {selected}</p>}
    <ul>{records.map(row => <li key={row.id}>
      <strong>{row.value} {group.benefit}</strong> ← {t(row.kind)} ·{' '}
      {row.kind === 'official' ? <a href={safeHttpUrl(row.url)} target="_blank" rel="noopener noreferrer">{row.source}</a> : row.source}
      <div>{row.id} · v{row.version} · {t(row.future ? 'future' : group.replaced.includes(row.id) ? 'old' : 'active')}
        {row.replaces && ' · ' + t('replaces') + ' ' + row.replaces}</div>
      <div>{t('effective')} {row.effective || t('unknown')} · {t('verified')} {row.verified || t('unknown')}</div>
      {row.stale && <strong className="sr-warning">{t('stale')}</strong>}
    </li>)}</ul>
    {conflict && <form onSubmit={event => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      submit({ key: group.key, selected: data.get('selected'), reason: selected ? 'recheck' : data.get('reason') })
    }}>
      <fieldset disabled={disabled || (group.blocked && !selected)}>
        <legend>{group.scheme} · {group.jurisdiction}</legend>
        {!selected && <>
          <label>{t('source')}<select name="selected" required defaultValue="">
            <option value="">—</option>
            {active.map(row => <option key={row.id} value={row.id}>{row.id} · {row.value}</option>)}
          </select></label>
          <label>{t('reason')}<select name="reason" required defaultValue="">
            <option value="">—</option>
            <option value="evidence">{t('evidence')}</option>
            <option value="correction">{t('correction')}</option>
          </select></label>
        </>}
        <button type="submit">{t(selected ? 'recheck' : 'save')}</button>
      </fieldset>
    </form>}
    {!!history.length && <details><summary>{t('audit')} ({history.length})</summary>
      <ol>{history.map((item, i) => <li key={i}>
        <time dateTime={item.at}>{item.at}</time> · {item.reviewer} · {t(item.reason)} · {item.selected}
        <div>{item.versions.map(row => <div key={row.id}>{row.source} · {row.id} v{row.version} = {row.value}
          {' · '}{t('verified')} {row.verified || t('unknown')}</div>)}</div>
      </li>)}</ol>
    </details>}
  </article>
}

const preview = graph(sample).map(group => ({ ...group, key: group.history[0].id, records: group.history, history: [] }))

export default function RuleConsole({ getToken }) {
  const [hi, setHi] = useState(false)
  const [filter, setFilter] = useState(false)
  const [state, setState] = useState({ status: 'busy' })
  const [request, setRequest] = useState(0)
  const pending = useRef(null)
  const t = key => copy[key]?.[hi ? 1 : 0] || key
  useEffect(() => {
    const action = pending.current
    pending.current = null
    const controller = new AbortController()
    const { signal } = controller
    function offline() {
      controller.abort()
      setState({ status: 'offline' })
    }
    async function load() {
      if (!navigator.onLine) return offline()
      setState(previous => ({ ...previous, status: 'busy' }))
      try {
        const token = await getToken?.()
        if (!token) throw Error()
        const response = await fetch('/api/scheme-rule-review', {
          signal, cache: 'no-store', method: action?.body ? 'POST' : 'GET',
          headers: withCsrfHeaders({ Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }),
          body: JSON.stringify(action?.body),
        })
        if (signal.aborted) return
        if (!response.ok) return setState({ status: response.status === 409 ? 'changed' : 'failed' })
        const data = await response.json()
        if (!Number.isSafeInteger(data.revision) || !Array.isArray(data.groups) ||
            !data.groups.every(g => [g.records, g.history, g.active, g.replaced].every(Array.isArray))) throw Error()
        if (!signal.aborted) setState({ ...data, status: action?.body ? 'saved' : '' })
      } catch {
        if (!signal.aborted) setState({ status: 'failed' })
      }
    }
    window.addEventListener('offline', offline)
    load()
    return () => { controller.abort(); window.removeEventListener('offline', offline) }
  }, [getToken, request])
  const groups = (state.groups || preview).filter(item => !filter || item.conflict)
  return <section className="scheme-review" lang={hi ? 'hi' : 'en'} aria-label={t('title')}>
    <h3>{t('title')}</h3>
    <p>{t('intro')}</p>
    <label>{t('language')} <select value={hi ? 'hi' : 'en'} onChange={e => setHi(e.target.value === 'hi')}>
      <option value="en">English</option><option value="hi">हिन्दी</option>
    </select></label>
    <label><input type="checkbox" checked={filter} onChange={e => setFilter(e.target.checked)} /> {t('filter')}</label>
    <button type="button" disabled={state.status === 'busy'} onClick={() => setRequest(value => value + 1)}>{t('refresh')}</button>
    <p role="status">{state.status && t(state.status)}</p>
    {!state.groups && <strong>{t('preview')}</strong>}
    {!groups.length && <p>{t('empty')}</p>}
    {groups.map(group => <RuleGroup key={group.key + state.revision} group={group} t={t}
      disabled={!state.groups || state.status === 'busy'}
      submit={body => {
        pending.current = { body: { ...body, revision: state.revision } }
        setRequest(value => value + 1)
      }} />)}
  </section>
}
