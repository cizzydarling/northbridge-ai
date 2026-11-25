export const preparationSections = [['overview', '/self/application'], ['household', '/household'], ['forms', '/forms'], ['documents', '/documents'], ['drafts', '/documents/generator'], ['review', '/documents/review'], ['roadmap', '/self/application?preparation=roadmap']];
export function preparationDestination(location, target, caseId) {
  const next = new URL(target, 'https://local.invalid');
  const params = new URLSearchParams(location.search);
  for (const key of ['content', 'context', 'additional_instructions', 'preparation']) params.delete(key);
  if (caseId != null) params.set('case_id', String(caseId));
  for (const [key, value] of next.searchParams) params.set(key, value);
  return next.pathname + (params.size ? '?' + params : '') + next.hash;
}
export function documentRecordKind(record) {
  return record.file_name ? 'file' : 'checklist';
}
export function filterDocumentRecords(records, {
  query = '',
  status = '',
  category = '',
  participant = ''
} = {}) {
  const search = query.trim().toLocaleLowerCase();
  return records.filter(r => (!search || [r.document_name, r.file_name, r.document_key, r.notes].filter(Boolean).join(' ').toLocaleLowerCase().includes(search)) && (!status || (status === 'file' ? !!r.file_name : status === 'checklist' ? !r.file_name : status === 'marked' ? r.completed : !r.completed)) && (!category || r.category === category) && (!participant || r.member_id === Number(participant)));
}
export function participantCounts(context) {
  if (!Array.isArray(context?.members)) return null;
  return {
    selected: context.members.length,
    accompanying: context.members.filter(m => m.participation === 'accompanying').length,
    nonAccompanying: context.members.filter(m => m.participation === 'non_accompanying').length,
    unknown: context.members.filter(m => m.participation === 'unknown').length
  };
}
