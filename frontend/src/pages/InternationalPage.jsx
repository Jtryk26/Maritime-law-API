import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { formatDate } from '../lib/format.js'
import { Loading, ErrorBox } from '../components/Common.jsx'

function officialUrl(value) {
  try { const u = new URL(value); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null } catch { return null }
}
function Instrument({ item }) {
  const [open,setOpen] = useState(false)
  const [text,setText] = useState(null)
  const [error,setError] = useState(null)
  useEffect(() => {
    let cancelled = false
    setText(null); setError(null)
    if (open && item.has_full_text) api.instrumentText(item.id).then(x => { if (!cancelled) setText(x) }).catch(e => { if (!cancelled) setError(e) })
    return () => { cancelled = true }
  },[open,item.id,item.has_full_text])
  const url = officialUrl(item.official_source_url)
  return <article className="result">
    <div className="result-ref">{item.provider_key} · {item.instrument_type || 'Instrument'} · {item.jurisdiction || 'Ukendt jurisdiktion'}</div>
    <h2 className="result-title">{item.title}</h2>
    <p>{item.metadata_review_state === 'verified' ? 'Metadata gennemgået' : 'Ikke-verificeret kandidat'} · {item.has_full_text ? 'Tekst tilgængelig efter rettighedskontrol' : 'Kun metadata og kildelink'}</p>
    <p>Udstedt: {formatDate(item.published_date)} · Ikrafttrædelse: {formatDate(item.effective_date)} · Status: {item.legal_status || 'Ukendt'}</p>
    <p>{item.review_note}</p>
    {url && <a href={url} target="_blank" rel="noreferrer">Åbn officiel kilde ↗</a>}
    {item.has_full_text && <div><button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? 'Luk tekst' : 'Læs instrument'}</button></div>}
    {open && error && <ErrorBox error={error}/>}
    {open && !text && !error && <Loading label="Kontrollerer adgang og henter tekst…"/>}
    {open && text && <section><p>{text.attribution}</p><p>{text.authenticity_disclaimer || 'Kontrollér den officielle tekst.'}</p><div className="legal-text" style={{whiteSpace:'pre-wrap'}}>{text.content}</div></section>}
  </article>
}
export default function InternationalPage() {
  const [input,setInput] = useState('')
  const [query,setQuery] = useState('')
  const [page,setPage] = useState(1)
  const [result,setResult] = useState(null)
  const [error,setError] = useState(null)
  const [loading,setLoading] = useState(true)
  useEffect(() => {
    let cancelled = false
    setLoading(true); setError(null); setResult(null)
    api.instruments({q:query,page,page_size:10}).then(x => { if (!cancelled) setResult(x) })
      .catch(e => { if (!cancelled) setError(e) }).finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  },[query,page])
  return <div>
    <header className="search-hero"><p className="eyebrow">Internationale retskilder</p><h1>Internationalt katalog</h1><p>Søg i registrerede instrumenter. Fuldtekst vises kun, når serveren har godkendt visningsrettigheder. Kataloget er ikke udtømmende.</p>
    <form className="search-bar" onSubmit={e=>{e.preventDefault();setPage(1);setQuery(input.trim())}}><input aria-label="Søg internationale instrumenter" value={input} onChange={e=>setInput(e.target.value)} maxLength={200} placeholder="Fx SOLAS"/><button className="primary">Søg</button></form></header>
    {loading && <Loading label="Henter katalog…"/>}
    {error && (error.status === 404 ? <p>Kataloget er ikke aktiveret på denne server. Se <a href="#/bibliotek">officielle eksterne kilder</a>.</p> : <ErrorBox error={error}/>)}
    {result && <><p>{result.total} registrerede instrumenter</p>{result.items.map(item=><Instrument key={item.id} item={item}/>)}<div className="research-actions"><button disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Forrige</button><span>Side {page} / {Math.max(1,result.total_pages)}</span><button disabled={page>=result.total_pages} onClick={()=>setPage(p=>p+1)}>Næste</button></div></>}
  </div>
}
