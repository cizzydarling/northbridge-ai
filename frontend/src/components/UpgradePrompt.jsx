import FeatureAvailability from './FeatureAvailability';
export default function UpgradePrompt({className='',pricingPath=''}){return <div className={className} data-testid="upgrade-prompt"><FeatureAvailability required={pricingPath.includes('premium')?'premium':'pro'}/></div>;}
