import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from './auth.tsx';
import { Layout } from './pages/Layout.tsx';
import { SECTIONS } from './sections.ts';
import { LoginPage } from './pages/LoginPage.tsx';
import { OverviewPage, UpcomingPage } from './pages/OverviewPage.tsx';
import { ExercisesPage } from './pages/ExercisesPage.tsx';
import { ExerciseEditPage } from './pages/ExerciseEditPage.tsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<Layout />}>
            <Route index element={<OverviewPage />} />
            <Route path="/exercises" element={<ExercisesPage />} />
            <Route path="/exercises/:id" element={<ExerciseEditPage />} />
            {SECTIONS.filter((s) => s.milestone && s.path !== '/exercises').map((s) => (
              <Route key={s.path} path={s.path} element={<UpcomingPage title={s.label} milestone={s.milestone!} />} />
            ))}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
