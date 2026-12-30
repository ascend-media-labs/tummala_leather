import { Outlet, Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo.jsx';
import SeoHead from '../components/common/SeoHead.jsx';

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-gradient-to-b from-beige-100/70 via-ivory-100 to-ivory-50 py-8">
      <SeoHead title="Account Access — Tummala Group" noindex />
      <div className="storefront-width flex items-center justify-between">
        <BrandLogo to="/" />
        <Link
          to="/shop"
          className="text-xs font-medium text-espresso-700 hover:text-leather-600"
        >
          Back to Store
        </Link>
      </div>

      <main className="storefront-width my-8">
        <div className="card-pastel p-6 sm:p-8">
          <Outlet />
        </div>
      </main>

      <footer className="storefront-width text-center text-xs text-espresso-700">
        © {new Date().getFullYear()} Tummala Group • Handcrafted Leather Atelier
      </footer>
    </div>
  );
}
