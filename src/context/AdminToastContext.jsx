import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { Notification } from "@/components";
import "./AdminToastContext.css";

const AdminToastContext = createContext(null);

export function AdminToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [dismissing, setDismissing] = useState(false);

  const showToast = useCallback((variant, message) => {
    setDismissing(false);
    setToast({ variant, message });
  }, []);

  useEffect(() => {
    if (!toast || dismissing) return;
    const timer = setTimeout(() => setDismissing(true), 4000);
    return () => clearTimeout(timer);
  }, [toast, dismissing]);

  useEffect(() => {
    if (!dismissing) return;
    const timer = setTimeout(() => {
      setToast(null);
      setDismissing(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [dismissing]);

  return (
    <AdminToastContext.Provider value={{ showToast }}>
      {toast && (
        <div className={`admin-toast${dismissing ? " dismissing" : ""}`}>
          <Notification variant={toast.variant}>{toast.message}</Notification>
        </div>
      )}
      {children}
    </AdminToastContext.Provider>
  );
}

export function useAdminToast() {
  const ctx = useContext(AdminToastContext);
  if (!ctx) throw new Error("useAdminToast must be used within AdminToastProvider");
  return ctx;
}
