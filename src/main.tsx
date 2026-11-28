import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { VybeProvider } from './context/VybeContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <VybeProvider>
      <App />
    </VybeProvider>
  </ErrorBoundary>
);
