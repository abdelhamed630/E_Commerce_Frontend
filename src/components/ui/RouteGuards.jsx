import { Navigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuthStore } from "../../store";
import { authAPI } from "../../services/api";

const Spinner = () => (
  <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"var(--c-bg)" }}>
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:16 }}>
      <div style={{ width:44, height:44, background:"var(--c-accent)", borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center", animation:"float 2s ease-in-out infinite", boxShadow:"0 8px 24px rgba(26,26,46,0.3)" }}>
        <span style={{ color:"white", fontFamily:"var(--f-serif)", fontSize:20 }}>L</span>
      </div>
      <div style={{ display:"flex", gap:5 }}>
        {[0,1,2].map(i=><div key={i} style={{ width:7, height:7, borderRadius:"50%", background:"var(--c-text3)", animation:`dotBlink 1.4s ease-in-out ${i*0.2}s infinite` }}/>)}
      </div>
    </div>
  </div>
);

function useEnsureProfile() {
  const { isAuthenticated, user, setUser } = useAuthStore();
  const [loading, setLoading] = useState(isAuthenticated && !user);
  useEffect(() => {
    if (isAuthenticated && !user) {
      authAPI.getProfile()
        .then(u => setUser(u))
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);
  return loading;
}

export function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuthStore();
  const location = useLocation();
  const loading = useEnsureProfile();
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace/>;
  if (loading) return <Spinner/>;
  return children;
}

export function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuthStore();
  const location = useLocation();
  const loading = useEnsureProfile();
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace/>;
  if (loading) return <Spinner/>;
  if (!isAdmin()) return <Navigate to="/" replace/>;
  return children;
}

export function SellerRoute({ children }) {
  const { isAuthenticated, isSeller, isAdmin } = useAuthStore();
  const location = useLocation();
  const loading = useEnsureProfile();
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace/>;
  if (loading) return <Spinner/>;
  if (!isSeller() && !isAdmin()) return <Navigate to="/" replace/>;
  return children;
}

export function GuestRoute({ children }) {
  const { isAuthenticated, isAdmin, isSeller } = useAuthStore();
  const loading = useEnsureProfile();
  if (!isAuthenticated) return children;
  if (loading) return <Spinner/>;
  if (isAdmin()) return <Navigate to="/admin" replace/>;
  if (isSeller()) return <Navigate to="/seller/dashboard" replace/>;
  return <Navigate to="/" replace/>;
}
