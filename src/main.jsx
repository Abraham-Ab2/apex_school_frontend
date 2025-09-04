import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { PersistGate } from 'redux-persist/integration/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { store, persistor } from './store'
import { queryClient } from './lib/queryClient'
import '@fortawesome/fontawesome-free/css/all.min.css'
import './index.css'
import App from './App.jsx'

// Register service worker for PWA functionality (only in production)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    try {
  // Use a root-scoped Service Worker served by Django at /sw.js,
  // which in turn imports the generated SW from /static/frontend/sw.js
  const swUrl = `/sw.js`;
  const scope = '/';

      navigator.serviceWorker
        .register(swUrl, { scope })
        .then((registration) => {
          console.log('✅ Service Worker registered successfully at scope:', registration.scope);

          // Check for updates
          registration.addEventListener('updatefound', () => {
            console.log('🔄 Service Worker update found');
          });
        })
        .catch((error) => {
          console.log('❌ Service Worker registration failed:', error);
          console.log('ℹ️ Tried URL:', swUrl, 'with scope:', scope);
        });
    } catch (error) {
      console.log('❌ Service Worker registration encountered an error:', error);
    }
  });
} else if (import.meta.env.DEV) {
  console.log('🔧 Service Worker disabled in development mode');
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <Provider store={store}>
        <PersistGate loading={<div>Loading...</div>} persistor={persistor}>
          <App />
          <ReactQueryDevtools initialIsOpen={false} />
        </PersistGate>
      </Provider>
    </QueryClientProvider>
  </StrictMode>,
)
