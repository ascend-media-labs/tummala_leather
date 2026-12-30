import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cookie, Settings2 } from 'lucide-react';
import { Button } from '../common/index.js';
import {
  getStoredCookieConsent,
  initGoogleAnalytics,
  saveCookieConsent,
} from '../../utils/analytics.js';

export default function CookieConsentBanner() {
  const copy = useStoreCopy('CookieConsentBanner');

  const [visible, setVisible] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    const existing = getStoredCookieConsent();
    if (!existing) {
      setVisible(true);
    } else if (existing.analytics) {
      initGoogleAnalytics();
    }
  }, []);

  if (!visible) return null;

  const handleAcceptAll = () => {
    saveCookieConsent({ analytics: true, marketing: true });
    setVisible(false);
  };

  const handleEssentialOnly = () => {
    saveCookieConsent({ analytics: false, marketing: false });
    setVisible(false);
  };

  const handleSavePrefs = () => {
    saveCookieConsent({ analytics, marketing });
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-2xl rounded-2xl border border-beige-200 bg-ivory-50 p-5 shadow-xl sm:left-6 sm:right-auto"
    >
      <div className="flex items-start gap-3">
        <Cookie className="mt-0.5 h-5 w-5 shrink-0 text-leather-600" />
        <div className="flex-1 text-xs text-espresso-700">
          <p className="font-semibold text-espresso-900">{copy.yourPrivacyCookieChoices}</p>
          <p className="mt-1 leading-relaxed">
            {copy.essentialCookiesKeepYourBagAnd}{' '}
            <Link to="/cookie-policy" className="underline hover:text-leather-600">
              {copy.cookiePolicy}
            </Link>
          </p>

          {showPrefs && (
            <div className="mt-3 space-y-2 rounded-xl border border-beige-200 bg-ivory-100 p-3">
              <label className="flex items-center justify-between text-xs">
                <span className="font-medium text-espresso-900">
                  {copy.essentialCookiesAlwaysActive}
                </span>
                <input type="checkbox" checked disabled className="accent-leather-600" />
              </label>
              <label className="flex items-center justify-between text-xs">
                <span>{copy.analyticsGa4NoPii}</span>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="accent-leather-600"
                />
              </label>
              <label className="flex items-center justify-between text-xs">
                <span>{copy.marketingCampaignAttribution}</span>
                <input
                  type="checkbox"
                  checked={marketing}
                  onChange={(e) => setMarketing(e.target.checked)}
                  className="accent-leather-600"
                />
              </label>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={handleAcceptAll}>
              {copy.acceptAll}
            </Button>
            <Button size="sm" variant="secondary" onClick={handleEssentialOnly}>
              {copy.essentialOnly}
            </Button>
            {showPrefs ? (
              <Button size="sm" variant="ghost" onClick={handleSavePrefs}>
                {copy.savePreferences}
              </Button>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => setShowPrefs(true)}>
                <Settings2 className="h-3.5 w-3.5" /> {copy.customize}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
