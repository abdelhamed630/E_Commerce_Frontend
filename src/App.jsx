import { BrowserRouter, Routes, Route, Navigate, Link, useLocation, useNavigate } from "react-router-dom";
import { Suspense, lazy, useEffect, useState } from "react";
import { LoginPage, RegisterPage, ForgotPasswordPage } from "./pages/auth/AuthPages";
import OTPPage from "./pages/auth/OTPPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";
import { ProtectedRoute, SellerRoute, AdminRoute, GuestRoute, ToastContainer } from "./components/ui/index.jsx";
import { useAuthStore, useCartStore } from "./store";

const SellerDashboard    = lazy(() => import("./pages/seller/SellerDashboard"));
const AdminDashboard     = lazy(() => import("./pages/admin/AdminDashboard"));
const SellerRequestPage  = lazy(() => import("./pages/seller/SellerRequestPage"));
const ShopPage           = lazy(() => import("./pages/shop/ShopPage"));
const ProductDetailPage  = lazy(() => import("./pages/shop/ProductDetailPage"));
const CartPage           = lazy(() => import("./pages/buyer/CartPage"));
const BuyerProfilePage   = lazy(() => import("./pages/buyer/BuyerProfilePage"));
const WishlistPage       = lazy(() => import("./pages/buyer/WishlistPage"));
const OrdersPage         = lazy(() => import("./pages/buyer/OrdersPage"));
const OrderDetailPage    = lazy(() => import("./pages/buyer/OrderDetailPage"));
const NotificationsPage  = lazy(() => import("./pages/buyer/NotificationsPage"));
const ChatPage           = lazy(() => import("./pages/chat/ChatPage"));

