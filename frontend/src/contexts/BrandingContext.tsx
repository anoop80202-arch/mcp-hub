import React, { createContext, useContext, useEffect, useState } from 'react';
import { getPublicConfig } from '../services/configService';

interface BrandingContextValue {
  dashboardName: string;
  dashboardTitle: string;
  setDashboardName: (name: string) => void;
}

export const PRODUCT_NAME = 'ELIX MCP Hub';

const BrandingContext = createContext<BrandingContextValue | null>(null);

export const BrandingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dashboardName, setDashboardName] = useState('');
  const dashboardTitle = dashboardName || PRODUCT_NAME;

  useEffect(() => {
    let active = true;
    void getPublicConfig().then((config) => {
      if (active) setDashboardName(config.dashboardName?.trim() || '');
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.title = dashboardTitle;
  }, [dashboardTitle]);

  return (
    <BrandingContext.Provider value={{ dashboardName, dashboardTitle, setDashboardName }}>
      {children}
    </BrandingContext.Provider>
  );
};

export const useBranding = () => {
  const context = useContext(BrandingContext);
  if (!context) throw new Error('useBranding must be used within a BrandingProvider');
  return context;
};
