# Implemented Sprint 1 navigation

All 39 App.jsx route declarations are unchanged. All 23 historical navigation URL targets remain; only presentation/grouping changed. There is one additional unique URL destination, `/billing`, and a Help & Feedback action that opens the existing guide. No new route exists. Settings reuses Profile; Roadmap remains recorded work in Overview rather than an unsupported new page. Explore Canada and Strategy share one label and existing destination instead of creating duplicate top-level pages.

Desktop and mobile render the same registry with native accessible details/summary groups and semantic React Router links. Active matching prioritizes hash/query specificity, then longest nested path. `/pricing` highlights Plan & Billing without rewriting the URL. Bare `/official-finders` highlights its actual default tests tab. Extra query parameters such as case_id remain intact.

Admin promo destination remains admin-only; rules-review keeps its existing route and dedicated header title. Agent/client routes, guards and data are unchanged, and no client workspace is introduced. The prior shell already shared the individual destination list across roles with conditional admin promo; those target/role semantics are preserved.

| Group | English | French | Existing URL / action |
| --- | --- | --- | --- |
| Overview | Overview | Vue d’ensemble | /dashboard |
| Discover & Assess | Explore Canada & Strategy | Explorer le Canada et stratégie | /strategy |
| Discover & Assess | Assess My Options / CRS | Évaluer mes options / SCG | /strategy#assess-my-options |
| Discover & Assess | Language evidence & education | Preuves linguistiques et études | /profile?section=language#language-evidence |
| Discover & Assess | Test centres | Centres de tests | /official-finders?tab=tests |
| Discover & Assess | Schools & DLI | Établissements et EED | /official-finders?tab=schools |
| Discover & Assess | Language practice | Pratique linguistique | /language-practice |
| Discover & Assess | Citizenship | Citoyenneté | /citizenship |
| My Workspace | Profile & settings | Profil et paramètres | /profile |
| My Workspace | Household | Ménage | /household |
| My Workspace | Application cases | Demandes | /applications |
| My Workspace | My Preparation | Ma préparation | /self/application |
| My Workspace | Documents | Documents | /documents |
| My Workspace | Forms Studio | Studio formulaires | /forms |
| My Workspace | Saved preparation | Préparation enregistrée | /strategy#saved-preparation |
| My Workspace | Document Generator | Générateur de documents | /documents/generator |
| My Workspace | Document Review | Révision documentaire | /documents/review |
| My Workspace | Career Opportunities | Possibilités de carrière | /career-match |
| Intelligence & Resources | AI Assistant | Assistant IA | /chat |
| Intelligence & Resources | Immigration Updates | Actualités d’immigration | /strategy#immigration-updates |
| Intelligence & Resources | Processing times | Délais de traitement | /strategy#processing-times |
| Intelligence & Resources | Official resources | Ressources officielles | /strategy#official-resources |
| Account | Plan & Billing | Forfait et facturation | /billing |
| Account | Help & Feedback | Aide et commentaires | Existing guide action |
| Administration | Promo Codes | Codes promo | /admin/promo-codes |
