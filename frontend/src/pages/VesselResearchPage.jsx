import { useState } from 'react'
import { api } from '../lib/api.js'
import { ErrorBox, Loading } from '../components/Common.jsx'

const types=[['passenger','Passagerskib'],['cargo','Lastskib'],['tanker','Tankskib'],['fishing','Fiskeskib'],['warship','Orlogsskib'],['pleasure_yacht','Fritidsfartøj'],['special_purpose','Specialfartøj'],['offshore_support','Offshore support'],['tug_workboat','Slæbe-/arbejdsbåd']]
const areas=[['domestic','Indenrigsfart'],['international','International fart'],['port_internal','Havneområde'],['restricted','Begrænset fart']]
const verdicts={APPLIES:'Gælder efter vurderingen',POSSIBLY_APPLIES:'Muligvis relevant',NEEDS_MANUAL_REVIEW:'Kræver gennemgang',DOES_NOT_APPLY:'Gælder ikke efter vurderingen'}
const numeric=[['gross_tonnage','Bruttotonnage (BT)'],['length_overall_m','Længde overalt (m)'],['length_rule_m','Regellængde (m)'],['deadweight_tonnage','Dødvægt (t)'],['max_passengers','Maks. passagerer'],['crew_capacity','Køjekapacitet'],['actual_crew_count','Faktisk ansatte om bord'],['prescribed_crew_count','Fastsat besætning']]
const dates=[['keel_laid_date','Kølstrækningsdato'],['delivery_date','Leveringsdato'],['major_conversion_date','Større ombygning'],['assessment_date','Vurderingsdato']]
const textFields=[['vessel_name','Skibsnavn (eller profilnavn)'],['flag_state','Flagstat (ISO-kode, fx DK)'],['imo_number','IMO-nummer'],['ship_register','Skibsregister']]
const required=new Set(['vessel_name','flag_state','gross_tonnage','keel_laid_date','primary_type','operating_area'])
function safeUrl(value){try{const url=new URL(value);return url.protocol==='https:'||url.protocol==='http:'?url.href:null}catch{return null}}
export default function VesselResearchPage(){
  const [values,setValues]=useState({})
  const [report,setReport]=useState(null)
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState(null)
  const [verdict,setVerdict]=useState('')
  const change=(key,value)=>{setValues(v=>({...v,[key]:value}));setReport(null);setError(null)}
  const input=(key,label,type='text')=><label key={key}>{label}{required.has(key)?' *':''}<input required={required.has(key)} disabled={loading} type={type} min={type==='number'?0:undefined} step={type==='number'?(key.includes('crew')||key==='max_passengers'?1:'any'):undefined} value={values[key]??''} onChange={e=>change(key,e.target.value)}/></label>
  const select=(key,label,options)=><label key={key}>{label}{required.has(key)?' *':''}<select required={required.has(key)} disabled={loading} value={values[key]??''} onChange={e=>change(key,e.target.value)}><option value="">Ikke oplyst</option>{options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
  async function submit(e){
    e.preventDefault();setLoading(true);setError(null);setReport(null)
    const payload={}
    for(const [key,value] of Object.entries(values)){
      if(value==='')continue
      payload[key]=numeric.some(([k])=>k===key)?Number(value):['carries_dangerous_goods','is_primitive_wooden_build'].includes(key)?value==='true':['sub_types','special_operations'].includes(key)?value.split(',').map(s=>s.trim()).filter(Boolean):value
    }
    try{setReport(await api.evaluateVesselV2(payload))}catch(e){setError(e)}finally{setLoading(false)}
  }
  return <div><header className="search-hero"><h1>Skibsvurdering – gennemgåede regler</h1><p>Deterministisk vurdering af godkendte regler. Udfyld kun oplysninger, du kender; manglende data kan kræve manuel gennemgang. Vurderingen er ikke en komplet liste over lovkrav eller certifikater.</p><a href="#/anvendelighed">Åbn den oprindelige skibsvurdering</a></header>
  <form onSubmit={submit}><div className="comparison-grid">{textFields.map(([k,l])=>input(k,l))}{select('primary_type','Skibstype',types)}{select('operating_area','Fartområde',areas)}{numeric.map(([k,l])=>input(k,l,'number'))}{dates.map(([k,l])=>input(k,l,'date'))}{select('propulsion_type','Fremdrift',[['mechanical','Maskindrevet'],['non_mechanical','Ikke maskindrevet'],['sail_auxiliary','Sejl med hjælpemotor']])}{select('is_primitive_wooden_build','Primitivt træskib',[['true','Ja'],['false','Nej']])}{select('carries_dangerous_goods','Transporterer farligt gods',[['true','Ja'],['false','Nej']])}{input('voyage_type','Farttype')}{input('sub_types','Undertyper (kommaadskilt)')}{input('special_operations','Særlige operationer (kommaadskilt)')}</div><p>* Påkrævet. Motoren kan antage standardværdier for fremdrift og træbygning; disse fremgår af resultatet.</p><button className="primary" disabled={loading}>Vurder skib</button></form>
  {loading&&<Loading label="Vurderer regler…"/>}{error&&<ErrorBox error={error}/>}
  {report&&<section aria-live="polite"><h2>Vurdering pr. {report.assessment_date}</h2><p>{report.coverage_notice}</p><p>{report.rules_evaluated} godkendte regler evalueret. Antagelser: {report.assumed_defaults.join(', ')||'Ingen'}.</p><label>Vis resultat<select value={verdict} onChange={e=>setVerdict(e.target.value)}><option value="">Alle</option>{Object.entries(verdicts).map(([v,l])=><option key={v} value={v}>{l} ({report.counts[v]||0})</option>)}</select></label>
  {report.topics.map(topic=>{const results=topic.results.filter(r=>!verdict||r.verdict===verdict);return results.length>0&&<section key={topic.topic_category}><h3>{topic.topic_category.replaceAll('_',' ')}</h3>{results.map(r=><article className="result" key={r.rule_id}><strong>{verdicts[r.verdict]||r.verdict}</strong><h4>{r.citation}</h4>{safeUrl(r.source_url)&&<a href={safeUrl(r.source_url)} target="_blank" rel="noreferrer">Officiel retskilde ↗</a>}<ul>{r.reasons.map((reason,i)=><li key={i}>{reason}</li>)}</ul>{r.missing_fields.length>0&&<p>Manglende oplysninger: {r.missing_fields.join(', ')}</p>}<details><summary>Vis beslutningsspor</summary>{r.conditions.map((c,i)=><p key={i}>{c.field} · {c.outcome} · {c.detail}{c.assumed_default?' (antaget værdi)':''}</p>)}</details></article>)}</section>})}</section>}
  </div>
}
