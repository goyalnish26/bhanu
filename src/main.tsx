import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { EditorialProvider } from './context/EditorialContext';
import './styles/editorial.css';
import './styles/glass.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <EditorialProvider>
      <App />
    </EditorialProvider>
  </StrictMode>,
);
