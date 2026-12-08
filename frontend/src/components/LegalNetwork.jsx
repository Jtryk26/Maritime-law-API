import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { documentHref, displayTitle, formatDate } from '../lib/format.js'
import { ErrorBox, Loading } from './Common.jsx'

function Relations({ title, items, describe }) {
  if (!items?.length) return null
  return <details open><summary>{title} ({items.length})</summary><ul>{items.map((item,i) => <li key={i}>
    {item.id ? <a href={documentHref(item.id)}>{displayTitle(item) || item.label || 'Dokument ' + item.id}</a> : <span>{displayTitle(item) || item.label || 'Dokument uden lokalt link'}</span>}
    {describe(item) && <small>{describe(item)}</small>}
  </li>)}</ul></details>
}

export function LegalNetwork({ document }) {
  return <aside className="legal-network" aria-label="Lovnetværk">
    <h2>Lovnetværk</h2>
    <p>Registrerede relationer i databasen. Listen er ikke nødvendigvis udtømmende.</p>
    <Relations title="Hjemmel" items={document.legal_basis} describe={item => item.sections?.join(', ')} />
    <Relations title="Udstedte forskrifter" items={document.delegated_regulations} describe={item => item.section} />
    <Relations title="Forgængere" items={document.history?.predecessors} describe={item => item.status} />
    <Relations title="Efterfølgere" items={document.history?.successors} describe={item => item.status} />
    <Relations title="Oversættelser" items={document.translations} describe={item => item.language} />
    {![document.legal_basis,document.delegated_regulations,document.history?.predecessors,document.history?.successors,document.translations].some(x => x?.length) && <p>Ingen relationer registreret.</p>}
    <p>Emnemæssigt lignende dokumenter vises separat. Lighed er ikke en juridisk relation.</p>
  </aside>
}

export function VersionComparison({ document }) {
  const versions = document.versions || []
  const [left,setLeft] = useState('')
  const [right,setRight] = useState('')
  const [result,setResult] = useState(null)
  const [error,setError] = useState(null)
  useEffect(() => {
    let cancelled = false
    setResult(null); setError(null)
    if (!left || !right || left === right) return
    Promise.all([api.documentVersion(document.id,left),api.documentVersion(document.id,right)])
      .then(([a,b]) => { if (!cancelled) setResult({a,b,left,right}) })
      .catch(e => { if (!cancelled) setError(e) })
    return () => { cancelled = true }
  },[document.id,left,right])
  if (versions.length < 2) return null
  const lines = text => (text || '').split(/\r?\n/)
  const ready = result?.left === left && result?.right === right
  return <details className="version-comparison"><summary>Sammenlign hentede versioner</summary>
    <p>Dette er lokale tekstversioner, ikke nødvendigvis forskellige juridiske ikrafttrædelsesperioder. Markeringerne viser linjer uden et identisk match i den anden tekst, ikke en juridisk ændringsanalyse.</p>
    <div className="comparison-grid">{[[left,setLeft,'Version A'],[right,setRight,'Version B']].map(([value,setValue,label]) =>
      <label key={label}>{label}<select value={value} onChange={e => setValue(e.target.value)}><option value="">Vælg version</option>{versions.map(v => <option key={v.version_number} value={v.version_number}>v{v.version_number} · {formatDate(v.created_at)}</option>)}</select></label>)}</div>
    {error && <ErrorBox error={error}/>}
    {left && right && left !== right && !ready && !error && <Loading label="Henter versioner…"/>}
    {ready && <div className="comparison-grid">{[[result.a,result.b,left],[result.b,result.a,right]].map(([a,b,n]) => {
      const other = new Set(lines(b.content))
      return <section key={n}><h3>Version {n}</h3><div className="comparison-text">{lines(a.content).map((line,i) => <div key={i} className={line.trim() && !other.has(line) ? 'comparison-different' : undefined}>{line || ' '}</div>)}</div></section>
    })}</div>}
  </details>
}
