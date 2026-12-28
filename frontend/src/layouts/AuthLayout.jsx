import { Outlet, Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo.jsx';
import SeoHead from '../components/common/SeoHead.jsx';

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-gradient-to-b from-beige-100/70 via-ivory-100 to-ivory-50 px-4 py-8 sm:px-6">
      <SeoHead title="Account Access — Tummala Group" noindex />
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <BrandLogo to="/" />
        <Link
          to="/shop"
          className="text-xs font-medium text-espresso-700 hover:text-leather-600"
        >
          Back to Store
        </Link>
      </div>

      <main className="mx-auto my-8 w-full max-w-md">
        <div className="card-pastel p-6 sm:p-8">
          <Outlet />
        </div>
      </main>

      <footer className="text-center text-xs text-espresso-700">
        © {new Date().getFullYear()} Tummala Group • Handcrafted Leather Atelier
      </footer>
    </div>
  );
}
