import {Link} from 'react-router-dom';
import {useTranslation} from 'react-i18next';
import useBillingAccess from '../hooks/useBillingAccess';
export default function FeatureAvailability({required=null,compact=false}){
 const {i18n}=useTranslation(),fr=i18n.language.startsWith('fr'),{access,status}=useBillingAccess();
 const current=access?.is_premium?'Premium':access?.is_pro?'Pro':status==='verified_free'?(fr?'Gratuit':'Free'):(fr?'En cours de vérification':'Checking');
 return <section className={'rounded-xl border border-slate-200 bg-slate-50 p-4 '+(compact?'text-sm mb-4':'my-4')} aria-label={fr?'Disponibilité des forfaits':'Plan availability'} data-testid="feature-availability"><p>{fr?'Droits actuels':'Current entitlement'}: {current}{required ? ` · ${fr?'Fonction réservée à':'Feature requires'} ${required==='premium'?'Premium':'Pro'}`:''}</p><p>{fr?'L’achat Premium est indisponible. Le paiement public est désactivé. Les droits payants existants restent valides.':'Premium is unavailable for purchase. Public paid Checkout is disabled. Existing paid entitlements remain valid.'}</p><Link className="underline" to="/pricing">{fr?'Renseignements sur les forfaits':'Plan information'}</Link></section>;
}