/* ── Page loader ── */
const Loader = () => (
  <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"var(--c-bg)" }}>
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:16 }}>
      <div style={{ width:44, height:44, background:"var(--c-accent)", borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center", animation:"float 2s ease-in-out infinite", boxShadow:"0 8px 24px rgba(26,26,46,0.3)" }}>
        <span style={{ color:"white", fontFamily:"var(--f-serif)", fontSize:20 }}>L</span>
      </div>
      <div style={{ display:"flex", gap:5 }}>
        {[0,1,2].map(i => <div key={i} style={{ width:7, height:7, borderRadius:"50%", background:"var(--c-text3)", animation:`dotBlink 1.4s ease-in-out ${i*0.2}s infinite` }}/>)}
      </div>
    </div>
  </div>
);

/* ── Navbar ── */
const Navbar = () => {
  const { isAuthenticated, user, isAdmin, isSeller, logout } = useAuthStore();
  const { count } = useCartStore();
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLink = (to, label) => (
    <Link to={to}
      style={{
        padding:"7px 14px", fontSize:".82rem",
        color: location.pathname === to ? "var(--c-text)" : "var(--c-text2)",
        textDecoration:"none", borderRadius:"var(--r)", transition:"all var(--t)",
        fontWeight: location.pathname === to ? 600 : 400,
        background: location.pathname === to ? "var(--c-bg2)" : "transparent",
      }}
      onMouseEnter={e => { if(location.pathname!==to) e.currentTarget.style.background="var(--c-bg2)"; }}
      onMouseLeave={e => { if(location.pathname!==to) e.currentTarget.style.background="transparent"; }}
    >{label}</Link>
  );

  return (
    <nav style={{
      background: scrolled ? "rgba(254,253,251,0.92)" : "var(--c-surface)",
      borderBottom:"1px solid var(--c-border)",
      padding:"0 28px", height:60,
      display:"flex", alignItems:"center", justifyContent:"space-between",
      position:"sticky", top:0, zIndex:900,
      boxShadow: scrolled ? "var(--sh-md)" : "var(--sh-xs)",
      backdropFilter: scrolled ? "blur(16px)" : "none",
      transition:"all 0.3s ease",
    }}>
      <Link to="/" style={{ display:"flex", alignItems:"center", gap:9, textDecoration:"none" }}>
        <div style={{ width:32, height:32, background:"var(--c-accent)", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 2px 8px rgba(26,26,46,0.3)", transition:"transform var(--t)" }}
          onMouseEnter={e=>e.currentTarget.style.transform="scale(1.08)"}
          onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}>
          <span style={{ color:"white", fontFamily:"var(--f-serif)", fontSize:15 }}>L</span>
        </div>
        <span style={{ fontFamily:"var(--f-serif)", fontSize:"1rem", color:"var(--c-text)", letterSpacing:".05em" }}>Luxe Market</span>
      </Link>

      <div style={{ display:"flex", alignItems:"center", gap:4 }}>
        {navLink("/shop", "Shop")}
        {isAuthenticated && (
          <>
            {/* Cart with badge */}
            <Link to="/cart" style={{ position:"relative", padding:"7px 14px", fontSize:".82rem", color:"var(--c-text2)", textDecoration:"none", borderRadius:"var(--r)", transition:"all var(--t)", display:"flex", alignItems:"center", gap:5 }}
              onMouseEnter={e=>e.currentTarget.style.background="var(--c-bg2)"}
              onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
              <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/>
              </svg>
              Cart
              {count > 0 && (
                <span style={{ position:"absolute", top:2, right:6, width:16, height:16, background:"var(--c-red)", color:"white", borderRadius:"50%", fontSize:".6rem", fontWeight:700, display:"flex", alignItems:"center", justifyContent:"center", animation:"scaleIn .3s ease" }}>
                  {count > 9 ? "9+" : count}
                </span>
              )}
            </Link>

            {/* Wishlist */}
            <Link to="/wishlist" style={{ padding:"7px 14px", fontSize:".82rem", color: location.pathname==="/wishlist" ? "var(--c-text)" : "var(--c-text2)", textDecoration:"none", borderRadius:"var(--r)", transition:"all var(--t)", display:"flex", alignItems:"center", gap:5, background: location.pathname==="/wishlist" ? "var(--c-bg2)" : "transparent" }}
              onMouseEnter={e=>{ if(location.pathname!=="/wishlist") e.currentTarget.style.background="var(--c-bg2)"; }}
              onMouseLeave={e=>{ if(location.pathname!=="/wishlist") e.currentTarget.style.background="transparent"; }}>
              <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
              Wishlist
            </Link>

            {/* Notifications */}
            <Link to="/notifications" style={{ padding:"7px 14px", fontSize:".82rem", color: location.pathname==="/notifications" ? "var(--c-text)" : "var(--c-text2)", textDecoration:"none", borderRadius:"var(--r)", transition:"all var(--t)", display:"flex", alignItems:"center", gap:5, background: location.pathname==="/notifications" ? "var(--c-bg2)" : "transparent" }}
              onMouseEnter={e=>{ if(location.pathname!=="/notifications") e.currentTarget.style.background="var(--c-bg2)"; }}
              onMouseLeave={e=>{ if(location.pathname!=="/notifications") e.currentTarget.style.background="transparent"; }}>
              <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
              </svg>
              Notifications
            </Link>

            {/* Chat */}
            <Link to="/chat" style={{ padding:"7px 14px", fontSize:".82rem", color: location.pathname.startsWith("/chat") ? "var(--c-text)" : "var(--c-text2)", textDecoration:"none", borderRadius:"var(--r)", transition:"all var(--t)", display:"flex", alignItems:"center", gap:5, background: location.pathname.startsWith("/chat") ? "var(--c-bg2)" : "transparent" }}
              onMouseEnter={e=>{ if(!location.pathname.startsWith("/chat")) e.currentTarget.style.background="var(--c-bg2)"; }}
              onMouseLeave={e=>{ if(!location.pathname.startsWith("/chat")) e.currentTarget.style.background="transparent"; }}>
              <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
              Chat
            </Link>

            {isAdmin()  && navLink("/admin",            "Admin")}
            {isSeller() && navLink("/seller/dashboard", "Dashboard")}

            {/* Avatar */}
            <Link to="/profile" style={{ display:"flex", alignItems:"center", gap:7, padding:"5px 10px 5px 5px", background:"var(--c-bg2)", borderRadius:20, textDecoration:"none", fontSize:".82rem", color:"var(--c-text)", marginLeft:4, border:"1px solid var(--c-border)", transition:"all var(--t)" }}
              onMouseEnter={e=>{e.currentTarget.style.background="var(--c-bg3)";e.currentTarget.style.transform="translateY(-1px)"}}
              onMouseLeave={e=>{e.currentTarget.style.background="var(--c-bg2)";e.currentTarget.style.transform="translateY(0)"}}>
              <div style={{ width:26, height:26, borderRadius:"50%", background:"linear-gradient(135deg,var(--c-accent),#4a4a8a)", display:"flex", alignItems:"center", justifyContent:"center", color:"white", fontSize:".72rem", fontWeight:700, boxShadow:"0 2px 6px rgba(26,26,46,0.25)" }}>
                {(user?.full_name||user?.email||"U")[0].toUpperCase()}
              </div>
              <span style={{ maxWidth:80, overflow:"hidden", whiteSpace:"nowrap", textOverflow:"ellipsis" }}>
                {user?.full_name?.split(" ")[0] || "Profile"}
              </span>
            </Link>
          </>
        )}
        {!isAuthenticated && (
          <>
            <Link to="/login" style={{ padding:"7px 14px", fontSize:".82rem", color:"var(--c-text2)", textDecoration:"none", borderRadius:"var(--r)", transition:"all var(--t)" }}
              onMouseEnter={e=>e.currentTarget.style.color="var(--c-text)"}
              onMouseLeave={e=>e.currentTarget.style.color="var(--c-text2)"}>Sign In</Link>
            <Link to="/register" className="btn btn-primary" style={{ padding:"7px 18px", fontSize:".82rem" }}>Register</Link>
          </>
        )}
      </div>
    </nav>
  );
};

/* ── Hero section ── */
const Hero = () => {
  const { isAuthenticated, user } = useAuthStore();
  return (
    <div style={{ background:"var(--c-accent)", padding:"96px 24px 80px", textAlign:"center", position:"relative", overflow:"hidden" }}>
      {/* Animated bg blobs */}
      {[["-15%","60%",600,"rgba(255,255,255,0.025)"],["-10%","-8%",400,"rgba(184,134,11,0.06)"],["70%","80%",500,"rgba(255,255,255,0.02)"]].map(([t,l,s,bg],i)=>(
        <div key={i} style={{ position:"absolute", top:t, left:l, width:s, height:s, borderRadius:"50%", background:bg, animation:`float ${3.5+i*0.8}s ease-in-out ${i*0.4}s infinite`, pointerEvents:"none" }}/>
      ))}
      {/* Grid texture */}
      <div style={{ position:"absolute", inset:0, backgroundImage:"radial-gradient(circle, rgba(255,255,255,0.04) 1px, transparent 1px)", backgroundSize:"36px 36px", pointerEvents:"none" }}/>

      <div className="anim-fade-up" style={{ maxWidth:660, margin:"0 auto", position:"relative", zIndex:1 }}>
        <div style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"5px 14px 5px 5px", background:"rgba(255,255,255,0.1)", borderRadius:20, border:"1px solid rgba(255,255,255,0.15)", marginBottom:28, backdropFilter:"blur(8px)" }}>
          <span style={{ background:"var(--c-gold)", color:"white", fontSize:".65rem", fontWeight:700, padding:"2px 8px", borderRadius:12, letterSpacing:".06em" }}>NEW</span>
          <span style={{ color:"rgba(255,255,255,0.75)", fontSize:".75rem" }}>Premium collections just arrived</span>
        </div>

        <div style={{ width:64, height:64, background:"rgba(255,255,255,0.1)", borderRadius:16, display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 28px", border:"1px solid rgba(255,255,255,0.18)", animation:"float 3.5s ease-in-out infinite", boxShadow:"0 8px 32px rgba(0,0,0,0.2)" }}>
          <span style={{ color:"white", fontFamily:"var(--f-serif)", fontSize:28 }}>L</span>
        </div>

        <h1 className="anim-fade-up d2" style={{ fontFamily:"var(--f-serif)", color:"white", fontSize:"clamp(2.2rem,5vw,3.4rem)", fontWeight:400, lineHeight:1.15, marginBottom:18 }}>
          Discover Premium<br/>
          <em style={{ fontStyle:"italic", color:"rgba(255,255,255,0.75)" }}>Fashion & Lifestyle</em>
        </h1>

        <p className="anim-fade-up d3" style={{ color:"rgba(255,255,255,0.6)", fontSize:"1rem", lineHeight:1.85, marginBottom:36, maxWidth:480, margin:"0 auto 36px" }}>
          Curated collections from verified sellers. Authentic products, exceptional quality, delivered to your door.
        </p>

        {isAuthenticated ? (
          <div className="anim-fade-up d4" style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:16 }}>
            <p style={{ color:"rgba(255,255,255,0.65)", fontSize:".9rem" }}>
              Welcome back, <strong style={{ color:"white" }}>{user?.full_name || user?.email} 👋</strong>
            </p>
            <div style={{ display:"flex", gap:12, flexWrap:"wrap", justifyContent:"center" }}>
              <Link to="/shop" style={{ padding:"13px 32px", background:"white", color:"var(--c-accent)", borderRadius:"var(--r-lg)", fontSize:".9rem", fontWeight:700, textDecoration:"none", boxShadow:"0 4px 16px rgba(0,0,0,0.2)", transition:"all var(--t)" }}
                onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.boxShadow="0 8px 24px rgba(0,0,0,0.25)"}}
                onMouseLeave={e=>{e.currentTarget.style.transform="translateY(0)";e.currentTarget.style.boxShadow="0 4px 16px rgba(0,0,0,0.2)"}}>
                Browse Shop →
              </Link>
              <Link to="/profile" style={{ padding:"13px 28px", background:"rgba(255,255,255,0.12)", color:"rgba(255,255,255,0.9)", border:"1px solid rgba(255,255,255,0.25)", borderRadius:"var(--r-lg)", fontSize:".9rem", fontWeight:500, textDecoration:"none", backdropFilter:"blur(8px)", transition:"all var(--t)" }}
                onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.18)"}
                onMouseLeave={e=>e.currentTarget.style.background="rgba(255,255,255,0.12)"}>
                My Account
              </Link>
            </div>
          </div>
        ) : (
          <div className="anim-fade-up d4" style={{ display:"flex", gap:12, justifyContent:"center", flexWrap:"wrap" }}>
            <Link to="/shop" style={{ padding:"13px 32px", background:"white", color:"var(--c-accent)", borderRadius:"var(--r-lg)", fontSize:".9rem", fontWeight:700, textDecoration:"none", boxShadow:"0 4px 16px rgba(0,0,0,0.2)", transition:"all var(--t)" }}
              onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.boxShadow="0 8px 24px rgba(0,0,0,0.25)"}}
              onMouseLeave={e=>{e.currentTarget.style.transform="translateY(0)";e.currentTarget.style.boxShadow="0 4px 16px rgba(0,0,0,0.2)"}}>
              Browse Shop →
            </Link>
            <Link to="/register" style={{ padding:"13px 28px", background:"rgba(255,255,255,0.12)", color:"rgba(255,255,255,0.9)", border:"1px solid rgba(255,255,255,0.28)", borderRadius:"var(--r-lg)", fontSize:".9rem", fontWeight:500, textDecoration:"none", backdropFilter:"blur(8px)", transition:"all var(--t)" }}
              onMouseEnter={e=>e.currentTarget.style.background="rgba(255,255,255,0.2)"}
              onMouseLeave={e=>e.currentTarget.style.background="rgba(255,255,255,0.12)"}>
              Create Account
            </Link>
          </div>
        )}
      </div>

      {/* Bottom wave */}
      <div style={{ position:"absolute", bottom:-1, left:0, right:0 }}>
        <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display:"block", width:"100%" }}>
          <path d="M0 60L1440 60L1440 20C1200 50 960 60 720 50C480 40 240 10 0 20Z" fill="var(--c-bg)"/>
        </svg>
      </div>
    </div>
  );
};

