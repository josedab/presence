import React from 'react';
import ReactDOM from 'react-dom/client';
import { PresenceProvider } from '@presence/react';
import App from './App';
import './index.css';

// Get server URL from environment or use default
const SERVER_URL = 'ws://localhost:3001';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PresenceProvider
      serverUrl={SERVER_URL}
      token="demo-token"
    >
      <App />
    </PresenceProvider>
  </React.StrictMode>
);
