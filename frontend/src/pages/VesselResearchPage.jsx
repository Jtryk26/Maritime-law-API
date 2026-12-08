import { useState } from 'react'
import { vesselTypes as types, vesselSubtypes, buildVesselProfile, changeVesselField } from '../lib/vesselProfile.js'
import { api } from '../lib/api.js'
import { ErrorBox, Loading } from '../components/Common.jsx'

const areas=[['domestic','Indenrigsfart'],['international','International fart'],['port_internal','Havneområde'],['restricted','Begrænset fart']]
const verdicts={APPLIES:'Gælder efter vurderingen',POSSIBLY_APPLIES:'Muligvis relevant',NEEDS_MANUAL_REVIEW:'Kræver gennemgang',DOES_NOT_APPLY:'Gælder ikke efter vurderingen'}
const numeric=[['gross_tonnage','Bruttotonnage (BT)'],['length_overall_m','Længde overalt (m)'],['length_rule_m','Regellængde (m)'],['deadweight_tonnage','Dødvægt (t)'],['max_passengers','Maks. passagerer'],['crew_capacity','Køjekapacitet'],['actual_crew_count','Faktisk ansatte om bord'],['prescribed_crew_count','Fastsat besætning']]
const dates=[['keel_laid_date','Kølstrækningsdato'],['delivery_date','Leveringsdato'],['major_conversion_date','Større ombygning'],['assessment_date','Vurderingsdato']]
const textFields=[['vessel_name','Skibsnavn (eller profilnavn)'],['flag_state','Flagstat (ISO-kode, fx DK)'],['imo_number','IMO-nummer'],['ship_register','Skibsregister']]
const required=new Set(['flag_state','gross_tonnage','keel_laid_date','primary_type','operating_area'])
function safeUrl(value){try{const url=new URL(value);return url.protocol==='https:'||url.protocol==='http:'?url.href:null}catch{return null}}
export default function VesselResearchPage(){
  const [values,setValues]=useState({})
  const [report,setReport]=useState(null)
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState(null)
  const [verdict,setVerdict]=useState('')
  const change=(key,value)=>{setValues(v=>changeVesselField(v,key,value));setReport(null);setError(null)}
  const input=(key,label,type='text')=><label key={key}>{label}{required.has(key)?' *':''}<input required={required.has(key)} disabled={loading} type={type} min={type==='number'?0:undefined} step={type==='number'?(key.includes('crew')||key==='max_passengers'?1:'any'):undefined} value={values[key]??''} onChange={e=>change(key,e.target.value)}/></label>
  const select=(key,label,options)=><label key={key}>{label}{required.has(key)?' *':''}<select required={required.has(key)} disabled={loading} value={values[key]??''} onChange={e=>change(key,e.target.value)}><option value="">Ikke oplyst</option>{options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
  async function submit(e){
    e.preventDefault();setLoading(true);setError(null);setReport(null)
    const payload=buildVesselProfile(values)
    try{setReport(await api.evaluateVesselV2(payload))}catch(e){setError(e)}finally{setLoading(false)}
  }
  return <div><header className="search-hero"><h1>Find regler for din skibstype</h1><p>Vælg skibstype og indtast de faktiske mål. Du behøver ikke et skibsnavn, IMO-nummer eller en ekstern skibsdatabase. Hver gennemgået regel vurderes med sine egne lovbestemte grænser og undtagelser. Resultatet er ikke udtømmende.</p><a href="#/anvendelighed">Åbn den oprindelige skibsvurdering</a></header>
  <form onSubmit={submit} className="vessel-questionnaire">
  <fieldset disabled={loading}><legend>1. Skibstype og fart</legend><div className="comparison-grid">{select('primary_type','Skibstype',types)}{select('operating_area','Fartområde',areas)}{input('flag_state','Flagstat (ISO-kode, fx DK)')}</div>
  {vesselSubtypes[values.primary_type]?.length>0&&<div className="vessel-subtypes"><p>Vælg relevante undertyper. Uden valg er undertypen ukendt. Betegnelserne er søgehjælp, ikke fælles juridiske definitioner.</p>{vesselSubtypes[values.primary_type].map(([key,label])=><label key={key}><input type="checkbox" checked={(values.sub_types||[]).includes(key)} onChange={e=>change('sub_types',e.target.checked?[...(values.sub_types||[]),key]:(values.sub_types||[]).filter(v=>v!==key))}/>{label}</label>)}</div>}
  </fieldset><fieldset disabled={loading}><legend>2. Størrelse og byggeår</legend><p>Brug værdierne fra skibets dokumentation. Bruttotonnage, dødvægt, længde overalt og regellængde er forskellige mål.</p><div className="comparison-grid">{numeric.slice(0,4).map(([k,l])=>input(k,l,'number'))}{input('keel_laid_date','Kølstrækningsdato','date')}</div></fieldset>
  <fieldset disabled={loading}><legend>3. Personer og drift</legend><div className="comparison-grid">{values.primary_type==='passenger'&&input('max_passengers','Maks. passagerer','number')}{numeric.slice(5).map(([k,l])=>input(k,l,'number'))}{select('propulsion_type','Fremdrift',[['mechanical','Maskindrevet'],['non_mechanical','Ikke maskindrevet'],['sail_auxiliary','Sejl med hjælpemotor']])}{select('is_primitive_wooden_build','Primitivt træskib',[['true','Ja'],['false','Nej']])}{select('carries_dangerous_goods','Transporterer farligt gods',[['true','Ja'],['false','Nej']])}{input('voyage_type','Farttype')}{input('special_operations','Særlige operationer (kommaadskilt)')}</div></fieldset>
  <details><summary>Flere oplysninger (valgfrit)</summary><div className="comparison-grid">{textFields.filter(([k])=>k!=='flag_state').map(([k,l])=>input(k,l))}{values.primary_type!=='passenger'&&input('max_passengers','Maks. passagerer','number')}{dates.slice(1).map(([k,l])=>input(k,l,'date'))}</div></details><p>* Påkrævet. Motoren kan antage standardværdier for fremdrift og træbygning; disse fremgår af resultatet.</p><button className="primary" disabled={loading}>Find lovgivning</button></form>
  {loading&&<Loading label="Vurderer regler…"/>}{error&&<ErrorBox error={error}/>}
  {report&&<section aria-live="polite"><h2>Dit skibs lovbibliotek</h2><p>{report.vessel_name} · Vurdering pr. {report.assessment_date}</p><p>{report.coverage_notice}</p><div className="research-grid">{Object.entries(verdicts).map(([key,label])=><button type="button" className="research-tile" key={key} onClick={()=>setVerdict(key)} aria-pressed={verdict===key}><strong>{report.counts[key]||0}</strong><span>{label}</span></button>)}</div><p>{report.rules_evaluated} godkendte regler evalueret. Antagelser: {report.assumed_defaults.join(', ')||'Ingen'}.</p><label>Vis resultat<select value={verdict} onChange={e=>setVerdict(e.target.value)}><option value="">Alle</option>{Object.entries(verdicts).map(([v,l])=><option key={v} value={v}>{l} ({report.counts[v]||0})</option>)}</select></label>
  {report.topics.map(topic=>{const results=topic.results.filter(r=>!verdict||r.verdict===verdict);return results.length>0&&<section key={topic.topic_category}><h3>{topic.topic_category.replaceAll('_',' ')}</h3>{results.map(r=><article className="result" key={r.rule_id}><strong>{verdicts[r.verdict]||r.verdict}</strong><h4>{r.citation}</h4>{safeUrl(r.source_url)&&<a href={safeUrl(r.source_url)} target="_blank" rel="noreferrer">Officiel retskilde ↗</a>}<ul>{r.reasons.map((reason,i)=><li key={i}>{reason}</li>)}</ul>{r.missing_fields.length>0&&<p>Manglende oplysninger: {r.missing_fields.join(', ')}</p>}<details><summary>Vis beslutningsspor</summary>{r.conditions.map((c,i)=><p key={i}>{c.field} · {c.outcome} · {c.detail}{c.assumed_default?' (antaget værdi)':''}</p>)}</details></article>)}</section>})}</section>}
  </div>
}