/* ── Features strip ── */
const Features = () => (
  <div style={{ maxWidth:1100, margin:"0 auto", padding:"56px 24px" }}>
    <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))", gap:20 }}>
      {[
        { icon:"🚚", title:"Free Shipping",    desc:"On orders over 500 EGP",          color:"var(--c-blue)" },
        { icon:"🔒", title:"Secure Payment",   desc:"100% protected transactions",      color:"var(--c-green)" },
        { icon:"↩️", title:"Easy Returns",     desc:"14-day hassle-free returns",       color:"var(--c-amber)" },
        { icon:"⭐", title:"Verified Sellers", desc:"Every seller is vetted & trusted", color:"var(--c-gold)" },
      ].map((f,i) => (
        <div key={i} className="anim-fade-up hover-lift" style={{ animationDelay:`${i*0.1}s`, background:"var(--c-surface)", borderRadius:"var(--r-xl)", padding:"28px 24px", textAlign:"center", boxShadow:"var(--sh-sm)", border:"1px solid var(--c-border)", cursor:"default" }}>
          <div style={{ fontSize:"2rem", marginBottom:12, display:"inline-block", animation:`bounce 2s ease-in-out ${i*0.3}s infinite` }}>{f.icon}</div>
          <h3 style={{ fontSize:".95rem", fontWeight:600, marginBottom:5, color:"var(--c-text)" }}>{f.title}</h3>
          <p style={{ fontSize:".8rem", color:"var(--c-text2)", lineHeight:1.5 }}>{f.desc}</p>
        </div>
      ))}
    </div>
  </div>
);

