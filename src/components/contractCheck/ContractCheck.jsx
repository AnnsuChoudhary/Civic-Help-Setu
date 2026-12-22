import { safeHttpUrl } from '../../utils/safeContent'
import { useEffect, useState } from 'react'
import { safety, countries, services, clauses, sides, choices, risk, edit, emptyRows, key, validDate, plan, resume, sources, timeline, version } from './plan'
import './guide.css'

function Reference({ id }) {
  const { url, authority, name, effective, verified } = sources[id]
  return <small><a href={safeHttpUrl(url)} target="_blank" rel="noopener noreferrer">{authority} · {name}</a> · {effective} · Verified {verified}</small>
}

export default function ContractCheck() {
  const [input, setInput] = useState({})
  const [consent, setConsent] = useState(false)
  const [rows, setRows] = useState(emptyRows)
  const [message, setMessage] = useState('')
  const [online, setOnline] = useState(navigator.onLine)
  const [now, setNow] = useState(Date.now)
  const guidance = sides.map(side => plan(input[side], now))
  const result = guidance.every(Boolean)
  function update(i, field, value) {
    setConsent(false)
    setMessage('')
    setRows(edit(rows, i, field, value))
  }

  useEffect(() => {
    function refresh() {
      setOnline(navigator.onLine)
      setNow(Date.now())
      try {
        const raw = sessionStorage.getItem(key)
        if (raw && Date.now() - JSON.parse(raw)?.time >= 86400000) {
          sessionStorage.removeItem(key)
          setMessage('Expired local copy deleted.')
        }
      } catch {
        setMessage('Local storage unavailable or damaged. You can still plan here.')
      }
    }
    refresh()
    const check = setInterval(refresh, 60000)
    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(check)
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [])

  function download() {
    try {
      const blob = new Blob([timeline(input, rows)], { type: 'text/plain;charset=utf-8' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.href = url
      link.download = 'checklist.txt'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setMessage('Download unavailable. Try printing the checklist.')
    }
  }

  function handleStorage(action, timestamp) {
    setConsent(false)
    try {
      if (action === 'Save') {
        const snapshot = {
          version, time: timestamp, input,
          rows,
        }
        sessionStorage.setItem(key, JSON.stringify(snapshot))
        setMessage('Snapshot saved on this tab. Save again to update it.')
      } else if (action === 'Resume') {
        const raw = sessionStorage.getItem(key)
        if (!raw) return setMessage('No saved plan on this tab.')
        const saved = resume(raw, timestamp)
        setInput(saved.input)
        setRows(saved.rows)
        setNow(timestamp)
        setMessage('Comparison restored. Check your selections.')
      } else {
        setInput({})
        setRows(emptyRows())
        sessionStorage.removeItem(key)
        setMessage('Saved copy deleted.')
      }
    } catch {
      setMessage('Cannot use the saved copy. Storage may be blocked or the plan damaged or expired.')
    }
  }

  return (
    <details className="contract-check">
      <summary>Compare overseas job offers and contract risks</summary>
      <div className="cc3922-urgent">
        <h2>Safety first</h2>
        <p>If threatened or confined, seek local emergency help when safe. Do not delay for this checklist.</p>
        <p>{safety(now)} <Reference id="india" /></p>
      </div>
      <p>Choose the workplace and role for each offer. Use the same location for two versions of one offer. Keep names, pay amounts, contracts, passwords, codes and scans off this page.</p>
      {!online && <p role="status">Offline. Keep this tab open and verify links when reconnected.</p>}
      <p>Changing a workplace or role resets that offer and all review dates and ticks. Changing a clause resets that row.</p>
      <div className="cc3922-pair">
        {sides.map(side => <div key={side}>
          <strong>Offer {side.toUpperCase()}</strong>
          {Object.entries({ country: countries, service: services }).map(([field, options]) =>
            <label key={field}>{field === 'country' ? 'Workplace' : 'Role'}
              <select aria-label={'Offer ' + side.toUpperCase() + ' ' + field} value={input[side]?.[field] || ''} onChange={e => {
                setInput({ ...input, [side]: { ...input[side], [field]: e.target.value } })
                setRows(rows.map(row => ({ ...row, [side]: '', done: false, date: '' })))
                setConsent(false)
                setMessage('')
                setNow(Date.now())
              }}>
                <option value="">Choose…</option>
                {Object.entries(options).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
              </select>
              <span className="cc3922-print">{options[input[side]?.[field]]}</span>
            </label>)}
        </div>)}
      </div>
      <div className="cc3922-pair" aria-live="polite">
        {sides.map((side, i) => <div key={side}>
          {guidance[i] && <h3>Offer {side.toUpperCase()} · {countries[input[side].country]}</h3>}
          {guidance[i]?.map(({ id, text }) => <p key={id}>{text} {id && <Reference id={id} />}</p>)}
        </div>)}
      </div>
      <p>These are questions for comparing private offers. Local authorities and courts decide disputes within their powers. Ask a qualified adviser about unclear terms. This tool cannot certify validity, give legal advice or submit anything.</p>
      {!result && <p>Choose both workplaces and roles to begin.</p>}
      {result && <>
        <h2 aria-live="polite">{rows.filter(row => row.done).length} of {clauses.length} reviewed</h2>
        <p>Pick the closest wording. Matching labels can hide different amounts or conditions. Compare the originals privately.</p>
        {clauses.map(([name, prompt], i) => <fieldset key={name}>
          <legend>{i + 1}. {name}</legend>
          <p>{prompt}</p>
          <div className="cc3922-pair">
            {sides.map(side => <div key={side}>
              <label>Offer {side.toUpperCase()}
                <select aria-label={name + ' offer ' + side.toUpperCase()} value={rows[i][side]}
                  onChange={e => update(i, side, e.target.value)}>
                  {Object.entries(choices(i)).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
                </select>
                <span className="cc3922-print">{choices(i)[rows[i][side]]}</span>
              </label>
              <strong role="status">{risk(rows[i][side], i)}</strong>
            </div>)}
          </div>
          {rows[i].a && rows[i].b && rows[i].a !== rows[i].b && <p>Different terms · Ask each employer to confirm in writing.</p>}
          <label><input type="checkbox" checked={rows[i].done} onChange={e => update(i, 'done', e.target.checked)} /> Reviewed {name.toLowerCase()}</label>
          <label>Review date (optional)
            <input type="date" aria-label={name + ' review date'} value={rows[i].date} onChange={e => {
              if (!validDate(e.target.value)) return setMessage('Enter a valid calendar date.')
              update(i, 'date', e.target.value)
            }} />
          </label>
        </fieldset>)}
      </>}
      <p><strong>Glossary · v{version}</strong> Basic pay excludes extras. Deductions reduce take-home pay. Notice is advance warning before employment ends. Repatriation means returning home.</p>
      <div className="cc3922-actions">
        <p>Clear also deletes the saved copy. Record dates are for your private timeline. Save keeps this tab’s choices, ticks and dates for up to 24 hours. Expired copies are cleared on return or focus. Avoid shared devices. Printouts and downloads reveal the situation. Clearing cannot remove downloads, prints or browsing history. No notifications are sent.</p>
        {['Save', 'Resume', 'Clear choices and saved copy'].map(action =>
          <button type="button" key={action} disabled={!result && action === 'Save'} onClick={() => handleStorage(action, Date.now())}>{action}</button>)}
        {result && <>
          <label className="cc3922-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> I have permission to make a private copy. I will share it only with authorised people.</label>
          <button type="button" disabled={!consent} onClick={event => {
            const panel = event.currentTarget.closest('details')
            panel.dataset.print = 'true'
            window.addEventListener('afterprint', () => { delete panel.dataset.print }, { once: true })
            window.print()
          }}>Print checklist</button>
          <button type="button" disabled={!consent} onClick={() => download()}>Download timeline</button>
        </>}
        <p role="status">{message}</p>
      </div>
    </details>
  )
}
