import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import MenuPage from './features/menu/MenuPage';

const AdminApp = lazy(() => import('./features/admin/AdminApp'));

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<MenuPage />} />
      <Route
        path="/admin/*"
        element={
          <Suspense
            fallback={
              <div className="flex min-h-screen items-center justify-center" role="status">
                <span className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-espresso" />
              </div>
            }
          >
            <AdminApp />
          </Suspense>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
