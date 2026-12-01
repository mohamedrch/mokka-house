import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './AdminLayout';
import { AuthProvider, RequireAuth } from './AuthContext';
import { CategoriesPage } from './CategoriesPage';
import { DashboardPage } from './DashboardPage';
import { LoginPage } from './LoginPage';
import { ProductFormPage } from './ProductFormPage';
import { ProductsPage } from './ProductsPage';
import { QrPage } from './QrPage';
import { SettingsPage } from './SettingsPage';
import { ToastProvider } from './components/Toast';

/** Admin area — loaded as a separate chunk so the public menu stays light. */
export default function AdminApp() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          <Route path="login" element={<LoginPage />} />
          <Route
            element={
              <RequireAuth>
                <AdminLayout />
              </RequireAuth>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="products/:id" element={<ProductFormPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="qr" element={<QrPage />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Route>
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}
