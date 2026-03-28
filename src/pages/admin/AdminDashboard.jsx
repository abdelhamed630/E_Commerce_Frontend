import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore, useUIStore } from "../../store";
import api from "../../services/api";

/* ── Mini SVG icon ── */
const I = ({ d, s = 16, c = "currentColor", sw = 1.6, fill = "none" }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={fill} stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    {[].concat(d).map((p, i) => <path key={i} d={p} />)}
  </svg>
);

const Badge = ({ status, custom }) => {
  const map = {
    active:    { bg: "var(--c-green-bg)",   c: "var(--c-green)" },
    inactive:  { bg: "var(--c-red-bg)",     c: "var(--c-red)" },
    pending:   { bg: "var(--c-amber-bg)",   c: "var(--c-amber)" },
    approved:  { bg: "var(--c-green-bg)",   c: "var(--c-green)" },
    rejected:  { bg: "var(--c-red-bg)",     c: "var(--c-red)" },
    suspended: { bg: "var(--c-red-bg)",     c: "var(--c-red)" },
    delivered: { bg: "var(--c-green-bg)",   c: "var(--c-green)" },
    shipped:   { bg: "var(--c-blue-bg)",    c: "var(--c-blue)" },
    confirmed: { bg: "var(--c-blue-bg)",    c: "var(--c-blue)" },
    cancelled: { bg: "var(--c-red-bg)",     c: "var(--c-red)" },
    processing:{ bg: "var(--c-purple-bg)",  c: "var(--c-purple)" },
    buyer:     { bg: "var(--c-blue-bg)",    c: "var(--c-blue)" },
    seller:    { bg: "var(--c-gold-bg)",    c: "var(--c-gold)" },
    admin:     { bg: "var(--c-purple-bg)",  c: "var(--c-purple)" },
  };
  const cfg = custom || map[status?.toLowerCase()] || { bg: "var(--c-bg2)", c: "var(--c-text2)" };
  return (
    <span style={{ background: cfg.bg, color: cfg.c, fontSize: ".68rem", fontWeight: 700, padding: "3px 9px", borderRadius: "var(--r)", letterSpacing: ".04em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
      {status}
    </span>
  );
};

const StatCard = ({ icon, label, value, sub, color, trend }) => (
  <div style={{ background: "var(--c-surface)", borderRadius: "var(--r-xl)", padding: "22px 24px", boxShadow: "var(--sh-sm)", position: "relative", overflow: "hidden" }}>
    <div style={{ position: "absolute", top: -16, right: -16, width: 72, height: 72, borderRadius: "50%", background: `${color}18`, transition: "all 0.3s" }} />
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
      <div>
        <p style={{ fontSize: ".72rem", color: "var(--c-text3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 6 }}>{label}</p>
        <p style={{ fontSize: "1.7rem", fontWeight: 700, color: "var(--c-text)", lineHeight: 1, marginBottom: 4 }}>{value}</p>
        {sub && <p style={{ fontSize: ".75rem", color: trend === "up" ? "var(--c-green)" : trend === "down" ? "var(--c-red)" : "var(--c-text3)" }}>{sub}</p>}
      </div>
      <div style={{ width: 42, height: 42, borderRadius: "var(--r-lg)", background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <I d={icon} s={20} c={color} />
      </div>
    </div>
  </div>
);

const ConfirmModal = ({ title, message, onConfirm, onCancel }) => (
  <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2000, backdropFilter: "blur(4px)" }}>
    <div className="anim-scale-in" style={{ background: "var(--c-surface)", borderRadius: "var(--r-xl)", padding: 28, width: "100%", maxWidth: 400, boxShadow: "var(--sh-xl)" }}>
      <h3 style={{ fontFamily: "var(--f-serif)", fontSize: "1.1rem", marginBottom: 8 }}>{title}</h3>
      <p style={{ color: "var(--c-text2)", fontSize: ".85rem", marginBottom: 24 }}>{message}</p>
      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={onConfirm} className="btn btn-primary" style={{ flex: 1 }}>Confirm</button>
        <button onClick={onCancel} className="btn btn-secondary" style={{ flex: 1 }}>Cancel</button>
      </div>
    </div>
  </div>
);

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, logout } = useAuthStore();
  const { showToast } = useUIStore();

  const [section, setSection] = useState("dashboard");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [sellerRequests, setSellerRequests] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState({});
  const [search, setSearch] = useState("");
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    if (!isAuthenticated || !isAdmin()) { navigate("/login"); return; }
    fetchStats();
    fetchSellerRequests();
  }, []);

  useEffect(() => {
    if (section === "users") fetchUsers();
    if (section === "products") fetchProducts();
    if (section === "orders") fetchOrders();
    if (section === "sellers") fetchSellerRequests();
  }, [section]);

  const fetchStats = async () => {
    try {
      // Fetch multiple sources for real stats
      const [usersData, ordersData, productsData, sellerData] = await Promise.allSettled([
        api.get("/accounts/admin/users/").then(r => r.data),
        api.get("/orders/admin/").then(r => r.data),
        api.get("/products/").then(r => r.data),
        api.get("/accounts/admin/seller-requests/").then(r => r.data),
      ]);
      setStats({
        totalUsers: usersData.value?.count || usersData.value?.length || 0,
        totalOrders: ordersData.value?.count || ordersData.value?.length || 0,
        totalProducts: productsData.value?.count || productsData.value?.length || 0,
        pendingSellers: (sellerData.value?.results || sellerData.value || []).filter(r => r.status === "pending").length,
        revenue: ordersData.value?.results?.reduce((s, o) => s + Number(o.total_price || o.total || 0), 0) || 0,
      });
    } catch {}
  };

  const fetchUsers = async () => {
    setLoading(p => ({ ...p, users: true }));
    try {
      const data = await api.get("/accounts/admin/users/", { params: { search } }).then(r => r.data);
      setUsers(data.results || data);
    } catch { showToast("Failed to load users", "error"); }
    setLoading(p => ({ ...p, users: false }));
  };

  const fetchSellerRequests = async () => {
    setLoading(p => ({ ...p, sellers: true }));
    try {
      const data = await api.get("/accounts/admin/seller-requests/").then(r => r.data);
      setSellerRequests(data.results || data);
    } catch {}
    setLoading(p => ({ ...p, sellers: false }));
  };

  const fetchProducts = async () => {
    setLoading(p => ({ ...p, products: true }));
    try {
      const data = await api.get("/products/", { params: { search, page_size: 100 } }).then(r => r.data);
      setProducts(data.results || data);
    } catch {}
    setLoading(p => ({ ...p, products: false }));
  };

  const fetchOrders = async () => {
    setLoading(p => ({ ...p, orders: true }));
    try {
      const data = await api.get("/orders/admin/").then(r => r.data);
      setOrders(data.results || data);
    } catch {}
    setLoading(p => ({ ...p, orders: false }));
  };

  const handleSellerReview = async (id, status, notes = "") => {
    try {
      await api.patch(`/accounts/admin/seller-requests/${id}/`, { status, admin_notes: notes });
      fetchSellerRequests();
      fetchStats();
      showToast(`Request ${status}!`, status === "approved" ? "success" : "info");
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed", "error");
    }
  };

  const handleToggleUser = async (id, currentActive) => {
    try {
      await api.patch(`/accounts/admin/users/${id}/`, { is_active: !currentActive });
      fetchUsers();
      showToast(`User ${!currentActive ? "activated" : "deactivated"}`, "success");
    } catch { showToast("Failed", "error"); }
  };

  const handleToggleProduct = async (id, currentActive) => {
    try {
      // Product toggle not available via admin API - skip
          showToast("Product management coming soon", "info"); return;
      fetchProducts();
      showToast(`Product ${!currentActive ? "activated" : "deactivated"}`, "success");
    } catch {}
  };

  const navItems = [
    { id: "dashboard", icon: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z", label: "Dashboard" },
    { id: "users",     icon: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75", label: "Users" },
    { id: "sellers",   icon: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10", label: "Sellers", badge: sellerRequests.filter(r => r.status === "pending").length },
    { id: "products",  icon: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z", label: "Products" },
    { id: "orders",    icon: "M9 11l3 3L22 4 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11", label: "Orders" },
  ];

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--c-bg)" }}>
      {confirm && <ConfirmModal {...confirm} onCancel={() => setConfirm(null)} />}

      {/* Sidebar */}
      <aside style={{ width: 224, background: "var(--c-accent)", display: "flex", flexDirection: "column", position: "fixed", height: "100vh", zIndex: 100 }}>
        <div style={{ padding: "24px 20px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: "var(--r)", background: "rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid rgba(255,255,255,0.15)" }}>
              <span style={{ color: "white", fontFamily: "var(--f-serif)", fontSize: 15 }}>L</span>
            </div>
            <div>
              <p style={{ color: "white", fontSize: ".82rem", fontWeight: 600 }}>Luxe Market</p>
              <p style={{ color: "rgba(255,255,255,0.4)", fontSize: ".68rem" }}>Admin Panel</p>
            </div>
          </div>
        </div>
        <nav style={{ flex: 1, padding: "16px 10px" }}>
          {navItems.map(item => (
            <button key={item.id} onClick={() => setSection(item.id)}
              style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "10px 12px", borderRadius: "var(--r)", background: section === item.id ? "rgba(255,255,255,0.12)" : "transparent", border: "none", color: section === item.id ? "white" : "rgba(255,255,255,0.55)", cursor: "pointer", fontSize: ".82rem", fontWeight: section === item.id ? 500 : 400, transition: "all var(--t)", marginBottom: 2, textAlign: "left", position: "relative" }}>
              <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                {item.icon.split(" M").map((seg, i) => <path key={i} d={i === 0 ? seg : "M" + seg} />)}
              </svg>
              {item.label}
              {item.badge > 0 && (
                <span style={{ marginLeft: "auto", background: "var(--c-gold)", color: "white", width: 18, height: 18, borderRadius: "50%", fontSize: ".65rem", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div style={{ padding: "16px 10px", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          <button onClick={logout}
            style={{ display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "10px 12px", borderRadius: "var(--r)", background: "transparent", border: "none", color: "rgba(255,255,255,0.5)", cursor: "pointer", fontSize: ".82rem", transition: "all var(--t)" }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.08)"; e.currentTarget.style.color = "white"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "rgba(255,255,255,0.5)"; }}>
            <I d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9" s={15} c="currentColor" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{ marginLeft: 224, flex: 1, padding: "32px 32px", minWidth: 0 }}>

        {/* Dashboard Overview */}
        {section === "dashboard" && (
          <div className="anim-fade-in">
            <div style={{ marginBottom: 28 }}>
              <h1 style={{ fontFamily: "var(--f-serif)", fontSize: "1.8rem", fontWeight: 400 }}>Dashboard</h1>
              <p style={{ color: "var(--c-text3)", fontSize: ".82rem" }}>Welcome back, Admin</p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16, marginBottom: 32 }}>
              <StatCard icon="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" label="Total Users" value={stats?.totalUsers ?? "—"} color="var(--c-blue)" />
              <StatCard icon="M12 1v22 M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" label="Total Revenue" value={stats?.revenue ? `${Number(stats.revenue).toLocaleString()} EGP` : "—"} color="var(--c-green)" />
              <StatCard icon="M9 11l3 3L22 4 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" label="Total Orders" value={stats?.totalOrders ?? "—"} color="var(--c-purple)" />
              <StatCard icon="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" label="Products" value={stats?.totalProducts ?? "—"} color="var(--c-amber)" />
            </div>
            {/* Pending Seller Requests */}
            {sellerRequests.filter(r => r.status === "pending").length > 0 && (
              <div style={{ background: "var(--c-amber-bg)", border: "1px solid rgba(146,64,14,0.2)", borderRadius: "var(--r-lg)", padding: "16px 20px", marginBottom: 28, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ fontSize: "1.5rem" }}>⏳</div>
                  <div>
                    <p style={{ fontSize: ".9rem", fontWeight: 600, color: "var(--c-amber)" }}>
                      {sellerRequests.filter(r => r.status === "pending").length} Pending Seller Requests
                    </p>
                    <p style={{ fontSize: ".78rem", color: "var(--c-text2)" }}>Review and approve or reject seller applications</p>
                  </div>
                </div>
                <button onClick={() => setSection("sellers")} className="btn btn-primary" style={{ padding: "9px 18px", fontSize: ".82rem" }}>
                  Review Now →
                </button>
              </div>
            )}
            {/* Quick actions */}
            <h3 style={{ fontSize: ".875rem", fontWeight: 600, marginBottom: 14 }}>Quick Actions</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 12 }}>
              {[
                { label: "Manage Users", icon: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", section: "users", color: "var(--c-blue)" },
                { label: "Seller Requests", icon: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", section: "sellers", color: "var(--c-gold)" },
                { label: "All Products", icon: "M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z", section: "products", color: "var(--c-amber)" },
                { label: "All Orders", icon: "M9 11l3 3L22 4", section: "orders", color: "var(--c-green)" },
              ].map(a => (
                <button key={a.section} onClick={() => setSection(a.section)}
                  style={{ padding: "18px 16px", background: "var(--c-surface)", border: "1px solid var(--c-border)", borderRadius: "var(--r-lg)", cursor: "pointer", textAlign: "left", display: "flex", gap: 12, alignItems: "center", transition: "all var(--t)", boxShadow: "var(--sh-sm)" }}
                  onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"}
                  onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}>
                  <div style={{ width: 36, height: 36, borderRadius: "var(--r)", background: `${a.color}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <I d={a.icon} s={18} c={a.color} />
                  </div>
                  <span style={{ fontSize: ".82rem", fontWeight: 500 }}>{a.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Users Management */}
        {section === "users" && (
          <div className="anim-fade-in">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div>
                <h2 style={{ fontFamily: "var(--f-serif)", fontSize: "1.5rem", fontWeight: 400 }}>Users</h2>
                <p style={{ color: "var(--c-text3)", fontSize: ".78rem" }}>{users.length} registered users</p>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <div style={{ position: "relative" }}>
                  <div style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }}>
                    <I d="M11 17.25a6.25 6.25 0 1 1 0-12.5 6.25 6.25 0 0 1 0 12.5zm10.25 3-4.5-4.5" s={15} c="var(--c-text3)" />
                  </div>
                  <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === "Enter" && fetchUsers()}
                    placeholder="Search users..." className="input" style={{ paddingLeft: 34, width: 240, fontSize: ".82rem" }} />
                </div>
                <button onClick={fetchUsers} className="btn btn-secondary" style={{ padding: "9px 14px", fontSize: ".8rem" }}>Search</button>
              </div>
            </div>
            {loading.users ? (
              <div style={{ textAlign: "center", padding: 60 }}>
                <div className="anim-spin" style={{ width: 32, height: 32, border: "2.5px solid var(--c-bg3)", borderTopColor: "var(--c-accent)", borderRadius: "50%", display: "inline-block" }} />
              </div>
            ) : (
              <div style={{ background: "var(--c-surface)", borderRadius: "var(--r-xl)", overflow: "hidden", boxShadow: "var(--sh-sm)" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--c-border)" }}>
                      {["User", "Role", "Status", "Joined", "Actions"].map(h => (
                        <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontSize: ".72rem", fontWeight: 600, color: "var(--c-text3)", textTransform: "uppercase", letterSpacing: ".06em" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u, i) => (
                      <tr key={u.id} style={{ borderBottom: "1px solid var(--c-border)", transition: "background var(--t)" }}
                        onMouseEnter={e => e.currentTarget.style.background = "var(--c-bg)"}
                        onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                        <td style={{ padding: "14px 16px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div style={{ width: 34, height: 34, borderRadius: "50%", background: "var(--c-accent)", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: ".8rem", fontWeight: 600, flexShrink: 0 }}>
                              {(u.full_name || u.email || "U")[0].toUpperCase()}
                            </div>
                            <div>
                              <p style={{ fontSize: ".85rem", fontWeight: 500 }}>{u.full_name || "—"}</p>
                              <p style={{ fontSize: ".73rem", color: "var(--c-text3)" }}>{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: "14px 16px" }}><Badge status={u.role} /></td>
                        <td style={{ padding: "14px 16px" }}><Badge status={u.is_active ? "active" : "inactive"} /></td>
                        <td style={{ padding: "14px 16px", fontSize: ".78rem", color: "var(--c-text3)" }}>
                          {new Date(u.created_at).toLocaleDateString("en-EG", { year: "numeric", month: "short", day: "numeric" })}
                        </td>
                        <td style={{ padding: "14px 16px" }}>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button onClick={() => setConfirm({
                              title: u.is_active ? "Deactivate User" : "Activate User",
                              message: `${u.is_active ? "Deactivate" : "Activate"} account for ${u.email}?`,
                              onConfirm: () => { handleToggleUser(u.id, u.is_active); setConfirm(null); },
                            })}
                              style={{ padding: "5px 10px", borderRadius: "var(--r)", border: "none", cursor: "pointer", fontSize: ".72rem", fontWeight: 600, background: u.is_active ? "var(--c-red-bg)" : "var(--c-green-bg)", color: u.is_active ? "var(--c-red)" : "var(--c-green)" }}>
                              {u.is_active ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {users.length === 0 && (
                  <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--c-text3)", fontSize: ".85rem" }}>No users found</div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Seller Requests */}
        {section === "sellers" && (
          <div className="anim-fade-in">
            <div style={{ marginBottom: 24 }}>
              <h2 style={{ fontFamily: "var(--f-serif)", fontSize: "1.5rem", fontWeight: 400 }}>Seller Applications</h2>
              <p style={{ color: "var(--c-text3)", fontSize: ".78rem" }}>Review and manage seller requests</p>
            </div>
            {/* Tabs */}
            <div style={{ display: "flex", gap: 0, marginBottom: 20 }}>
              {["all", "pending", "approved", "rejected"].map(s => (
                <button key={s} onClick={() => {}}
                  style={{ padding: "8px 16px", background: "none", border: "none", cursor: "pointer", fontSize: ".8rem", color: "var(--c-text2)", textTransform: "capitalize" }}>
                  {s} ({sellerRequests.filter(r => s === "all" || r.status === s).length})
                </button>
              ))}
            </div>
            {loading.sellers ? (
              <div style={{ textAlign: "center", padding: 60 }}>
                <div className="anim-spin" style={{ width: 32, height: 32, border: "2.5px solid var(--c-bg3)", borderTopColor: "var(--c-accent)", borderRadius: "50%", display: "inline-block" }} />
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {sellerRequests.map((req, i) => (
                  <div key={req.id} className="anim-fade-up" style={{ animationDelay: `${i*0.05}s`, background: "var(--c-surface)", borderRadius: "var(--r-xl)", padding: 24, boxShadow: "var(--sh-sm)", borderLeft: `3px solid ${req.status === "pending" ? "var(--c-amber)" : req.status === "approved" ? "var(--c-green)" : "var(--c-red)"}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ width: 44, height: 44, borderRadius: "50%", background: "var(--c-accent)", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 700, fontSize: ".9rem" }}>
                          {req.store_name[0].toUpperCase()}
                        </div>
                        <div>
                          <p style={{ fontSize: ".95rem", fontWeight: 600 }}>{req.store_name}</p>
                          <p style={{ fontSize: ".78rem", color: "var(--c-text3)" }}>{req.user?.email || req.user}</p>
                        </div>
                      </div>
                      <Badge status={req.status} />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 14 }}>
                      {[
                        { label: "Description", val: req.description },
                        { label: "National ID", val: req.national_id },
                        { label: "Phone", val: req.phone },
                        { label: "Bank", val: req.bank_name || "—" },
                        { label: "Bank Account", val: req.bank_account || "—" },
                        { label: "Applied", val: new Date(req.created_at).toLocaleDateString() },
                      ].map(f => (
                        <div key={f.label}>
                          <p style={{ fontSize: ".68rem", color: "var(--c-text3)", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".05em", marginBottom: 2 }}>{f.label}</p>
                          <p style={{ fontSize: ".82rem", color: "var(--c-text)" }}>{f.val}</p>
                        </div>
                      ))}
                    </div>
                    {req.status === "pending" && (
                      <div style={{ display: "flex", gap: 10 }}>
                        <button onClick={() => setConfirm({
                          title: "Approve Seller Request",
                          message: `Approve ${req.store_name} and change user role to Seller?`,
                          onConfirm: () => { handleSellerReview(req.id, "approved"); setConfirm(null); },
                        })} className="btn btn-success" style={{ padding: "8px 18px", fontSize: ".82rem" }}>
                          ✅ Approve
                        </button>
                        <button onClick={() => setConfirm({
                          title: "Reject Seller Request",
                          message: `Reject ${req.store_name}'s application?`,
                          onConfirm: () => { handleSellerReview(req.id, "rejected"); setConfirm(null); },
                        })} className="btn btn-danger" style={{ padding: "8px 18px", fontSize: ".82rem" }}>
                          ❌ Reject
                        </button>
                      </div>
                    )}
                    {req.admin_notes && (
                      <p style={{ fontSize: ".78rem", color: "var(--c-text2)", marginTop: 10, padding: "8px 12px", background: "var(--c-bg2)", borderRadius: "var(--r)", borderLeft: "2px solid var(--c-border2)" }}>
                        <strong>Admin Notes:</strong> {req.admin_notes}
                      </p>
                    )}
                  </div>
                ))}
                {sellerRequests.length === 0 && (
                  <div style={{ textAlign: "center", padding: "60px 20px", background: "var(--c-surface)", borderRadius: "var(--r-xl)" }}>
                    <div style={{ fontSize: "3rem", marginBottom: 12 }}>🏪</div>
                    <p style={{ color: "var(--c-text2)" }}>No seller requests yet</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Products */}
        {section === "products" && (
          <div className="anim-fade-in">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <div>
                <h2 style={{ fontFamily: "var(--f-serif)", fontSize: "1.5rem", fontWeight: 400 }}>Products</h2>
                <p style={{ color: "var(--c-text3)", fontSize: ".78rem" }}>{products.length} products</p>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <div style={{ position: "relative" }}>
                  <div style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }}>
                    <I d="M11 17.25a6.25 6.25 0 1 1 0-12.5 6.25 6.25 0 0 1 0 12.5zm10.25 3-4.5-4.5" s={15} c="var(--c-text3)" />
                  </div>
                  <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === "Enter" && fetchProducts()}
                    placeholder="Search products..." className="input" style={{ paddingLeft: 34, width: 240, fontSize: ".82rem" }} />
                </div>
                <button onClick={fetchProducts} className="btn btn-secondary" style={{ padding: "9px 14px", fontSize: ".8rem" }}>Search</button>
              </div>
            </div>
            {loading.products ? (
              <div style={{ textAlign: "center", padding: 60 }}>
                <div className="anim-spin" style={{ width: 32, height: 32, border: "2.5px solid var(--c-bg3)", borderTopColor: "var(--c-accent)", borderRadius: "50%", display: "inline-block" }} />
              </div>
            ) : (
              <div style={{ background: "var(--c-surface)", borderRadius: "var(--r-xl)", overflow: "hidden", boxShadow: "var(--sh-sm)" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--c-border)" }}>
                      {["Product", "Seller", "Price", "Stock", "Status", "Actions"].map(h => (
                        <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontSize: ".72rem", fontWeight: 600, color: "var(--c-text3)", textTransform: "uppercase", letterSpacing: ".06em" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(p => (
                      <tr key={p.id} style={{ borderBottom: "1px solid var(--c-border)", transition: "background var(--t)" }}
                        onMouseEnter={e => e.currentTarget.style.background = "var(--c-bg)"}
                        onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div style={{ width: 40, height: 40, borderRadius: "var(--r)", overflow: "hidden", background: "var(--c-bg2)", flexShrink: 0 }}>
                              <img src={p.images?.[0]?.thumbnail || "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=40&h=40&fit=crop"} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                            </div>
                            <div>
                              <p style={{ fontSize: ".82rem", fontWeight: 500, maxWidth: 160, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{p.name}</p>
                              <p style={{ fontSize: ".7rem", color: "var(--c-text3)" }}>{p.category?.name}</p>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: ".8rem", color: "var(--c-text2)" }}>
                          {p.seller?.store_name || "—"}
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: ".85rem", fontWeight: 600 }}>
                          {Number(p.price).toLocaleString()} EGP
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: ".82rem" }}>
                          <span style={{ color: p.stock === 0 ? "var(--c-red)" : p.stock < 5 ? "var(--c-amber)" : "var(--c-green)", fontWeight: 500 }}>
                            {p.stock}
                          </span>
                        </td>
                        <td style={{ padding: "12px 16px" }}><Badge status={p.is_active ? "active" : "inactive"} /></td>
                        <td style={{ padding: "12px 16px" }}>
                          <button onClick={() => handleToggleProduct(p.id, p.is_active)}
                            style={{ padding: "5px 10px", borderRadius: "var(--r)", border: "none", cursor: "pointer", fontSize: ".72rem", fontWeight: 600, background: p.is_active ? "var(--c-red-bg)" : "var(--c-green-bg)", color: p.is_active ? "var(--c-red)" : "var(--c-green)" }}>
                            {p.is_active ? "Deactivate" : "Activate"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {products.length === 0 && (
                  <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--c-text3)" }}>No products found</div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Orders */}
        {section === "orders" && (
          <div className="anim-fade-in">
            <div style={{ marginBottom: 24 }}>
              <h2 style={{ fontFamily: "var(--f-serif)", fontSize: "1.5rem", fontWeight: 400 }}>All Orders</h2>
              <p style={{ color: "var(--c-text3)", fontSize: ".78rem" }}>{orders.length} total orders</p>
            </div>
            {loading.orders ? (
              <div style={{ textAlign: "center", padding: 60 }}>
                <div className="anim-spin" style={{ width: 32, height: 32, border: "2.5px solid var(--c-bg3)", borderTopColor: "var(--c-accent)", borderRadius: "50%", display: "inline-block" }} />
              </div>
            ) : (
              <div style={{ background: "var(--c-surface)", borderRadius: "var(--r-xl)", overflow: "hidden", boxShadow: "var(--sh-sm)" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--c-border)" }}>
                      {["Order #", "Customer", "Items", "Total", "Status", "Date"].map(h => (
                        <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontSize: ".72rem", fontWeight: 600, color: "var(--c-text3)", textTransform: "uppercase", letterSpacing: ".06em" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(order => (
                      <tr key={order.id} style={{ borderBottom: "1px solid var(--c-border)", transition: "background var(--t)" }}
                        onMouseEnter={e => e.currentTarget.style.background = "var(--c-bg)"}
                        onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                        <td style={{ padding: "12px 16px", fontSize: ".82rem", fontWeight: 600, color: "var(--c-accent)", fontFamily: "var(--f-mono)" }}>#{order.order_number}</td>
                        <td style={{ padding: "12px 16px" }}>
                          <p style={{ fontSize: ".82rem", fontWeight: 500 }}>{order.buyer?.full_name || order.buyer?.email || "—"}</p>
                          <p style={{ fontSize: ".72rem", color: "var(--c-text3)" }}>{order.buyer?.email}</p>
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: ".82rem", color: "var(--c-text2)" }}>{order.items?.length || 0} items</td>
                        <td style={{ padding: "12px 16px", fontSize: ".85rem", fontWeight: 700 }}>{Number(order.total_price || order.total || 0).toLocaleString()} EGP</td>
                        <td style={{ padding: "12px 16px" }}><Badge status={order.status} /></td>
                        <td style={{ padding: "12px 16px", fontSize: ".75rem", color: "var(--c-text3)" }}>
                          {new Date(order.created_at).toLocaleDateString("en-EG", { month: "short", day: "numeric", year: "numeric" })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {orders.length === 0 && (
                  <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--c-text3)" }}>No orders found</div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
