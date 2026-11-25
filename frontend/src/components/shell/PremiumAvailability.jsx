import { useTranslation } from 'react-i18next';
export default function PremiumAvailability() {
  const { t } = useTranslation();
  return <p className="nb-shell-availability" data-testid="premium-availability">{t('shell.premiumUnavailable')}</p>;
}
