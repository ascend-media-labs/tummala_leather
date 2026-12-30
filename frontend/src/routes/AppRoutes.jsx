import StorefrontProvider from '../layouts/StorefrontProvider.jsx';
import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import CustomerLayout from '../layouts/CustomerLayout.jsx';
import AdminLayout from '../layouts/AdminLayout.jsx';
import AuthLayout from '../layouts/AuthLayout.jsx';
import AccountLayout from '../layouts/AccountLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import AdminRoute from './AdminRoute.jsx';
import { LoadingScreen } from '../components/FeedbackStates.jsx';

const HomePage = lazy(() => import('../pages/customer/HomePage.jsx'));
const ShopPage = lazy(() => import('../pages/customer/ShopPage.jsx'));
const ProductDetailPage = lazy(() => import('../pages/customer/ProductDetailPage.jsx'));
const CartPage = lazy(() => import('../pages/customer/CartPage.jsx'));
const WishlistPage = lazy(() => import('../pages/customer/WishlistPage.jsx'));
const CheckoutPage = lazy(() => import('../pages/customer/CheckoutPage.jsx'));
const OrdersPage = lazy(() => import('../pages/customer/OrdersPage.jsx'));
const OrderDetailPage = lazy(() => import('../pages/customer/OrderDetailPage.jsx'));
const OrderConfirmationPage = lazy(() => import('../pages/customer/OrderConfirmationPage.jsx'));
const PaymentPendingPage = lazy(() => import('../pages/customer/PaymentPendingPage.jsx'));
const PaymentFailedPage = lazy(() => import('../pages/customer/PaymentFailedPage.jsx'));
const TrackOrderPage = lazy(() => import('../pages/customer/TrackOrderPage.jsx'));
const AboutPage = lazy(() => import('../pages/customer/AboutPage.jsx'));
const ContactPage = lazy(() => import('../pages/customer/ContactPage.jsx'));
const PolicyPage = lazy(() => import('../pages/customer/PolicyPage.jsx'));
const FaqPage = lazy(() => import('../pages/customer/FaqPage.jsx'));
const PrivacyCenterPage = lazy(() => import('../pages/customer/PrivacyCenterPage.jsx'));
const LoginPage = lazy(() => import('../pages/customer/LoginPage.jsx'));
const RegisterPage = lazy(() => import('../pages/customer/RegisterPage.jsx'));
const ForgotPasswordPage = lazy(() => import('../pages/customer/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('../pages/customer/ResetPasswordPage.jsx'));
const VerifyEmailPage = lazy(() => import('../pages/customer/VerifyEmailPage.jsx'));
const ProfilePage = lazy(() => import('../pages/customer/ProfilePage.jsx'));
const AccountAddressesPage = lazy(() => import('../pages/customer/AccountAddressesPage.jsx'));
const AccountNotificationsPage = lazy(
  () => import('../pages/customer/AccountNotificationsPage.jsx')
);
const AccountReturnsPage = lazy(() => import('../pages/customer/AccountReturnsPage.jsx'));
const AccountSecurityPage = lazy(() => import('../pages/customer/AccountSecurityPage.jsx'));
const AdminLoginPage = lazy(() => import('../pages/admin/AdminLoginPage.jsx'));
const AdminDashboardPage = lazy(() => import('../pages/admin/AdminDashboardPage.jsx'));
const AdminReportsPage = lazy(() => import('../pages/admin/AdminReportsPage.jsx'));
const AdminProductsPage = lazy(() => import('../pages/admin/AdminProductsPage.jsx'));
const AdminCategoriesPage = lazy(() => import('../pages/admin/AdminCategoriesPage.jsx'));
const AdminSizeChartsPage = lazy(() => import('../pages/admin/AdminSizeChartsPage.jsx'));
const AdminInventoryPage = lazy(() => import('../pages/admin/AdminInventoryPage.jsx'));
const AdminCustomersPage = lazy(() => import('../pages/admin/AdminCustomersPage.jsx'));
const AdminCouponsPage = lazy(() => import('../pages/admin/AdminCouponsPage.jsx'));
const AdminOrdersPage = lazy(() => import('../pages/admin/AdminOrdersPage.jsx'));
const AdminPaymentsPage = lazy(() => import('../pages/admin/AdminPaymentsPage.jsx'));
const AdminShipmentsPage = lazy(() => import('../pages/admin/AdminShipmentsPage.jsx'));
const AdminReturnsPage = lazy(() => import('../pages/admin/AdminReturnsPage.jsx'));
const AdminRefundsPage = lazy(() => import('../pages/admin/AdminRefundsPage.jsx'));
const AdminReviewsPage = lazy(() => import('../pages/admin/AdminReviewsPage.jsx'));
const AdminCmsPage = lazy(() => import('../pages/admin/AdminCmsPage.jsx'));
const StorefrontEditor = lazy(() => import('../pages/admin/StorefrontEditor.jsx'));
const AdminSettingsPage = lazy(() => import('../pages/admin/AdminSettingsPage.jsx'));
const AdminNotificationsPage = lazy(() => import('../pages/admin/AdminNotificationsPage.jsx'));
const AdminRolesPage = lazy(() => import('../pages/admin/AdminRolesPage.jsx'));
const AdminAuditLogsPage = lazy(() => import('../pages/admin/AdminAuditLogsPage.jsx'));
const SizeGuidePage = lazy(() => import('../pages/customer/SizeGuidePage.jsx'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        <Route element={<StorefrontProvider />}>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
          </Route>

          <Route element={<CustomerLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage mode="shop" />} />
            <Route path="/category/:slug" element={<ShopPage mode="category" />} />
            <Route path="/search" element={<ShopPage mode="search" />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />
            <Route path="/size-guide" element={<SizeGuidePage />} />
            <Route path="/track-order" element={<TrackOrderPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/faqs" element={<FaqPage />} />
            <Route path="/privacy-center" element={<PrivacyCenterPage />} />
            <Route path="/shipping-policy" element={<PolicyPage policyKey="shippingPolicy" />} />
            <Route path="/returns-policy" element={<PolicyPage policyKey="returnPolicy" />} />
            <Route
              path="/cancellation-policy"
              element={<PolicyPage policyKey="cancellationPolicy" />}
            />
            <Route path="/privacy-policy" element={<PolicyPage policyKey="privacyPolicy" />} />
            <Route path="/cookie-policy" element={<PolicyPage policyKey="cookiePolicy" />} />
            <Route path="/terms" element={<PolicyPage policyKey="termsOfService" />} />
            <Route path="/cart" element={<CartPage />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/account" element={<AccountLayout />}>
                <Route index element={<Navigate to="/account/profile" replace />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="addresses" element={<AccountAddressesPage />} />
                <Route path="orders" element={<OrdersPage />} />
                <Route path="track" element={<TrackOrderPage />} />
                <Route path="wishlist" element={<WishlistPage />} />
                <Route path="notifications" element={<AccountNotificationsPage />} />
                <Route path="returns" element={<AccountReturnsPage />} />
                <Route path="security" element={<AccountSecurityPage />} />
              </Route>

              <Route path="/profile" element={<Navigate to="/account/profile" replace />} />
              <Route path="/wishlist" element={<Navigate to="/account/wishlist" replace />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders" element={<Navigate to="/account/orders" replace />} />
              <Route path="/orders/:id" element={<OrderDetailPage />} />
              <Route path="/order-confirmation/:id" element={<OrderConfirmationPage />} />
              <Route path="/payment-pending/:id" element={<PaymentPendingPage />} />
              <Route path="/payment-failed/:id" element={<PaymentFailedPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="/admin/login" element={<AdminLoginPage />} />

        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="size-charts" element={<AdminSizeChartsPage />} />
            <Route path="inventory" element={<AdminInventoryPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="shipments" element={<AdminShipmentsPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="returns" element={<AdminReturnsPage />} />
            <Route path="refunds" element={<AdminRefundsPage />} />
            <Route path="coupons" element={<AdminCouponsPage />} />
            <Route path="reviews" element={<AdminReviewsPage />} />
            <Route path="marketing" element={<AdminCmsPage title="Marketing & Campaigns" />} />
            <Route path="analytics" element={<AdminReportsPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="storefront" element={<StorefrontEditor />} />
            <Route path="cms" element={<AdminCmsPage title="CMS & Storefront Banners" />} />
            <Route path="settings" element={<AdminSettingsPage />} />
            <Route path="notifications" element={<AdminNotificationsPage />} />
            <Route path="roles" element={<AdminRolesPage />} />
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
