import useConfirmation from '../hooks/useConfirmation';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { filterDocumentRecords } from '../utils/preparationWorkspace';
export default function PreparationDocumentLibrary({
  records,
  participantNames = {},
  caseId,
  language,
  loading,
  error,
  onUpload,
  onDownload,
  onRemove,
  busy
}) {
  const fr = language === 'fr',
    tr = (en, french) => fr ? french : en;
  const {confirm,confirmation}=useConfirmation();
  const memberName=id=>participantNames[id]||tr("Participant name unavailable","Nom du participant indisponible");
  const [filters, setFilters] = useState({
    query: '',
    status: '',
    category: '',
    participant: ''
  });
  const normalized = useMemo(() => records.map(r => {
    const match = /^family:(\d+):(\d+):/.exec(r.document_key || '');
    return {
      ...r,
      member_id: match && Number(match[1]) === caseId ? Number(match[2]) : null,
      category: match ? 'participant' : 'general'
    };
  }), [records, caseId]);
  const members = [...new Set(normalized.map(r => r.member_id).filter(Boolean))];
  const visible = filterDocumentRecords(normalized, filters);
  const change = (key, value) => setFilters(current => ({
    ...current,
    [key]: value
  }));
  const descriptor = r => ({
    id: r.document_key,
    savedRecord: r,
    title: {
      en: r.document_name,
      fr: r.document_name
    },
    description: {
      en: r.notes || '',
      fr: r.notes || ''
    }
  });
  return <section className="document-library" aria-label={tr('Case document library', 'Bibliothèque documentaire du dossier')}><h2>{tr('Your document library', 'Votre bibliothèque documentaire')}</h2><p>{tr('Case', 'Dossier')} #{caseId || '—'} · {tr('Checklist records and uploaded files remain distinct. File metadata is not verification of supporting evidence.', 'Les fiches de suivi et les fichiers téléversés restent distincts. Les métadonnées ne vérifient pas les pièces justificatives.')}</p>
 <div className="document-filters"><label>{tr('Search documents', 'Rechercher des documents')}<input type="search" value={filters.query} onChange={e => change('query', e.target.value)} placeholder={tr('Name, file or note', 'Nom, fichier ou note')} /></label><label>{tr('Record status', 'État de la fiche')}<select value={filters.status} onChange={e => change('status', e.target.value)}>{[['', tr('All statuses', 'Tous les états')], ['file', tr('Uploaded file', 'Fichier téléversé')], ['checklist', tr('Checklist only', 'Fiche seulement')], ['marked', tr('Marked complete in workspace', 'Marquée terminée dans l’espace')], ['unmarked', tr('Not marked complete', 'Non marquée terminée')]].map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></label><label>{tr('Category', 'Catégorie')}<select value={filters.category} onChange={e => change('category', e.target.value)}>{[['', tr('All categories', 'Toutes les catégories')], ['general', tr('Case records', 'Fiches du dossier')], ['participant', tr('Participant records', 'Fiches des participants')]].map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></label><label>{tr('Participant', 'Participant')}<select aria-label={tr("Participant", "Participant")} value={filters.participant} onChange={e => change('participant', e.target.value)}><option value="">{tr('All / unassigned', 'Tous / non attribués')}</option>{members.map(id => <option key={id} value={id}>{memberName(id)}</option>)}</select></label></div>
 {loading ? <p role="status">{tr('Loading document records…', 'Chargement des fiches…')}</p> : error ? <p role="status">{tr('Records are unavailable, not empty. Retry using the error message below.', 'Les fiches sont indisponibles, pas vides. Réessayez avec le message ci-dessous.')}</p> : <><p role="status">{visible.length} {tr('matching records', 'fiches correspondantes')}</p>{!visible.length && <p>{records.length ? tr('No records match these filters.', 'Aucune fiche ne correspond aux filtres.') : tr('No document records for this case yet. Use participant evidence or the optional planning checklist below to add a record.', 'Aucune fiche pour ce dossier. Utilisez les pièces des participants ou la liste de planification facultative ci-dessous pour en ajouter.')}</p>}{visible.map(r => <article className="document-row" key={r.id}><div><h3>{r.document_name}</h3><p>{r.file_name ? tr('Uploaded file', 'Fichier téléversé') + ': ' + r.file_name : tr('Checklist record — no file uploaded', 'Fiche de suivi — aucun fichier téléversé')}</p><p>{r.completed ? tr('Marked complete in workspace; not officially verified', 'Marquée terminée dans l’espace ; aucune vérification officielle') : tr('Not marked complete', 'Non marquée terminée')}{r.member_id ? ' · ' + memberName(r.member_id) : ''}</p></div><div className="document-row-actions"><label className="document-upload">{tr('Upload / replace', 'Téléverser / remplacer')}<input type="file" disabled={busy === r.document_key} onChange={e => {
              onUpload(descriptor(r), e.target.files?.[0]);
              e.target.value = '';
            }} /></label>{r.file_name && <><button disabled={busy === r.document_key} onClick={() => onDownload(descriptor(r))}>{tr('Download', 'Télécharger')}</button><button disabled={busy === r.document_key} onClick={async () => {
              if (await confirm({title:tr("Remove this file?","Retirer ce fichier ?"),body:tr("Only the uploaded file is removed. The checklist record remains.","Seul le fichier téléversé est retiré. La fiche de suivi reste."),cancel:tr("Keep file","Conserver le fichier"),action:tr("Remove file","Retirer le fichier")})) onRemove(descriptor(r));
            }}>{tr('Remove file', 'Retirer le fichier')}</button></>}</div><details><summary>{tr('Record details', 'Détails de la fiche')}</summary><p>{r.notes || tr('No notes recorded.', 'Aucune note enregistrée.')}</p><p>{tr('Record', 'Fiche')} #{r.id}{r.file_size != null ? ' · ' + r.file_size + ' bytes' : ''}{r.file_mime_type ? ' · ' + r.file_mime_type : ''}</p></details></article>)}</>}
 <p className="preparation-caption"><Link to={'/documents/generator?case_id=' + caseId}>{tr('Saved drafts are in Drafts', 'Les brouillons sont dans Brouillons')}</Link> · {tr('No file preview is implied by a checklist entry.', 'Une fiche de suivi ne constitue pas un aperçu de fichier.')}</p>{confirmation}</section>;
}
