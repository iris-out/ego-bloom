import React, { Suspense, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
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

const canTransition = typeof document !== 'undefined' && 'startViewTransition' in document;

// 경로가 바뀔 때만 View Transition 으로 감싸 새 화면을 그린다. 검색어나 탭처럼
// 같은 경로 안의 변화는 바로 반영해 입력할 때마다 전환이 걸리지 않게 한다.
function useTransitionedLocation() {
  const location = useLocation();
  const [shown, setShown] = useState(location);
  const isPending = canTransition && shown.pathname !== location.pathname;

  useEffect(() => {
    if (!isPending) return;
    document.startViewTransition(() => flushSync(() => setShown(location)));
  }, [isPending, location]);

  return isPending ? shown : location;
}

export default function App() {
  const location = useTransitionedLocation();
  return (
    <>
      <PwaInstallBanner />
      <Suspense fallback={null}>
        <Routes location={location}>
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
