"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface A11yContextValue {
  largeText: boolean;
  highContrast: boolean;
  toggleLargeText: () => void;
  toggleHighContrast: () => void;
}

const A11yContext = createContext<A11yContextValue>({
  largeText: false,
  highContrast: false,
  toggleLargeText: () => undefined,
  toggleHighContrast: () => undefined,
});

export function useA11y(): A11yContextValue {
  return useContext(A11yContext);
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);

  useEffect(() => {
    try {
      const savedLarge = window.localStorage.getItem("medsafe_a11y_large") === "1";
      const savedContrast = window.localStorage.getItem("medsafe_a11y_contrast") === "1";
      setLargeText(savedLarge);
      setHighContrast(savedContrast);
    } catch {
      // ignore storage errors
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("a11y-large", largeText);
    try {
      window.localStorage.setItem("medsafe_a11y_large", largeText ? "1" : "0");
    } catch {
      // ignore
    }
  }, [largeText]);

  useEffect(() => {
    document.documentElement.classList.toggle("a11y-contrast", highContrast);
    try {
      window.localStorage.setItem("medsafe_a11y_contrast", highContrast ? "1" : "0");
    } catch {
      // ignore
    }
  }, [highContrast]);

  return (
    <A11yContext.Provider
      value={{
        largeText,
        highContrast,
        toggleLargeText: () => setLargeText((v) => !v),
        toggleHighContrast: () => setHighContrast((v) => !v),
      }}
    >
      {children}
    </A11yContext.Provider>
  );
}
