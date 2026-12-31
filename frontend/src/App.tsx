import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { AppLayout } from './components/layout/AppLayout';
import { ComparisonPage } from './pages/ComparisonPage';
import { HomePage } from './pages/HomePage';
import { SolverPage } from './pages/SolverPage';

/**
 * Route table without a router wrapper so tests can mount it inside a
 * MemoryRouter and the app can mount it inside BrowserRouter.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="solver" element={<SolverPage />} />
        <Route path="comparison" element={<ComparisonPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
