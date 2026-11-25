const paths={
  overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  explore:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M16 8l-2 6-6 2 2-6z',
  assess:'M5 20V10 M12 20V4 M19 20v-7 M3 20h19',
  education:'M2 8l10-5 10 5-10 5z M6 10v7c4 3 8 3 12 0v-7 M22 8v9',
  preparation:'M5 4h14v17H5z M9 2h6v4H9z M8 11l2 2 5-5 M8 17h8',
  updates:'M5 3h14v18H5z M8 7h8 M8 11h8 M8 15h4 M8 18h8',
  assistant:'M4 4h16v12H9l-5 5z M8 8h8 M8 12h5',
  profile:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21c0-8 16-8 16 0',
  household:'M3 11l9-8 9 8 M6 9v12h12V9 M10 21v-7h4v7',
  documents:'M5 3h9l5 5v13H5z M14 3v6h5 M8 13h8 M8 17h8',
  career:'M3 7h18v14H3z M8 7V3h8v4 M3 13h18 M10 13v3h4v-3',
  account:'M3 5h18v14H3z M3 9h18 M7 15h4'
};
export default function WorkspaceGlyph({name='overview',className=''}) {
  return <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]||paths.documents}/></svg>;
}
