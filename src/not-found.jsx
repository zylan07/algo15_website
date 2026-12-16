import React from 'react';
import ReactDOM from 'react-dom/client';
import NotFoundPage from './components/NotFoundPage';
import CustomCursor from './components/CustomCursor';
import './index.css';

const rootEl = document.getElementById('root');
if (rootEl) {
  ReactDOM.createRoot(rootEl).render(
    <>
      <NotFoundPage />
      <CustomCursor />
    </>
  );
}
