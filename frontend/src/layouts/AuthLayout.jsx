import { useStoreCopy } from '../features/customer/useStoreCopy.js';
import { Outlet, Link, useMatch } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import BrandLogo from '../components/BrandLogo.jsx';
import SeoHead from '../components/common/SeoHead.jsx';
import './AuthLayout.css';

export default function AuthLayout() {
  const registering = useMatch('/register');
  const copy = useStoreCopy('AuthLayout');

  return (
    <div
      className={`flex min-h-svh flex-col bg-[var(--auth-background)] text-[#302018] ${registering ? 'registration' : ''}`}
    >
      <SeoHead title="Account Access | Tummala Group" noindex />
      <header className="border-b border-[#e5dbce]">
        <div className="storefront-width flex items-center justify-between py-4 sm:py-5">
          <BrandLogo />
          <Link to="/shop" className="flex items-center gap-2 text-xs font-medium sm:text-sm">
            <ArrowLeft size={16} aria-hidden="true" /> {copy.backToStore}
          </Link>
        </div>
      </header>

      <main className="storefront-width my-auto py-4 sm:py-7">
        <div className="auth-panel grid overflow-hidden rounded-xl bg-[#fffdf9] shadow-[0_10px_40px_#4426150d] ring-1 ring-[#e9dfd3] md:grid-cols-2">
          <div className="auth-photo relative min-h-32 sm:min-h-44 md:min-h-[clamp(510px,65svh,680px)]">
            <img
              src={copy.imageImagesHeroAtelierCraftJpg}
              alt={copy.altLeatherTravelBagAndToolsOn}
              className="absolute inset-0 h-full w-full object-cover object-[50%_38%]"
            />
            <div className="absolute inset-0 hidden flex-col justify-end bg-gradient-to-t from-[#170b04]/90 via-transparent to-transparent p-9 text-[#fff6e8] md:flex lg:p-12">
              <p className="flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.26em]">
                <span className="h-px w-9 bg-[#eac79e]" /> {copy.tummalaAtelier}
              </p>
              <p className="mt-3 font-serif text-4xl lg:text-5xl">{copy.craftedByHand}</p>
            </div>
          </div>
          <div className="auth-fields flex items-center px-5 py-7 sm:px-9 sm:py-10 lg:px-14">
            <div className="auth-form mx-auto w-full max-w-[400px]">
              <Outlet />
            </div>
          </div>
        </div>
      </main>

      <footer className="storefront-width flex flex-wrap items-center justify-between gap-3 pb-5 text-xs text-[#776457]">
        <span>
          &copy; {new Date().getFullYear()} {copy.tummalaGroup}
        </span>
        <div className="flex gap-4">
          <Link to="/privacy-policy">{copy.privacy}</Link>
          <Link to="/terms">{copy.terms}</Link>
          <Link to="/contact">{copy.help}</Link>
        </div>
      </footer>
    </div>
  );
}
