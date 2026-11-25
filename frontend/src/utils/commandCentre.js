// Presentation metadata, not an assessment engine. These are existing case types.
const objectives={
  permanent_residence:{key:'residence',icon:'assess',resource:'/strategy#program-references',assessment:'/strategy#assess-my-options'},
  study_permit:{key:'study',icon:'education',resource:'/official-finders?tab=schools',assessment:'/strategy#study-preparation'},
  work_permit:{key:'work',icon:'career',resource:'/career-match',assessment:'/strategy#program-references'},
  visitor_visa:{key:'visit',icon:'explore',resource:'/strategy#official-resources',assessment:'/self/application'},
  spousal_sponsorship:{key:'family',icon:'household',resource:'/strategy#program-references',assessment:'/household'}
};
export function commandObjective(caseType) {
  return objectives[caseType] || {key:'explore',icon:'explore',resource:'/strategy',assessment:'/strategy#official-resources'};
}
export const profileFields=['first_name','last_name','nationality','current_country','current_city','marital_status','preferred_language','age','education','experience_years','occupation','noc_code','preferred_province'];
export function profileState(profile) {
  if(!profile || typeof profile!=='object' || Array.isArray(profile))return 'unavailable';
  return profileFields.some(k=>profile[k]==null || profile[k]==='')?'incomplete':'added';
}
export function preparationState(facts) {
  if(facts.saved || facts.drafts?.length)return 'saved';
  return facts.savedState==='absent' && facts.drafts!==null?'empty':'unavailable';
}
export function commandRoadmap(facts) {
  const state=profileState(facts.profile);
  return [
    {id:'profile',path:'/profile',state:state==='added'?'added':state==='incomplete'?'review':'unavailable'},
    {id:'explore',path:commandObjective(facts.caseType).resource,state:'available'},
    {id:'preparation',path:'/forms?case_id='+facts.caseId,state:preparationState(facts)==='saved'?'saved':preparationState(facts)==='empty'?'notStarted':'unavailable'},
    {id:'documents',path:'/documents',state:facts.documents===null?'unavailable':facts.documents.length?'added':'notStarted'}
  ];
}
