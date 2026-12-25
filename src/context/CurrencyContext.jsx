import React, { createContext, useContext, useEffect, useState } from 'react';

const CurrencyContext = createContext(null);
const RATE_URL = 'https://open.er-api.com/v6/latest/USD';

export function CurrencyProvider({ children }) {
  const [usdToLkr, setUsdToLkr] = useState(null);

  useEffect(() => {
    let active = true;

    const loadRate = async () => {
      try {
        const response = await fetch(RATE_URL);
        if (!response.ok) throw new Error('Exchange rate unavailable');

        const data = await response.json();
        const rate = Number(data?.rates?.LKR);

        if (active && data?.result === 'success' && rate > 0) {
          setUsdToLkr(rate);
        }
      } catch (error) {
        console.warn('Could not load USD/LKR exchange rate:', error);
      }
    };

    loadRate();
    const interval = setInterval(loadRate, 24 * 60 * 60 * 1000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const formatTourismPrice = (value) => {
    const amount = Number(value);

    if (!Number.isFinite(amount) || amount <= 0) return 'Free';

    const usd = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 2,
    }).format(amount);

    if (!usdToLkr) return usd;

    const lkr = new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      maximumFractionDigits: 2,
    }).format(amount * usdToLkr);

    return `${usd} · ${lkr}`;
  };

  return (
    <CurrencyContext.Provider value={{ usdToLkr, formatTourismPrice }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);

  if (!context) {
    throw new Error('useCurrency must be used inside CurrencyProvider');
  }

  return context;
}
