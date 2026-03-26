import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Notification } from "../Notification";
import "./LocationToast.css";

export function LocationToast() {
  const location = useLocation();
  const navigate = useNavigate();
  const [toast, setToast] = React.useState(null);
  const [dismissing, setDismissing] = React.useState(false);

  React.useEffect(() => {
    const t = location.state?.toast;
    if (t) {
      setToast(t);
      setDismissing(false);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state?.toast]);

  React.useEffect(() => {
    if (!toast || dismissing) return;
    const timer = setTimeout(() => setDismissing(true), 2000);
    return () => clearTimeout(timer);
  }, [toast, dismissing]);

  React.useEffect(() => {
    if (!dismissing) return;
    const timer = setTimeout(() => {
      setToast(null);
      setDismissing(false);
    }, 350);
    return () => clearTimeout(timer);
  }, [dismissing]);

  if (!toast) return null;

  return (
    <div className={`location-toast${dismissing ? " dismissing" : ""}`}>
      <Notification variant={toast.variant}>{toast.message}</Notification>
    </div>
  );
}
