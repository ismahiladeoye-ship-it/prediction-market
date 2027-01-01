import './styles/global.css';
import Home from './pages/Home';
import Product from './pages/Product';
import Register from './pages/Register';
import Login from './pages/Login';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';
import { Routes, Route, Link, Navigate } from 'react-router-dom';
import ProtectedRoute from './utils/ProtectedRoute';
import { sectionsOf } from './brandSections';
import { lazy, Suspense } from 'react';
import ContactUsPage from './pages/ContactUsPage';
import ComingSoon from './pages/ComingSoon';
import ForgotPassword from './pages/ForgotPassword';
import VerifyEmail from './pages/VerifyEmail';
import useAuthCheck from './hooks/useAuthCheck';
import CookieNotice from './components/CookieNotice';
import Analytics from './components/Analytics';
import WelcomeOffer from './components/WelcomeOffer';
import { departments, sectionsFor } from './utils/taxonomy';
const LazyAllProducts = lazy(() => import('./pages/AllProducts'));
const LazyCategoryProducts = lazy(() => import('./pages/CategoryProducts'));
const LazyDepartmentProducts = lazy(() => import('./pages/DepartmentProducts'));
const LazyBrandSection = lazy(() => import('./pages/BrandSection'));
const LazyShopSection = lazy(() => import('./pages/ShopSection'));
const LazyPremium = lazy(() => import('./pages/Premium'));
const LazyOffer = lazy(() => import('./pages/Offer'));
const LazyAbout = lazy(() => import('./pages/About'));
const LazyCheckout = lazy(() => import('./pages/Checkout'));
const LazyMockPayment = lazy(() => import('./pages/MockPayment'));
const LazyOrderDetail = lazy(() => import('./pages/OrderDetail'));
const LazyAccount = lazy(() => import('./pages/Account'));
const LazyAdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const LazyAdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const LazyAdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const LazyAdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const LazyAdminImport = lazy(() => import('./pages/admin/AdminImport'));
const LazyAdminSecurity = lazy(() => import('./pages/admin/AdminSecurity'));
const LazyAdminOrderBook = lazy(() => import('./pages/admin/AdminOrderBook'));
const LazyAdminHome = lazy(() => import('./pages/admin/AdminHome'));
const LazyAdminShopDetails = lazy(() => import('./pages/admin/AdminShopDetails'));
const LazyAdminMessages = lazy(() => import('./pages/admin/AdminMessages'));
const LazyAdminMailingList = lazy(() => import('./pages/admin/AdminMailingList'));
const LazyTerms = lazy(() => import('./pages/legal/Terms'));
const LazyPrivacy = lazy(() => import('./pages/legal/Privacy'));
const LazyReturns = lazy(() => import('./pages/legal/Returns'));
const LazyDelivery = lazy(() => import('./pages/legal/Delivery'));
const LazyUnsubscribe = lazy(() => import('./pages/Unsubscribe'));

const protect = (element, options) => <ProtectedRoute {...options}>{element}</ProtectedRoute>;
// Pages for everyone: buying needs no account.
const open = (element) => protect(element, { guests: true });

const NotFound = () => (
  <div style={{ padding: '60px 20px', textAlign: 'center' }}>
    <h1>404 Not Found</h1>
    <p style={{ marginTop: 12 }}>
      <Link to='/' style={{ color: 'var(--accent)', textDecoration: 'underline' }}>
        Back to the store
      </Link>
    </p>
  </div>
);

function App() {
  useAuthCheck();
  return (
    <div className='App'>
      <Suspense fallback='Loading...'>
        <Routes>
          <Route path='/' element={<Home />} />
          <Route path='/cart' element={open(<Cart />)} />
          <Route path='/wishlist' element={open(<Wishlist />)} />
          <Route path='/checkout' element={open(<LazyCheckout />)} />
          <Route path='/checkout/mock' element={open(<LazyMockPayment />)} />
          <Route path='/account' element={protect(<LazyAccount />)} />
          <Route path='/orders/:orderId' element={open(<LazyOrderDetail />)} />
          <Route path='/admin' element={protect(<LazyAdminLayout />, { adminOnly: true })}>
            <Route index element={<LazyAdminDashboard />} />
            <Route path='products' element={<LazyAdminProducts />} />
            <Route path='orders' element={<LazyAdminOrders />} />
            <Route path='order-book' element={<LazyAdminOrderBook />} />
            <Route path='home' element={<LazyAdminHome />} />
            <Route path='shop' element={<LazyAdminShopDetails />} />
            <Route path='messages' element={<LazyAdminMessages />} />
            <Route path='mailing-list' element={<LazyAdminMailingList />} />
            <Route path='import' element={<LazyAdminImport />} />
            <Route path='security' element={<LazyAdminSecurity />} />
          </Route>
          <Route path='/products' element={<LazyAllProducts />} />
          <Route path='/premium' element={<LazyPremium />} />
          <Route path='/offer' element={<LazyOffer />} />
          {departments.map((d) => (
            <Route key={d.slug} path={`/${d.slug}`}>
              <Route index element={<LazyDepartmentProducts department={d.slug} />} />
              {sectionsOf(d.slug).map((sec) => (
                <Route key={sec.slug} path={sec.slug} element={<LazyBrandSection department={d.slug} slug={sec.slug} />} />
              ))}
              {/* Men's and Women's menu sections (T-shirts, Shorts, ...). */}
              {sectionsFor(d.slug).map((sec) => (
                <Route key={sec.slug} path={sec.slug} element={<LazyShopSection department={d.slug} slug={sec.slug} />} />
              ))}
              <Route path=':category' element={<LazyDepartmentProducts department={d.slug} />} />
              <Route path=':category/:subcategory' element={<LazyDepartmentProducts department={d.slug} />} />
            </Route>
          ))}
          {/* Old collection links (before Men and Women). */}
          <Route path='/collections/*' element={<Navigate to='/products' replace />} />
          <Route path='/about' element={<LazyAbout />} />
          <Route path='/terms' element={<LazyTerms />} />
          <Route path='/privacy' element={<LazyPrivacy />} />
          <Route path='/returns' element={<LazyReturns />} />
          <Route path='/delivery' element={<LazyDelivery />} />
          <Route path='/unsubscribe' element={<LazyUnsubscribe />} />
          <Route path='/login' element={<Login />} />
          <Route path='/forgot-password' element={<ForgotPassword />} />
          {/* Reset links from before 6-digit codes. */}
          <Route path='/reset-password' element={<Navigate to='/forgot-password' replace />} />
          <Route path='/verify-email' element={protect(<VerifyEmail />)} />
          <Route path='/register' element={<Register />} />
          <Route path='/contact-us' element={<ContactUsPage />} />
          <Route path='/comingsoon' element={<ComingSoon />} />
          <Route path='/:categorySlug' element={<LazyCategoryProducts />} />
          <Route path='/:categorySlug/:productId' element={<Product />} />
          <Route path='*' element={<NotFound />} />
        </Routes>
      </Suspense>
      <CookieNotice />
      <WelcomeOffer />
      <Analytics />
    </div>
  );
}

export default App;
