import { Navigate, Route, Routes } from 'react-router-dom';
import { ConfigProvider, useConfig } from '@/context/ConfigContext';
import Layout from '@/components/Layout';
import ConnectPage from '@/pages/ConnectPage';
import CitizensPage from '@/pages/CitizensPage';
import CitizenDetailPage from '@/pages/CitizenDetailPage';
import CitizenNewPage from '@/pages/CitizenNewPage';

function RequireConfig({ children }: { children: React.ReactNode }) {
  const { config } = useConfig();
  if (!config?.apiKey) return <Navigate to="/connect" replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/connect" element={<ConnectPage />} />
      <Route
        element={
          <RequireConfig>
            <Layout />
          </RequireConfig>
        }
      >
        <Route index element={<CitizensPage />} />
        <Route path="citizens/new" element={<CitizenNewPage />} />
        <Route path="citizens/:id" element={<CitizenDetailPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ConfigProvider>
      <AppRoutes />
    </ConfigProvider>
  );
}
