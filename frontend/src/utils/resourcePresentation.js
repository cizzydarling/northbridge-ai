export function resourceDate(value,language='en') {
  if(typeof value!=='string' || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value))return null;
  if(value.length>10 && !/(?:Z|[+-]\d{2}:\d{2})$/.test(value))return null;
  const parsed=new Date(value.length===10?value+'T12:00:00Z':value);
  if(!Number.isFinite(parsed.getTime()))return null;
  if(value.length===10 && parsed.toISOString().slice(0,10)!==value)return null;
  return new Intl.DateTimeFormat(language.startsWith('fr')?'fr-CA':'en-CA',{dateStyle:'medium',...(value.length>10?{timeStyle:'short',timeZone:'UTC'}:{timeZone:'UTC'})}).format(parsed)+(value.length>10?' UTC':'');
}
