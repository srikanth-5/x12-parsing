import { createContext, useContext, useState, useEffect } from "react";

const AppContext = createContext();
export const useApp = () => useContext(AppContext);

// ✔ We now store ID instead of name (stable forever)
export const AppProvider = ({ children }) => {
  const getInitialPartner = () => {
    return localStorage.getItem("selectedPartnerId") || "";
  };

  const [selectedPartner, setSelectedPartner] = useState(getInitialPartner);

  const updatePartner = (partnerId) => {
    setSelectedPartner(partnerId);
    if (partnerId) {
      localStorage.setItem("selectedPartnerId", partnerId);
    } else {
      localStorage.removeItem("selectedPartnerId");
    }
    window.dispatchEvent(new Event("partner-updated"));
  };

  // Restore persisted state on load
  useEffect(() => {
    const saved = localStorage.getItem("selectedPartnerId");
    if (saved && saved !== selectedPartner) {
      setSelectedPartner(saved);
    }
  }, []);

  // Sync across tabs OR UI auto refresh
  useEffect(() => {
    const sync = () => {
      const saved = localStorage.getItem("selectedPartnerId");
      if (saved !== selectedPartner) setSelectedPartner(saved);
    };

    window.addEventListener("storage", sync);
    window.addEventListener("partner-updated", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("partner-updated", sync);
    };
  }, [selectedPartner]);

  return (
    <AppContext.Provider value={{ selectedPartner, updatePartner }}>
      {children}
    </AppContext.Provider>
  );
};
