import { release } from './publication'
import { rules, cases } from './catalog'
import { reviews } from './reviews'
import approved from './approved.json'
import { safeHttpUrl } from '../../utils/safeContent'

export default function ApprovedExplanations() {
  if (!approved.length) return null
  const checked = release(rules, cases, reviews, new Date().toISOString().slice(0, 10))
  if (JSON.stringify(checked) !== JSON.stringify(approved)) return null
  return <section className="card" aria-label="Reviewed programme explanations">
    <h2>Reviewed programme explanations</h2>
    {checked.map(item => <article key={item.id + item.version}>
      <h3>{item.title}</h3>
      <p>Notice window {item.from} – {item.through} · Reviewed {item.reviewed}</p>
      <p>{item.explanation}</p>
      <a href={safeHttpUrl(item.source)} target="_blank" rel="noopener noreferrer">Check original notice</a>
    </article>)}
  </section>
}
