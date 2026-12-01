import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { Loader } from './components/ui/Loader';
import { MENU } from './config/menu';
import { AdminLayout } from './layouts/AdminLayout';
import { GuestRoute, ProtectedRoute, RequirePermission } from './routes/ProtectedRoute';

const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Orders = lazy(() => import('./pages/orders/Orders'));
const OrderDetail = lazy(() => import('./pages/orders/OrderDetail'));
const InvoicePrint = lazy(() => import('./pages/orders/InvoicePrint'));
const Tickets = lazy(() => import('./pages/Tickets'));
const CancelOrders = lazy(() => import('./pages/CancelOrders'));
const ComingSoon = lazy(() => import('./pages/ComingSoon'));
const NotFound = lazy(() => import('./pages/NotFound'));

/** Menu items not ported yet: each gets a placeholder page (same permission as its menu item). */
const soonItems = MENU.flatMap((item) => (item.children ? item.children.map((c) => ({ perm: item.perm, ...c })) : [item])).filter((i) => i.soon);

const ORDERS = ['order', 'possale'];

export default function App() {
  return (
    <Suspense fallback={<Loader fullScreen />}>
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<RequirePermission perm={ORDERS} />}>
            <Route path="orders/:id/invoice" element={<InvoicePrint />} />
          </Route>

          <Route element={<AdminLayout />}>
            <Route index element={<Dashboard />} />

            <Route element={<RequirePermission perm={['order']} />}>
              <Route path="orders" element={<Orders key="all" scope="all" />} />
              <Route path="orders/online" element={<Orders key="online" scope="online" />} />
              <Route path="orders/offline" element={<Orders key="offline" scope="offline" />} />
            </Route>
            <Route element={<RequirePermission perm={ORDERS} />}>
              <Route path="orders/:id" element={<OrderDetail />} />
            </Route>
            <Route element={<RequirePermission perm={['possale']} />}>
              <Route path="pos/list" element={<Orders key="pos" scope="pos" />} />
              <Route path="cancel-orders" element={<CancelOrders />} />
            </Route>
            <Route path="tickets" element={<Tickets />} />

            {soonItems.map((item) => (
              <Route key={item.to} element={<RequirePermission perm={item.perm} types={item.types} />}>
                <Route path={item.to.slice(1)} element={<ComingSoon />} />
              </Route>
            ))}

            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
