# Implemented Sprint 2 navigation

All 39 App.jsx route declarations remain unchanged. All 23 historical URL targets remain. The 25 unique URL destinations now include Sprint 1's Plan & Billing and Sprint 2's dashboard Roadmap anchor; there is also the existing guide action. No route/page is duplicated. Desktop and mobile use the same registry and icons.

Seven always-visible primary links expose Overview and the six core capabilities. Expandable groups contain only secondary tools. Strategy remains in Explore Canada with an explicit hint. Roadmap links to `/dashboard#workspace-roadmap`, preserves focus/history and makes no additional read on a hash-only change. Existing path/query/hash matching and nested route titles remain.

| Placement | EN label | FR label | URL / action |
| --- | --- | --- | --- |
| Primary | Overview | Vue d’ensemble | /dashboard |
| Primary | Explore Canada | Explorer le Canada | /strategy |
| Primary | Assess My Options / CRS | Évaluer mes options / SCG | /strategy#assess-my-options |
| Primary | Language & Education | Langues et études | /profile?section=language#language-evidence |
| Discover & Assess | Test centres | Centres de tests | /official-finders?tab=tests |
| Discover & Assess | Schools & DLI | Établissements et EED | /official-finders?tab=schools |
| Discover & Assess | Language practice | Pratique linguistique | /language-practice |
| Discover & Assess | Citizenship | Citoyenneté | /citizenship |
| My Workspace | My Roadmap | Mon parcours | /dashboard#workspace-roadmap |
| My Workspace | Profile & settings | Profil et paramètres | /profile |
| My Workspace | Household | Ménage | /household |
| My Workspace | Application cases | Demandes | /applications |
| Primary | My Preparation | Ma préparation | /self/application |
| My Workspace | Documents | Documents | /documents |
| My Workspace | Forms Studio | Studio formulaires | /forms |
| My Workspace | Saved preparation | Préparation enregistrée | /strategy#saved-preparation |
| My Workspace | Document Generator | Générateur de documents | /documents/generator |
| My Workspace | Document Review | Révision documentaire | /documents/review |
| My Workspace | Career Opportunities | Possibilités de carrière | /career-match |
| Primary | AI Assistant | Assistant IA | /chat |
| Primary | Immigration Updates | Actualités d’immigration | /strategy#immigration-updates |
| Intelligence & Resources | Processing times | Délais de traitement | /strategy#processing-times |
| Intelligence & Resources | Official resources | Ressources officielles | /strategy#official-resources |
| Account | Plan & Billing | Forfait et facturation | /billing |
| Account | Help & Feedback | Aide et commentaires | Existing guide action |
| Administration | Promo Codes | Codes promo | /admin/promo-codes |
