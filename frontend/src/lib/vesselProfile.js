// UI classification aids, not statutory definitions. Each reviewed rule owns
// its exact legal definition and threshold. No commercial vessel data.
export const vesselTypes = [
  ['passenger','Passagerskib'],['cargo','Lastskib'],['tanker','Tankskib'],
  ['fishing','Fiskeskib'],['warship','Orlogsskib'],['pleasure_yacht','Fritidsfartøj'],
  ['special_purpose','Specialfartøj'],['offshore_support','Offshorefartøj'],['tug_workboat','Slæbe-/arbejdsbåd'],
]
export const vesselSubtypes = {
  passenger: [['ro-ro','Ro-ro-passagerskib / RoPax'],['cruise','Krydstogtskib'],['high-speed','Hurtiggående passagerfartøj']],
  cargo: [['bulk carrier','Bulkskib'],['container ship','Containerskib'],['general cargo','Stykgodsskib'],['ro-ro','Ro-ro-lastskib']],
  tanker: [['oil tanker','Olietanker'],['chemical tanker','Kemikalietanker'],['gas carrier','Gastanker'],['lng','LNG-tanker'],['lpg','LPG-tanker']],
  special_purpose: [['training','Skoleskib'],['research','Forskningsskib'],['diving','Dykkerstøtteskib'],['cable layer','Kabelskib']],
  offshore_support: [['ctv','CTV'],['sov','SOV'],['psv','PSV'],['ahts','AHTS']],
  tug_workboat: [['tug','Slæbebåd'],['dredger','Uddybningsfartøj'],['workboat','Arbejdsbåd']],
  pleasure_yacht: [['sailing yacht','Sejlyacht'],['motor yacht','Motoryacht']],
  fishing: [], warship: [],
}
export const numericFields = ['gross_tonnage','length_overall_m','length_rule_m','deadweight_tonnage','max_passengers','crew_capacity','actual_crew_count','prescribed_crew_count']
export function buildVesselProfile(values) {
  const payload = {}
  for (const [key,value] of Object.entries(values)) {
    if (value === '' || value == null) continue
    if (numericFields.includes(key)) payload[key] = Number(value)
    else if (['carries_dangerous_goods','is_primitive_wooden_build'].includes(key)) payload[key] = value === 'true'
    else if (key === 'special_operations') payload[key] = value.split(',').map(s=>s.trim()).filter(Boolean)
    else if (key === 'sub_types') {
      if (value.length) payload[key] = [...new Set(value)]
    } else payload[key] = typeof value === 'string' ? value.trim() : value
  }
  // Existing API requires a label, not a real ship identity.
  if (!payload.vessel_name) payload.vessel_name = vesselTypes.find(([key])=>key===payload.primary_type)?.[1] || 'Fartøjsprofil'
  return payload
}
export function changeVesselField(values,key,value) {
  const next = {...values,[key]:value}
  if (key === 'primary_type' && value !== values.primary_type) delete next.sub_types
  return next
}
