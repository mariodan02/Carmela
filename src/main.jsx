import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CareDataProvider } from './context/CareDataContext.jsx';
import { ProfileDataProvider } from './context/ProfileDataContext.jsx';
import { PercorsoProvider } from './context/PercorsoContext.jsx';
import './styles.css';
import './care.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <CareDataProvider>
        <ProfileDataProvider>
          <PercorsoProvider>
            <App />
          </PercorsoProvider>
        </ProfileDataProvider>
      </CareDataProvider>
    </AuthProvider>
  </React.StrictMode>,
);
