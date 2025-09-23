import React, { createContext, useContext, useEffect, useState } from 'react';
import { setupWorker } from 'msw';
import { handlers } from '../mocks/handlers';

const MSWContext = createContext();

export const useMSW = () => {
  const context = useContext(MSWContext);
  if (!context) {
    throw new Error('useMSW must be used within a MSWProvider');
  }
  return context;
};

export const MSWProvider = ({ children }) => {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const startWorker = async () => {
      if (process.env.NODE_ENV === 'development') {
        const worker = setupWorker(...handlers);
        await worker.start({
          serviceWorker: { url: '/mockServiceWorker.js' },
          onUnhandledRequest: 'bypass',
        });
        setIsReady(true);
      } else {
        setIsReady(true);
      }
    };

    startWorker();
  }, []);

  const value = {
    isReady
  };

  return (
    <MSWContext.Provider value={value}>
      {children}
    </MSWContext.Provider>
  );
};

