import React from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { App } from './App';
import './styles.css';
const root = document.getElementById('root');
if (!root) throw new Error('Корневой элемент не найден');
const router = createBrowserRouter([{ path: '*', element: <App /> }]);
createRoot(root).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
);
