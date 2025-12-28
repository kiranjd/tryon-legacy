import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import './style.css';

const TryOnApp = lazy(() => import('./App.jsx'));
const StyleStudioPage = lazy(() => import('./pages/StyleStudioPage.jsx'));

const basename = import.meta.env.BASE_URL?.replace(/\/$/, '') || '';

const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/tryon" replace /> },
  { path: '/tryon', element: <TryOnApp /> },
  { path: '/style-studio', element: <StyleStudioPage /> },
], { basename });

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Suspense fallback={null}>
      <RouterProvider router={router} />
    </Suspense>
  </React.StrictMode>,
);
