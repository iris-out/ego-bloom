import React, { Suspense } from 'react';
import { Routes, Route, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import HomePage from './routes/HomePage';
import PwaInstallBanner from './components/PwaInstallBanner';
import { lazyWithRetry } from './utils/lazyWithRetry';
const ProfilePage = lazyWithRetry(() => import('./routes/ProfilePage'), 'ProfilePage');
const TierPage = lazyWithRetry(() => import('./routes/TierPage'), 'TierPage');
import WorldPage from './routes/WorldPage';
const AdminPage = lazyWithRetry(() => import('./routes/AdminPage'), 'AdminPage');
// 개발 전용 디자인 시스템 갤러리다. import.meta.env.DEV 로 감싸 프로덕션 번들에서 제외한다.
const DesignSandbox = import.meta.env.DEV
  ? lazyWithRetry(() => import('./routes/DesignSandbox'), 'DesignSandbox')
  : null;

// Redirect old /?creator=X to /profile?creator=X
function LegacyRedirect() {
  const { key } = useLocation();
  const [searchParams] = useSearchParams();
  const creator = searchParams.get('creator');
  if (creator) {
    return <Navigate to={`/profile?creator=${encodeURIComponent(creator)}`} replace />;
  }
  return <HomePage key={key} />;
}

export default function App() {
  return (
    <>
      <PwaInstallBanner />
      <Suspense fallback={null}>
        <Routes>
        <Route path="/" element={<LegacyRedirect />} />
        <Route path="/profile" element={<ProfilePage />} />
<Route path="/tier" element={<TierPage />} />
        <Route path="/world" element={<WorldPage />} />
        <Route path="/admin" element={<AdminPage />} />
        {import.meta.env.DEV && <Route path="/dev/design" element={<DesignSandbox />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </>
  );
}
