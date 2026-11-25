export const onboardingObjectives=[
 {id:'explore',en:'Explore Canada',fr:'Explorer le Canada',path:'/strategy'},
 {id:'permanent_residence',en:'Permanent residence',fr:'Résidence permanente',path:'/dashboard',caseType:'permanent_residence'},
 {id:'study_permit',en:'Study in Canada',fr:'Étudier au Canada',path:'/official-finders?tab=schools',caseType:'study_permit'},
 {id:'work_permit',en:'Work in Canada',fr:'Travailler au Canada',path:'/career-match',caseType:'work_permit'},
 {id:'spousal_sponsorship',en:'Family sponsorship',fr:'Parrainage familial',path:'/household',caseType:'spousal_sponsorship'},
 {id:'citizenship',en:'Citizenship preparation',fr:'Préparation à la citoyenneté',path:'/citizenship'},
 {id:'visitor_visa',en:'Visit Canada',fr:'Visiter le Canada',path:'/dashboard',caseType:'visitor_visa'},
];
export function essentialProfile(values){
 return Object.fromEntries(['first_name','last_name','current_country','preferred_language'].map(key=>[key,String(values[key]||'').trim()]));
}
export function canEnterWorkspace(values){const p=essentialProfile(values);return Boolean(p.first_name&&p.last_name&&p.current_country&&['en','fr'].includes(p.preferred_language));}
