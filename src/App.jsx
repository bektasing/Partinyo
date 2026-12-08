import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import PlayPage from './pages/PlayPage';
import { initNativeUI, isNativePlatform } from './utils/platform';

export default function App() {
  const isNative = isNativePlatform();

  // Native mobil açılışta StatusBar & SplashScreen yapılandırması
  useEffect(() => {
    initNativeUI();
  }, []);

  return (
    <Routes>
      <Route
        path="/"
        element={isNative ? <Navigate to="/oyna" replace /> : <LandingPage />}
      />
      <Route path="/oyna" element={<PlayPage />} />
      <Route path="*" element={<Navigate to={isNative ? '/oyna' : '/'} replace />} />
    </Routes>
  );
}
