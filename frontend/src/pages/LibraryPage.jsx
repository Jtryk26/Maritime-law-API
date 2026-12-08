import { useEffect, useState } from 'react'
import { api } from '../lib/api.js'
import { ErrorBox, Loading } from '../components/Common.jsx'
import './LibraryPage.css'

const searchHref = (params) => '#/?' + new URLSearchParams(params).toString()
const sources = [
  ['Retsinformation', 'Dansk lovgivning og officielle kundgørelser', 'https://www.retsinformation.dk/'],
  ['EUR-Lex', 'EU-retsakter og deres dokumentrelationer', 'https://eur-lex.europa.eu/'],
  ['IMO', 'Internationale maritime konventioner og instrumenter', 'https://www.imo.org/'],
  ['Søfartsstyrelsen', 'Danske maritime regler og myndighedsvejledning', 'https://www.soefartsstyrelsen.dk/'],
  ['Paris MoU', 'Port State Control og samarbejdets dokumenter', 'https://parismou.org/'],
]

export default function LibraryPage() {
  const [facets, setFacets] = useState(null)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let cancelled = false
    setError(null)
    api.facets().then((data) => { if (!cancelled) setFacets(data) })
      .catch((err) => { if (!cancelled) setError(err) })
    return () => { cancelled = true }
  }, [attempt])
  const categories = (facets?.categories || []).filter(c => c.document_count > 0)
    .filter(c => c.name.toLocaleLowerCase('da').includes(filter.trim().toLocaleLowerCase('da')))
    .sort((a,b) => a.name.localeCompare(b.name, 'da'))
  return (
    <div className="research-library">
      <header className="search-hero">
        <p className="eyebrow">Maritimt opslagsværk</p>
        <h1>Lovbibliotek</h1>
        <p>Find regler efter emne, dokumenttype eller retskilde. Følg hjemmel, tilknyttede forskrifter og historik inde i dokumenterne.</p>
      </header>
      <section aria-labelledby="library-paths">
        <h2 id="library-paths">Start din undersøgelse</h2>
        <div className="research-grid">
          <a className="research-tile" href="#/"><strong>Søg i lovgivning</strong><span>Find en paragraf, et dokumentnummer eller et maritimt begreb.</span></a>
          <a className="research-tile" href={searchHref({law_class:'kernelaw'})}><strong>Centrale regelsæt</strong><span>Find de brede regler, der danner grundlag for skibsfarten.</span></a>
          <a className="research-tile" href={searchHref({sort:'date_desc'})}><strong>Nyeste udstedelser</strong><span>Sorteret efter udstedelsesdato, ikke efter ikrafttrædelse eller seneste import.</span></a>
          <a className="research-tile" href="#/anvendelighed"><strong>Regler for et skib</strong><span>Undersøg anvendelighed ud fra skibets oplysninger.</span></a>
        </div>
      </section>
      <section aria-labelledby="library-topics">
        <h2 id="library-topics">Emner i databasen</h2>
        <label className="research-filter">Filtrér emner<input type="search" value={filter} onChange={e => setFilter(e.target.value)} placeholder="Fx brandsikkerhed" /></label>
        {error ? <ErrorBox error={error} onRetry={() => setAttempt(n => n+1)} /> : !facets ? <Loading label="Henter emner…" /> : (
          categories.length ? <div className="research-grid">{categories.map(c =>
            <a key={c.slug} className="research-tile" href={searchHref({category:c.slug})}><strong>{c.name}</strong><span>{c.document_count} dokumenter</span></a>
          )}</div> : <p>Ingen emner matcher.</p>
        )}
      </section>
      <section aria-labelledby="library-sources">
        <h2 id="library-sources">Officielle eksterne kilder</h2>
        <p>Disse links åbner kildernes egne hjemmesider. De er ikke en påstand om, at alle deres dokumenter er importeret i databasen. Vejledning og samarbejdsaftaler er ikke nødvendigvis bindende lovgivning.</p>
        <div className="research-grid">{sources.map(([name,description,url]) =>
          <a className="research-tile" key={name} href={url} target="_blank" rel="noreferrer"><strong>{name} ↗</strong><span>{description}</span></a>
        )}</div>
      </section>
    </div>
  )
}
