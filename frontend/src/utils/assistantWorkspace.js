export function assistantWorkspace(location) {
  const {pathname = '', hash = '', search = ''} = location;
  if (pathname === '/chat') return 'general';
  if (pathname.startsWith('/career') || pathname.includes('job-match')) return 'career';
  if (pathname === '/strategy') return /assess-my-options/.test(hash) ? 'assessment' : /immigration-updates|processing-times/.test(hash) ? 'updates' : 'explore';
  if (pathname === '/language-practice') return 'learning';
  if (pathname === '/profile' && new URLSearchParams(search).get('section')) return 'general';
  if (/documents|forms|self\/application|household|applications/.test(pathname)) return 'preparation';
  return 'overview';
}
export function assistantResponse(data) {
  if (!data || typeof data.reply !== 'string' || !data.reply.trim() || !['available','unavailable','not_requested'].includes(data.ai_status)) throw new Error('Invalid assistant response');
  if (!({available:['ai'],unavailable:['fallback'],not_requested:['official_handoff','product_boundary']}[data.ai_status].includes(data.response_mode))) throw new Error('Inconsistent assistant status');
  return {reply:data.reply, status:data.ai_status, mode:data.response_mode,
    insights:[...(data.insights || []), ...(data.limitations || [])].filter(x=>typeof x==='string'),
    actions:(data.suggested_next_actions || []).filter(x=>x && typeof x.label==='string' && typeof x.route==='string')};
}
export function assistantCaseId(raw) {
  if(raw===null || raw==='')return undefined;
  if(!/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(Number(raw)))throw new Error('Invalid case context');
  return Number(raw);
}
