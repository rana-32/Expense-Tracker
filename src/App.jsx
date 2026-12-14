import { HashRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell.jsx';
import { ToastProvider } from './components/ui/Toast.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { ExpensesPage } from './pages/ExpensesPage.jsx';
import { IncomePage } from './pages/IncomePage.jsx';
import { DebtPage } from './pages/DebtPage.jsx';
import { AnalyticsPage } from './pages/AnalyticsPage.jsx';
import { TrashPage } from './pages/TrashPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';
import { useTheme } from './hooks/useTheme.js';
import { useTracker } from './hooks/useTracker.js';

function ThemeBridge() {
  const state = useTracker();
  useTheme(state.settings.theme);
  return null;
}

export default function App() {
  return (
    <ToastProvider>
      <ThemeBridge />
      <HashRouter>
        <Routes>
          <Route
            path="/"
            element={
              <AppShell>
                <DashboardPage />
              </AppShell>
            }
          />
          <Route
            path="/expenses"
            element={
              <AppShell>
                <ExpensesPage />
              </AppShell>
            }
          />
          <Route
            path="/income"
            element={
              <AppShell>
                <IncomePage />
              </AppShell>
            }
          />
          <Route
            path="/debt"
            element={
              <AppShell>
                <DebtPage />
              </AppShell>
            }
          />
          <Route
            path="/analytics"
            element={
              <AppShell>
                <AnalyticsPage />
              </AppShell>
            }
          />
          <Route
            path="/trash"
            element={
              <AppShell>
                <TrashPage />
              </AppShell>
            }
          />
          <Route
            path="/settings"
            element={
              <AppShell>
                <SettingsPage />
              </AppShell>
            }
          />
          <Route
            path="*"
            element={
              <AppShell>
                <NotFoundPage />
              </AppShell>
            }
          />
        </Routes>
      </HashRouter>
    </ToastProvider>
  );
}