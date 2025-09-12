import { createContext, useContext, useEffect, ReactNode } from "react";

interface RTLContextType {
  isRTL: boolean;
}

const RTLContext = createContext<RTLContextType | undefined>(undefined);

export const useRTL = () => {
  const context = useContext(RTLContext);
  if (context === undefined) {
    throw new Error("useRTL must be used within an RTLProvider");
  }
  return context;
};

interface RTLProviderProps {
  children: ReactNode;
}

export const RTLProvider = ({ children }: RTLProviderProps) => {
  const isRTL = true; // Arabic RTL layout

  useEffect(() => {
    // Set document direction and lang
    document.documentElement.dir = isRTL ? "rtl" : "ltr";
    document.documentElement.lang = isRTL ? "ar" : "en";
    
    // Add RTL class to body for styling
    if (isRTL) {
      document.body.classList.add("rtl");
    } else {
      document.body.classList.remove("rtl");
    }
  }, [isRTL]);

  const value = {
    isRTL,
  };

  return (
    <RTLContext.Provider value={value}>
      {children}
    </RTLContext.Provider>
  );
};
