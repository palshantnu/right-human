import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { Loader } from './components/ui/Loader';
import { AdminLayout } from './layouts/AdminLayout';
import { GuestRoute, ProtectedRoute, RequirePermission } from './routes/ProtectedRoute';

const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Orders = lazy(() => import('./pages/orders/Orders'));
const OrderDetail = lazy(() => import('./pages/orders/OrderDetail'));
const InvoicePrint = lazy(() => import('./pages/orders/InvoicePrint'));
const Tickets = lazy(() => import('./pages/Tickets'));
const CancelOrders = lazy(() => import('./pages/CancelOrders'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Referrals = lazy(() => import('./pages/modules/ReferralPages'));
const AiAssistantPage = lazy(() => import('./pages/modules/AiPages'));
const AppUpdatePage = lazy(() => import('./pages/modules/AppUpdatePages'));

const named = (loader, name) => lazy(() => loader().then((m) => ({ default: m[name] })));
const settings = () => import('./pages/modules/SettingsPages');
const simple = () => import('./pages/modules/SimplePages');
const people = () => import('./pages/modules/PeoplePages');
const catalog = () => import('./pages/modules/CategoryPages');
const products = () => import('./pages/modules/ProductPages');
const pos = () => import('./pages/modules/PosPages');
const commission = () => import('./pages/modules/CommissionPages');
const contentPages = () => import('./pages/modules/ContentPages');

const WebsiteContent = named(settings, 'WebsiteContent');
const Whatsapp = named(settings, 'Whatsapp');
const CustomerCare = named(settings, 'CustomerCare');
const ManageNumbers = named(settings, 'ManageNumbers');
const PaymentGateway = named(settings, 'PaymentGateway');
const ChangePassword = named(settings, 'ChangePassword');
const Faqs = named(simple, 'Faqs');
const WebsiteSliders = named(simple, 'WebsiteSliders');
const Gallery = named(simple, 'Gallery');
const Notifications = named(simple, 'Notifications');
const Banks = named(simple, 'Banks');
const Customers = named(people, 'Customers');
const Employees = named(people, 'Employees');
const RolePermission = named(people, 'RolePermission');
const Deeplinking = named(people, 'Deeplinking');
const Sections = named(catalog, 'Sections');
const SectionTree = named(catalog, 'SectionTree');
const Products = named(products, 'Products');
const ProductForm = named(products, 'ProductForm');
const PosSale = named(pos, 'PosSale');
const StockAdd = named(pos, 'StockAdd');
const StockAlerts = named(pos, 'StockAlerts');
const ExcelCommission = named(commission, 'ExcelCommission');
const BankStatement = named(commission, 'BankStatement');
const StaffCommission = named(commission, 'StaffCommission');
const Blogs = named(contentPages, 'Blogs');
const Reviews = named(contentPages, 'Reviews');

/** perm: any of these rolepermission keys; types: users.type values (same rules as the sidebar). */
const guard = (perm, types) => <RequirePermission perm={perm} types={types} />;

export default function App() {
  return (
    <Suspense fallback={<Loader fullScreen />}>
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={guard(['order', 'possale'])}>
            <Route path="orders/:id/invoice" element={<InvoicePrint />} />
          </Route>

          <Route element={<AdminLayout />}>
            <Route index element={<Dashboard />} />

            {/* General Settings */}
            <Route element={guard(['websitecontent'])}>
              <Route path="g-s/website-content" element={<WebsiteContent />} />
            </Route>
            <Route element={guard(['managewhatsapp'])}>
              <Route path="g-s/whatsapp" element={<Whatsapp />} />
            </Route>
            <Route element={guard(['customercare'])}>
              <Route path="g-s/customer-care" element={<CustomerCare />} />
            </Route>
            <Route element={guard(['managenumber'])}>
              <Route path="g-s/manage-number" element={<ManageNumbers />} />
            </Route>
            <Route element={guard(['faqs'])}>
              <Route path="g-s/faqs" element={<Faqs />} />
            </Route>
            <Route element={guard(['websiteslider'])}>
              <Route path="g-s/website-slider" element={<WebsiteSliders />} />
            </Route>

            {/* Manage Section */}
            <Route element={guard(['managesection', 'productcategories'])}>
              <Route path="section/product" element={<Sections />} />
              <Route path="section/product/:sectionId" element={<SectionTree />} />
            </Route>

            <Route element={guard(['employee'])}>
              <Route path="employee" element={<Employees />} />
            </Route>
            <Route element={guard(['customer'])}>
              <Route path="customers" element={<Customers />} />
            </Route>
            <Route element={guard(['gallery'])}>
              <Route path="gallery" element={<Gallery />} />
            </Route>
            <Route element={guard(['paymentgateway'])}>
              <Route path="payment-gateway" element={<PaymentGateway />} />
            </Route>
            <Route element={guard(['notification'])}>
              <Route path="notification" element={<Notifications />} />
            </Route>
            <Route element={guard(['websitecontent'])}>
              <Route path="blogs" element={<Blogs />} />
            </Route>
            <Route element={guard(['product'])}>
              <Route path="reviews" element={<Reviews />} />
              <Route path="product" element={<Products />} />
              <Route path="product/new" element={<ProductForm key="new" />} />
              <Route path="product/:id/edit" element={<ProductForm key="edit" />} />
            </Route>

            {/* Orders */}
            <Route element={guard(['order'])}>
              <Route path="orders" element={<Orders key="all" scope="all" />} />
              <Route path="orders/online" element={<Orders key="online" scope="online" />} />
              <Route path="orders/offline" element={<Orders key="offline" scope="offline" />} />
            </Route>
            <Route element={guard(['order', 'possale'])}>
              <Route path="orders/:id" element={<OrderDetail />} />
            </Route>
            <Route path="tickets" element={<Tickets />} />
            <Route path="referrals" element={<Referrals />} />
            <Route path="ai" element={<AiAssistantPage />} />
            <Route path="app-update" element={<AppUpdatePage />} />

            {/* Commission */}
            <Route path="commission/excel" element={<ExcelCommission />} />
            <Route path="commission/bank-statement" element={<BankStatement />} />
            <Route path="commission/staff" element={<StaffCommission />} />

            {/* Pos Sale */}
            <Route element={guard(['possale'])}>
              <Route path="pos" element={<PosSale />} />
              <Route path="pos/list" element={<Orders key="pos" scope="pos" />} />
              <Route path="pos/bank" element={<Banks />} />
              <Route path="pos/stock" element={<StockAdd />} />
              <Route path="pos/stock-alerts" element={<StockAlerts />} />
              <Route path="cancel-orders" element={<CancelOrders />} />
            </Route>

            <Route element={guard(null, ['1'])}>
              <Route path="role-permission" element={<RolePermission />} />
              <Route path="change-password" element={<ChangePassword />} />
            </Route>
            <Route element={guard(null, ['4'])}>
              <Route path="deeplinking" element={<Deeplinking />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
