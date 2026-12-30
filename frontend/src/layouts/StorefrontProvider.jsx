import { Outlet } from 'react-router-dom';
import { StorefrontContext, resolveCopy } from '../features/customer/useStoreCopy.js';
import { useGetPublicCmsQuery } from '../features/customer/storefrontApi.js';

export default function StorefrontProvider() {
  const { data } = useGetPublicCmsQuery(undefined, { refetchOnMountOrArgChange: true });
  const theme = resolveCopy('Theme', data?.data?.storefrontContent?.Theme);
  const style = {
    '--store-footer': theme.colorFooter,
    '--store-wordmark': theme.colorWordmark,
    '--auth-button': theme.colorSignInButton,
    '--auth-background': theme.colorSignInBackground,
    '--color-ink': theme.colorText,
    '--color-paper': theme.colorBackground,
    '--color-beige-100': theme.colorBackground,
    '--color-beige-200': theme.colorBorders,
    '--color-beige-300': theme.colorBorders,
  };
  for (const shade of [50, 100, 200]) style['--color-ivory-' + shade] = theme.colorBackground;
  for (const shade of [600, 700, 800, 900]) style['--color-espresso-' + shade] = theme.colorText;
  for (const shade of [400, 500, 600, 700, 800])
    style['--color-leather-' + shade] = theme.colorAccent;
  return (
    <StorefrontContext.Provider value={data?.data}>
      <div style={style} className="contents">
        <Outlet />
      </div>
    </StorefrontContext.Provider>
  );
}