/* ── Stats section ── */
const Stats = () => (
  <div style={{ background:"var(--c-accent)", padding:"48px 24px", margin:"0" }}>
    <div style={{ maxWidth:900, margin:"0 auto", display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))", gap:0 }}>
      {[
        { val:"10K+", label:"Happy Customers" },
        { val:"500+", label:"Verified Sellers" },
        { val:"50K+", label:"Products Listed" },
        { val:"99%",  label:"Satisfaction Rate" },
      ].map((s,i) => (
        <div key={i} className="anim-fade-up" style={{ animationDelay:`${i*0.12}s`, textAlign:"center", padding:"20px", borderRight: i < 3 ? "1px solid rgba(255,255,255,0.1)" : "none" }}>
          <div style={{ fontFamily:"var(--f-serif)", fontSize:"2.2rem", color:"white", fontWeight:400, marginBottom:4 }}>{s.val}</div>
          <div style={{ fontSize:".78rem", color:"rgba(255,255,255,0.55)", letterSpacing:".04em" }}>{s.label}</div>
        </div>
      ))}
    </div>
  </div>
);

/* ── Home ── */
const Home = () => (
  <div style={{ minHeight:"calc(100vh - 60px)", background:"var(--c-bg)" }}>
    <Hero/>
    <Features/>
    <Stats/>
    <div style={{ padding:"32px 24px", textAlign:"center" }}>
      <Link to="/shop" className="btn btn-primary" style={{ padding:"14px 36px", fontSize:".95rem", boxShadow:"var(--sh-md)" }}>
        Explore All Products →
      </Link>
    </div>
  </div>
);

