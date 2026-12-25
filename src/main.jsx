import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { ChatProvider } from './context/ChatContext';
import { NotificationProvider } from './context/NotificationContext';
import { StaysProvider } from './context/StaysContext';
import { GlobalDataProvider } from './context/GlobalDataContext';
import { CurrencyProvider } from './context/CurrencyContext';
import './index.css';

/**
 * Application entry point.
 * Wraps the app with:
 * - BrowserRouter for client-side routing
 * - AuthProvider for authentication state
 * - ChatProvider for global chatbot state
 * - StaysProvider for shared stays & dining data
 * - GlobalDataProvider for other entities (Destinations, Campaigns, etc)
 */
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <NotificationProvider>
          <ChatProvider>
          <StaysProvider>
            <CurrencyProvider>
              <GlobalDataProvider>
                <App />
              </GlobalDataProvider>
            </CurrencyProvider>
          </StaysProvider>
          </ChatProvider>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);


