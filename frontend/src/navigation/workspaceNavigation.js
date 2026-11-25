// Presentation only: server authorization and entitlement policies remain authoritative.
export const workspaceNavigation = [
  {
    "id": "overview",
    "labelKey": "shell.groups.overview",
    "items": [
      {
        "id": "overview",
        "labelKey": "shell.items.overview",
        "path": "/dashboard"
      }
    ]
  },
  {
    "id": "discover",
    "labelKey": "shell.groups.discover",
    "items": [
      {
        "id": "explore",
        "labelKey": "shell.items.explore",
        "path": "/strategy"
      },
      {
        "id": "assess",
        "labelKey": "shell.items.assess",
        "path": "/strategy#assess-my-options"
      },
      {
        "id": "language",
        "labelKey": "shell.items.language",
        "path": "/profile?section=language#language-evidence",
        "workspacePath": "/profile?section=learning"
      },
      {
        "id": "tests",
        "labelKey": "shell.items.tests",
        "path": "/official-finders?tab=tests"
      },
      {
        "id": "schools",
        "labelKey": "shell.items.schools",
        "path": "/official-finders?tab=schools"
      },
      {
        "id": "practice",
        "labelKey": "shell.items.practice",
        "path": "/language-practice",
        "noteKey": "shell.premiumUnavailable"
      },
      {
        "id": "citizenship",
        "labelKey": "shell.items.citizenship",
        "path": "/citizenship"
      }
    ]
  },
  {
    "id": "workspace",
    "labelKey": "shell.groups.workspace",
    "items": [
      {"id":"roadmap","labelKey":"command.roadmapNav","path":"/dashboard#workspace-roadmap"},
      {
        "id": "profile",
        "labelKey": "shell.items.profile",
        "path": "/profile"
      },
      {
        "id": "household",
        "labelKey": "shell.items.household",
        "path": "/household"
      },
      {
        "id": "cases",
        "labelKey": "shell.items.cases",
        "path": "/applications"
      },
      {
        "id": "preparation",
        "labelKey": "shell.items.preparation",
        "path": "/self/application"
      },
      {
        "id": "documents",
        "labelKey": "shell.items.documents",
        "path": "/documents"
      },
      {
        "id": "forms",
        "labelKey": "shell.items.forms",
        "path": "/forms"
      },
      {
        "id": "saved",
        "labelKey": "shell.items.saved",
        "path": "/strategy#saved-preparation"
      },
      {
        "id": "generator",
        "labelKey": "shell.items.generator",
        "path": "/documents/generator"
      },
      {
        "id": "review",
        "labelKey": "shell.items.review",
        "path": "/documents/review"
      },
      {
        "id": "career",
        "labelKey": "shell.items.career",
        "path": "/career-match"
      }
    ]
  },
  {
    "id": "intelligence",
    "labelKey": "shell.groups.intelligence",
    "items": [
      {
        "id": "assistant",
        "labelKey": "shell.items.assistant",
        "path": "/chat"
      },
      {
        "id": "updates",
        "labelKey": "shell.items.updates",
        "path": "/strategy#immigration-updates"
      },
      {
        "id": "processing",
        "labelKey": "shell.items.processing",
        "path": "/strategy#processing-times"
      },
      {
        "id": "resources",
        "labelKey": "shell.items.resources",
        "path": "/strategy#official-resources"
      }
    ]
  },
  {
    "id": "account",
    "labelKey": "shell.groups.account",
    "items": [
      {
        "id": "billing",
        "labelKey": "shell.items.billing",
        "path": "/billing"
      },
      {
        "id": "help",
        "labelKey": "shell.items.help",
        "action": "help"
      }
    ]
  },
  {
    "id": "admin",
    "labelKey": "shell.groups.admin",
    "adminOnly": true,
    "items": [
      {
        "id": "promo",
        "labelKey": "shell.items.promo",
        "path": "/admin/promo-codes"
      }
    ]
  }
];
export function navigationForRole(role) {
  return workspaceNavigation.filter(group => !group.adminOnly || role === 'admin');
}
export function activeNavigation(location, groups = workspaceNavigation) {
  if (location.pathname === '/pricing') location = {...location, pathname: '/billing'};
  if (location.pathname === '/official-finders' && !new URLSearchParams(location.search).has('tab')) location = {...location, search: '?tab=tests'};
  const candidates = groups.flatMap(group => group.items.filter(item => item.path).map(item => ({...item, group})));
  const matches = candidates.map(item => {
    const alternate = item.workspacePath ? new URL(item.workspacePath, 'https://northbridge.invalid') : null;
    const useAlternate = alternate && location.pathname === alternate.pathname && [...alternate.searchParams].every(([k, v]) => new URLSearchParams(location.search).get(k) === v);
    const target = new URL(useAlternate ? item.workspacePath : item.path, 'https://northbridge.invalid');
    if (location.pathname !== target.pathname && !location.pathname.startsWith(target.pathname + '/')) return null;
    if (target.hash && target.hash !== location.hash) return null;
    if ([...target.searchParams].some(([k,v]) => new URLSearchParams(location.search).get(k) !== v)) return null;
    const score = target.pathname.length + (target.hash ? 1000 : 0) + (target.search ? 500 : 0);
    return {...item, score};
  }).filter(Boolean).sort((a,b) => b.score - a.score);
  return matches[0] || null;
}
export const primaryNavigationIds = ['overview','explore','assess','language','preparation','updates','assistant'];
// Nested routes share their workspace navigation entry, but retain accurate header titles.
export const nestedTitles = {
  '/strategy/simulator': 'shell.titles.simulator',
  '/career-match/province': 'shell.titles.provinceJobs',
  '/career-match/saved': 'shell.titles.savedJobs',
  '/citizenship/quiz': 'shell.titles.quiz',
  '/citizenship/progress': 'shell.titles.progress',
  '/admin/rules-review': 'shell.titles.rules',
  '/billing/success': 'shell.titles.billingSuccess',
  '/onboarding': 'shell.titles.onboarding',
  '/legal/disclosure': 'shell.titles.disclosures'
};

export const workspaceChildren={explore:['career'],assess:[],language:['tests','schools','practice','citizenship'],preparation:['roadmap','household','cases','forms','documents','saved','generator','review'],updates:['processing','resources'],assistant:[]};
export function navigationParent(id){return Object.entries(workspaceChildren).find(([,children])=>children.includes(id))?.[0] || id;}