/* ── Auth logout listener (listens for auth:logout event fired by api interceptor) ── */
const AuthLogoutListener = () => {
  const navigate = useNavigate();
  const { logout } = useAuthStore();
  useEffect(() => {
    const handle = () => {
      logout();
      navigate("/login", { replace: true });
    };
    window.addEventListener("auth:logout", handle);
    return () => window.removeEventListener("auth:logout", handle);
  }, [navigate, logout]);
  return null;
};

/* ── App ── */
export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition:true, v7_relativeSplatPath:true }}>
      <AuthLogoutListener/>
      <Suspense fallback={<Loader/>}>
        <Routes>
          {/* Public */}
          <Route path="/"              element={<><Navbar/><Home/></>}/>
          <Route path="/shop"          element={<><Navbar/><ShopPage/></>}/>
          <Route path="/product/:slug" element={<><Navbar/><ProductDetailPage/></>}/>

          {/* Auth — guests only */}
          <Route path="/login"           element={<GuestRoute><LoginPage/></GuestRoute>}/>
          <Route path="/register"        element={<GuestRoute><RegisterPage/></GuestRoute>}/>
          <Route path="/verify-otp"      element={<OTPPage/>}/>
          <Route path="/forgot-password" element={<ForgotPasswordPage/>}/>
          <Route path="/reset-password"  element={<ResetPasswordPage/>}/>

          {/* Buyer — protected */}
          <Route path="/cart"          element={<ProtectedRoute><Navbar/><CartPage/></ProtectedRoute>}/>
          <Route path="/profile"       element={<ProtectedRoute><Navbar/><BuyerProfilePage/></ProtectedRoute>}/>
          <Route path="/profile/addresses" element={<ProtectedRoute><Navbar/><BuyerProfilePage/></ProtectedRoute>}/>
          <Route path="/wishlist"      element={<ProtectedRoute><Navbar/><WishlistPage/></ProtectedRoute>}/>
          <Route path="/orders"        element={<ProtectedRoute><Navbar/><OrdersPage/></ProtectedRoute>}/>
          <Route path="/orders/:orderNumber" element={<ProtectedRoute><Navbar/><OrderDetailPage/></ProtectedRoute>}/>
          <Route path="/notifications" element={<ProtectedRoute><Navbar/><NotificationsPage/></ProtectedRoute>}/>
          <Route path="/chat"          element={<ProtectedRoute><Navbar/><ChatPage/></ProtectedRoute>}/>
          <Route path="/chat/:id"      element={<ProtectedRoute><Navbar/><ChatPage/></ProtectedRoute>}/>
          <Route path="/become-seller" element={<ProtectedRoute><Navbar/><SellerRequestPage/></ProtectedRoute>}/>

          {/* Seller */}
          <Route path="/seller/dashboard" element={<SellerRoute><SellerDashboard/></SellerRoute>}/>
          <Route path="/seller/*"         element={<SellerRoute><SellerDashboard/></SellerRoute>}/>

          {/* Admin */}
          <Route path="/admin"   element={<AdminRoute><AdminDashboard/></AdminRoute>}/>
          <Route path="/admin/*" element={<AdminRoute><AdminDashboard/></AdminRoute>}/>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace/>}/>
        </Routes>
      </Suspense>
      <ToastContainer/>
    </BrowserRouter>
  );
}
