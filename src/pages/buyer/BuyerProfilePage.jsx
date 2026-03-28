import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { authAPI, ordersAPI, addressAPI } from "../../services/api";
import { wishlistAPI } from "../../services/adminAPI";
import { useAuthStore, useUIStore } from "../../store";

const I = ({ d, s = 16, c = "currentColor", sw = 1.6, fill = "none" }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={fill} stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    {[].concat(d).map((p, i) => <path key={i} d={p} />)}
  </svg>
);

const STATUS_CFG = {
  pending:    { bg: "var(--c-amber-bg)",  c: "var(--c-amber)",  label: "Pending" },
  confirmed:  { bg: "var(--c-blue-bg)",   c: "var(--c-blue)",   label: "Confirmed" },
  processing: { bg: "var(--c-purple-bg)", c: "var(--c-purple)", label: "Processing" },
  shipped:    { bg: "var(--c-blue-bg)",   c: "var(--c-blue)",   label: "Shipped" },
  delivered:  { bg: "var(--c-green-soft)",c: "var(--c-green)",  label: "Delivered" },
  cancelled:  { bg: "var(--c-red-bg)",    c: "var(--c-red)",    label: "Cancelled" },
};

const OrderBadge = ({ status }) => {
  const cfg = STATUS_CFG[status] || STATUS_CFG.pending;
  return (
    <span style={{ background: cfg.bg, color: cfg.c, fontSize: ".7rem", fontWeight: 700, padding: "4px 10px", borderRadius: "100px", letterSpacing: ".03em" }}>
      {cfg.label}
    </span>
  );
};

const Spinner = () => (
  <div style={{ display: "flex", justifyContent: "center", padding: 40 }}>
    <div style={{ width: 28, height: 28, border: "2.5px solid var(--c-bg3)", borderTopColor: "var(--c-accent)", borderRadius: "50%", animation: "spin .75s linear infinite" }} />
  </div>
);

export default function BuyerProfilePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user, setUser, logout } = useAuthStore();
  const { showToast } = useUIStore();

  /* determine initial tab from URL */
  const getInitialTab = () => {
    if (location.pathname.includes("addresses") || location.search.includes("tab=addresses")) return "addresses";
    if (location.pathname === "/orders" || location.search.includes("tab=orders")) return "orders";
    return "profile";
  };

  const [tab, setTab] = useState(getInitialTab);
  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState({});

  /* Address form state */
  const emptyAddr = { label: "Home", full_name: "", phone: "", address_line1: "", address_line2: "", city: "", state: "", postal_code: "", country: "Egypt", is_default: false };
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [addressForm, setAddressForm] = useState(emptyAddr);

  /* Profile & password form */
  const [profileForm, setProfileForm] = useState({ full_name: "", phone_number: "" });
  const [pwForm, setPwForm] = useState({ old_password: "", new_password: "", confirm: "" });
  const [showPw, setShowPw] = useState({ old: false, new: false, confirm: false });

  useEffect(() => {
    if (!isAuthenticated) { navigate("/login"); return; }
    fetchProfile();
  }, []);

  useEffect(() => {
    if (tab === "orders" && orders.length === 0) fetchOrders();
    if (tab === "addresses") fetchAddresses();
    if (tab === "wishlist") fetchWishlist();
  }, [tab]);

  /* listen for external tab-switch event (from CartPage success) */
  useEffect(() => {
    const handler = (e) => setTab(e.detail || "orders");
    window.addEventListener("set-profile-tab", handler);
    return () => window.removeEventListener("set-profile-tab", handler);
  }, []);

  const fetchProfile = async () => {
    try {
      const p = await authAPI.getProfile();
      setProfile(p);
      setProfileForm({ full_name: p.full_name || "", phone_number: p.phone_number || "" });
    } catch {}
  };

  const fetchOrders = async () => {
    setLoading(p => ({ ...p, orders: true }));
    try {
      const data = await ordersAPI.list();
      setOrders(data.results || data || []);
    } catch { showToast("Could not load orders", "error"); }
    setLoading(p => ({ ...p, orders: false }));
  };

  const fetchAddresses = async () => {
    try {
      const data = await addressAPI.list();
      setAddresses(data.results || data || []);
    } catch {}
  };

  const fetchWishlist = async () => {
    try {
      const data = await wishlistAPI.list();
      setWishlist(data.results || data || []);
    } catch {}
  };

  const handleUpdateProfile = async () => {
    try {
      const updated = await authAPI.updateProfile(profileForm);
      setProfile(updated);
      setUser(updated);
      showToast("Profile updated! ✓", "success");
    } catch (err) {
      showToast(err.response?.data?.detail || "Update failed", "error");
    }
  };

  const handleChangePw = async () => {
    if (pwForm.new_password.length < 8) { showToast("New password must be at least 8 characters", "error"); return; }
    if (pwForm.new_password !== pwForm.confirm) { showToast("Passwords don't match", "error"); return; }
    try {
      await authAPI.changePw({ old_password: pwForm.old_password, new_password: pwForm.new_password });
      showToast("Password changed! ✓", "success");
      setPwForm({ old_password: "", new_password: "", confirm: "" });
    } catch (err) {
      showToast(err.response?.data?.detail || "Current password is incorrect", "error");
    }
  };

  const handleSaveAddress = async () => {
    if (!addressForm.full_name || !addressForm.address_line1 || !addressForm.city) {
      showToast("Name, Address, and City are required", "error"); return;
    }
    try {
      if (editingAddress) {
        await addressAPI.update(editingAddress, addressForm);
        showToast("Address updated ✓", "success");
      } else {
        await addressAPI.create(addressForm);
        showToast("Address added ✓", "success");
      }
      fetchAddresses();
      setShowAddressForm(false);
      setEditingAddress(null);
      setAddressForm(emptyAddr);
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed to save address", "error");
    }
  };

  const handleDeleteAddress = async (id) => {
    if (!window.confirm("Delete this address?")) return;
    try { await addressAPI.remove(id); fetchAddresses(); showToast("Address deleted", "info"); } catch {}
  };

  const handleRemoveWishlist = async (slug) => {
    try { await wishlistAPI.toggle(slug); fetchWishlist(); } catch {}
  };

  const handleCancelOrder = async (orderNumber) => {
    if (!window.confirm("Cancel this order?")) return;
    try {
      await ordersAPI.cancel(orderNumber);
      showToast("Order cancelled", "info");
      fetchOrders();
    } catch (err) {
      showToast(err.response?.data?.detail || "Cannot cancel order at this stage", "error");
    }
  };

  const handleDownloadInvoice = async (orderNumber) => {
    try {
      const blob = await ordersAPI.invoice(orderNumber);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `invoice-${orderNumber}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch { showToast("Invoice not available yet", "error"); }
  };

  const navItems = [
    { id: "profile",   icon: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", label: "Profile" },
    { id: "orders",    icon: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2 M9 14l2 2 4-4", label: "My Orders" },
    { id: "addresses", icon: "M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", label: "Addresses" },
    { id: "wishlist",  icon: "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z", label: "Wishlist" },
    { id: "security",  icon: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z", label: "Security" },
  ];

  /* order total — backend may return total or total_price */
  const getOrderTotal = (o) => Number(o.total || o.total_price || 0);

  return (
    <div style={{ minHeight: "100vh", background: "var(--c-bg)" }}>
      {/* Header */}
      <div style={{ background: "var(--c-accent)", paddingBottom: 0 }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 24px 0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 28 }} className="anim-fade-up">
            <div style={{ width: 68, height: 68, borderRadius: "50%", background: "rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", fontWeight: 700, color: "white", border: "2.5px solid rgba(255,255,255,0.25)", flexShrink: 0 }}>
              {(profile?.full_name || profile?.email || "U")[0].toUpperCase()}
            </div>
            <div>
              <h1 style={{ fontFamily: "var(--f-serif)", color: "white", fontSize: "1.65rem", fontWeight: 400, marginBottom: 4 }}>
                {profile?.full_name || "My Account"}
              </h1>
              <p style={{ color: "rgba(255,255,255,0.55)", fontSize: ".82rem" }}>{profile?.email}</p>
            </div>
          </div>

          {/* Tab Nav */}
          <div style={{ display: "flex", gap: 0, overflowX: "auto" }}>
            {navItems.map(item => (
              <button key={item.id} onClick={() => setTab(item.id)} style={{
                padding: "12px 20px", background: "none", border: "none", cursor: "pointer",
                display: "flex", alignItems: "center", gap: 7, fontSize: ".82rem",
                color: tab === item.id ? "white" : "rgba(255,255,255,0.48)",
                borderBottom: `2.5px solid ${tab === item.id ? "white" : "transparent"}`,
                marginBottom: -1, transition: "all var(--t)", fontWeight: tab === item.id ? 600 : 400,
                whiteSpace: "nowrap",
              }}>
                <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                  <path d={item.icon} />
                </svg>
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 24px 60px" }}>

        {/* ── Profile Tab ── */}
        {tab === "profile" && (
          <div className="anim-fade-in" style={{ maxWidth: 560 }}>
            <h2 style={{ fontFamily: "var(--f-serif)", fontSize: "1.3rem", marginBottom: 24 }}>Personal Information</h2>
            <div style={{ background: "var(--c-surface)", borderRadius: "var(--r-xl)", padding: "28px", boxShadow: "var(--sh-sm)", border: "1px solid var(--c-border)", marginBottom: 20 }}>
              <div style={{ display: "grid", gap: 16 }}>
                {[
                  { key: "full_name", label: "Full Name", placeholder: "Your full name" },
                  { key: "phone_number", label: "Phone Number", placeholder: "+20 xxx xxx xxxx" },
                ].map(f => (
                  <div key={f.key}>
                    <label style={{ display: "block", fontSize: ".75rem", fontWeight: 600, color: "var(--c-text2)", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".05em" }}>{f.label}</label>
                    <input value={profileForm[f.key]} onChange={e => setProfileForm(p => ({ ...p, [f.key]: e.target.value }))}
                      className="input" placeholder={f.placeholder} />
                  </div>
                ))}
                <div>
                  <label style={{ display: "block", fontSize: ".75rem", fontWeight: 600, color: "var(--c-text2)", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".05em" }}>Email</label>
                  <input value={profile?.email || ""} disabled className="input" style={{ opacity: 0.55, cursor: "not-allowed" }} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: ".75rem", fontWeight: 600, color: "var(--c-text2)", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".05em" }}>Account Role</label>
                  <div style={{ padding: "10px 13px", background: "var(--c-bg2)", borderRadius: "var(--r)", fontSize: ".875rem", display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--c-green)", display: "inline-block" }} />
                    {profile?.role ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1) : "Buyer"}
                  </div>
                </div>
              </div>
              <button onClick={handleUpdateProfile} className="btn btn-primary" style={{ marginTop: 20, padding: "11px 28px" }}>
                Save Changes
              </button>
            </div>

            {profile?.role === "buyer" && (
              <div style={{ background: "linear-gradient(135deg, var(--c-accent), #2a2a5e)", borderRadius: "var(--r-xl)", padding: 24, color: "white", border: "none" }} className="anim-fade-up d2">
                <h3 style={{ fontFamily: "var(--f-serif)", fontSize: "1.1rem", marginBottom: 8 }}>Start Selling on Luxe Market</h3>
                <p style={{ fontSize: ".82rem", opacity: .65, marginBottom: 16, lineHeight: 1.65 }}>
                  Reach thousands of customers. Apply to become a verified seller.
                </p>
                <button onClick={() => navigate("/become-seller")} style={{ background: "rgba(255,255,255,0.14)", color: "white", border: "1px solid rgba(255,255,255,0.28)", padding: "9px 20px", borderRadius: "var(--r)", fontSize: ".82rem", cursor: "pointer", fontWeight: 500, transition: "all var(--t)" }}
                  onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.22)"}
                  onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.14)"}
                >
                  Apply to Sell →
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── Orders Tab ── */}
        {tab === "orders" && (
          <div className="anim-fade-in">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <h2 style={{ fontFamily: "var(--f-serif)", fontSize: "1.3rem" }}>My Orders</h2>
              <button onClick={fetchOrders} style={{ fontSize: ".8rem", color: "var(--c-text3)", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 5, transition: "color var(--t)" }}
                onMouseEnter={e => e.currentTarget.style.color = "var(--c-text)"}
                onMouseLeave={e => e.currentTarget.style.color = "var(--c-text3)"}
              >
                <I d="M23 4v6h-6 M1 20v-6h6 M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" s={14} />
                Refresh
              </button>
            </div>

            {loading.orders ? <Spinner /> : orders.length === 0 ? (
              <div style={{ textAlign: "center", padding: "72px 20px", background: "var(--c-surface)", borderRadius: "var(--r-xl)", border: "1px solid var(--c-border)" }}>
                <div style={{ fontSize: "3.5rem", marginBottom: 12, animation: "float 3s ease-in-out infinite" }}>📦</div>
                <h3 style={{ fontFamily: "var(--f-serif)", fontSize: "1.25rem", marginBottom: 8 }}>No orders yet</h3>
                <p style={{ color: "var(--c-text2)", marginBottom: 20, fontSize: ".875rem" }}>Start shopping to see your orders here</p>
                <Link to="/shop" className="btn btn-primary">Browse Shop →</Link>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {orders.map((order, i) => (
                  <div key={order.id || order.order_number} className="anim-fade-up" style={{ animationDelay: `${i * 0.05}s`, background: "var(--c-surface)", borderRadius: "var(--r-xl)", padding: "20px 24px", boxShadow: "var(--sh-sm)", border: "1px solid var(--c-border)", transition: "all var(--t)" }}
                    onMouseEnter={e => { e.currentTarget.style.boxShadow = "var(--sh-md)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                    onMouseLeave={e => { e.currentTarget.style.boxShadow = "var(--sh-sm)"; e.currentTarget.style.transform = ""; }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
                      <div>
                        <p style={{ fontSize: ".9rem", fontWeight: 700, marginBottom: 3, color: "var(--c-text)" }}>
                          Order #{order.order_number}
                        </p>
                        <p style={{ fontSize: ".75rem", color: "var(--c-text3)" }}>
                          {new Date(order.created_at).toLocaleDateString("en-EG", { year: "numeric", month: "long", day: "numeric" })}
                        </p>
                      </div>
                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <OrderBadge status={order.status} />
                        <span style={{ fontSize: ".95rem", fontWeight: 700, color: "var(--c-accent)" }}>
                          {getOrderTotal(order).toLocaleString("en-EG")} EGP
                        </span>
                      </div>
                    </div>

                    {/* Items thumbnails */}
                    {order.items?.length > 0 && (
                      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
                        {order.items.slice(0, 5).map((item, j) => (
                          <div key={item.id || j} style={{ width: 48, height: 48, borderRadius: "var(--r)", overflow: "hidden", background: "var(--c-bg2)", flexShrink: 0 }}>
                            <img
                              src={item.product_image || item.product?.images?.[0]?.thumbnail || "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=48&h=48&fit=crop"}
                              alt={item.product_name || item.product?.name || ""}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          </div>
                        ))}
                        {order.items.length > 5 && (
                          <div style={{ width: 48, height: 48, borderRadius: "var(--r)", background: "var(--c-bg2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".72rem", color: "var(--c-text3)", fontWeight: 600 }}>
                            +{order.items.length - 5}
                          </div>
                        )}
                      </div>
                    )}

                    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <button onClick={() => handleDownloadInvoice(order.order_number)} className="btn btn-secondary" style={{ padding: "7px 14px", fontSize: ".78rem" }}>
                        <I d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M12 18v-6 M9 15l3 3 3-3" s={13} />
                        Invoice
                      </button>
                      {["pending", "confirmed"].includes(order.status) && (
                        <button onClick={() => handleCancelOrder(order.order_number)} className="btn btn-danger" style={{ padding: "7px 14px", fontSize: ".78rem" }}>
                          <I d="M18 6 6 18M6 6l12 12" s={12} c="var(--c-red)" />
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Addresses Tab ── */}
        {tab === "addresses" && (
          <div className="anim-fade-in">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
              <h2 style={{ fontFamily: "var(--f-serif)", fontSize: "1.3rem" }}>My Addresses</h2>
              <button onClick={() => { setEditingAddress(null); setAddressForm(emptyAddr); setShowAddressForm(true); }}
                className="btn btn-primary" style={{ padding: "9px 18px", fontSize: ".82rem" }}>
                + Add Address
              </button>
            </div>

            {addresses.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 20px", background: "var(--c-surface)", borderRadius: "var(--r-xl)", border: "1px solid var(--c-border)" }}>
                <div style={{ fontSize: "3rem", marginBottom: 12 }}>📍</div>
                <h3 style={{ fontFamily: "var(--f-serif)", fontSize: "1.25rem", marginBottom: 8 }}>No addresses saved</h3>
                <p style={{ color: "var(--c-text2)", marginBottom: 20, fontSize: ".875rem" }}>Add an address to speed up checkout</p>
                <button onClick={() => setShowAddressForm(true)} className="btn btn-primary">Add Address</button>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
                {addresses.map((addr, i) => (
                  <div key={addr.id} className="anim-fade-up" style={{ animationDelay: `${i*0.06}s`, background: "var(--c-surface)", borderRadius: "var(--r-xl)", padding: 20, boxShadow: "var(--sh-sm)", border: `1.5px solid ${addr.is_default ? "var(--c-accent)" : "var(--c-border)"}`, position: "relative", transition: "all var(--t)" }}
                    onMouseEnter={e => { e.currentTarget.style.boxShadow = "var(--sh-md)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
                    onMouseLeave={e => { e.currentTarget.style.boxShadow = "var(--sh-sm)"; e.currentTarget.style.transform = ""; }}
                  >
                    {addr.is_default && <span style={{ position: "absolute", top: 12, right: 12, fontSize: ".62rem", background: "var(--c-accent)", color: "white", padding: "2px 8px", borderRadius: "var(--r)", fontWeight: 700 }}>DEFAULT</span>}
                    <p style={{ fontSize: ".9rem", fontWeight: 700, marginBottom: 5 }}>{addr.label}</p>
                    <p style={{ fontSize: ".82rem", fontWeight: 500, marginBottom: 4 }}>{addr.full_name}</p>
                    <p style={{ fontSize: ".82rem", color: "var(--c-text2)", lineHeight: 1.6 }}>
                      {addr.address_line1}{addr.address_line2 ? `, ${addr.address_line2}` : ""}<br />
                      {addr.city}{addr.state ? `, ${addr.state}` : ""} — {addr.country}
                    </p>
                    {addr.phone && <p style={{ fontSize: ".78rem", color: "var(--c-text3)", marginTop: 4 }}>{addr.phone}</p>}
                    <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                      <button onClick={() => { setEditingAddress(addr.id); setAddressForm({ ...addr }); setShowAddressForm(true); }} className="btn btn-secondary" style={{ padding: "6px 12px", fontSize: ".75rem" }}>Edit</button>
                      <button onClick={() => handleDeleteAddress(addr.id)} className="btn btn-danger" style={{ padding: "6px 12px", fontSize: ".75rem" }}>Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Address Form Modal */}
            {showAddressForm && (
              <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20, backdropFilter: "blur(6px)" }}
                onClick={e => e.target === e.currentTarget && setShowAddressForm(false)}>
                <div className="anim-scale-in" style={{ background: "var(--c-surface)", borderRadius: "var(--r-xl)", padding: 28, width: "100%", maxWidth: 500, maxHeight: "90vh", overflowY: "auto", boxShadow: "var(--sh-xl)" }}>
                  <h3 style={{ fontFamily: "var(--f-serif)", fontSize: "1.25rem", marginBottom: 22 }}>
                    {editingAddress ? "Edit Address" : "New Address"}
                  </h3>
                  <div style={{ display: "grid", gap: 14 }}>
                    {[
                      { key: "label", label: "Label", placeholder: "Home / Work / Other" },
                      { key: "full_name", label: "Full Name *", placeholder: "Recipient name" },
                      { key: "phone", label: "Phone", placeholder: "+20 xxx xxx xxxx" },
                      { key: "address_line1", label: "Address Line 1 *", placeholder: "Street, building, floor" },
                      { key: "address_line2", label: "Address Line 2", placeholder: "Apartment (optional)" },
                      { key: "city", label: "City *", placeholder: "Cairo" },
                      { key: "state", label: "State / Governorate", placeholder: "Cairo" },
                      { key: "postal_code", label: "Postal Code", placeholder: "11511" },
                    ].map(f => (
                      <div key={f.key}>
                        <label style={{ display: "block", fontSize: ".72rem", fontWeight: 600, color: "var(--c-text2)", marginBottom: 5, textTransform: "uppercase", letterSpacing: ".05em" }}>{f.label}</label>
                        <input value={addressForm[f.key] || ""} onChange={e => setAddressForm(p => ({ ...p, [f.key]: e.target.value }))}
                          className="input" placeholder={f.placeholder} />
                      </div>
                    ))}
                    <label style={{ display: "flex", alignItems: "center", gap: 9, cursor: "pointer", fontSize: ".85rem" }}>
                      <input type="checkbox" checked={addressForm.is_default} onChange={e => setAddressForm(p => ({ ...p, is_default: e.target.checked }))}
                        style={{ accentColor: "var(--c-accent)", width: 15, height: 15 }} />
                      Set as default address
                    </label>
                  </div>
                  <div style={{ display: "flex", gap: 10, marginTop: 22 }}>
                    <button onClick={handleSaveAddress} className="btn btn-primary" style={{ flex: 1, padding: 13 }}>
                      {editingAddress ? "Update" : "Save"} Address
                    </button>
                    <button onClick={() => { setShowAddressForm(false); setEditingAddress(null); }} className="btn btn-secondary" style={{ flex: 1, padding: 13 }}>Cancel</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Wishlist Tab ── */}
        {tab === "wishlist" && (
          <div className="anim-fade-in">
            <h2 style={{ fontFamily: "var(--f-serif)", fontSize: "1.3rem", marginBottom: 24 }}>My Wishlist</h2>
            {wishlist.length === 0 ? (
              <div style={{ textAlign: "center", padding: "72px 20px", background: "var(--c-surface)", borderRadius: "var(--r-xl)", border: "1px solid var(--c-border)" }}>
                <div style={{ fontSize: "3.5rem", marginBottom: 12, animation: "heartbeat 2s ease-in-out infinite" }}>❤️</div>
                <h3 style={{ fontFamily: "var(--f-serif)", fontSize: "1.25rem", marginBottom: 8 }}>Wishlist is empty</h3>
                <p style={{ color: "var(--c-text2)", marginBottom: 20 }}>Save items you love while browsing</p>
                <Link to="/shop" className="btn btn-primary">Browse Shop →</Link>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 16 }}>
                {wishlist.map((entry, i) => {
                  const p = entry.product || entry;
                  return (
                    <div key={p.id || p.slug} className="anim-fade-up" style={{ animationDelay: `${i*0.05}s`, background: "var(--c-surface)", borderRadius: "var(--r-lg)", overflow: "hidden", boxShadow: "var(--sh-sm)", border: "1px solid var(--c-border)", transition: "all var(--t)" }}
                      onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = "var(--sh-md)"; }}
                      onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = "var(--sh-sm)"; }}
                    >
                      <div style={{ height: 180, overflow: "hidden", background: "var(--c-bg2)" }}>
                        <img src={p.images?.[0]?.thumbnail || p.images?.[0]?.image || "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=300&h=200&fit=crop"} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform .5s ease" }}
                          onMouseEnter={e => e.currentTarget.style.transform = "scale(1.06)"}
                          onMouseLeave={e => e.currentTarget.style.transform = ""}
                        />
                      </div>
                      <div style={{ padding: "12px 14px 14px" }}>
                        <p style={{ fontSize: ".85rem", fontWeight: 500, marginBottom: 4, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{p.name}</p>
                        <p style={{ fontSize: ".88rem", fontWeight: 700, color: "var(--c-accent)", marginBottom: 12 }}>{Number(p.price).toLocaleString("en-EG")} EGP</p>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button onClick={() => navigate(`/product/${p.slug}`)} className="btn btn-primary" style={{ flex: 1, padding: "7px 10px", fontSize: ".75rem" }}>View Product</button>
                          <button onClick={() => handleRemoveWishlist(p.slug)} style={{ width: 34, height: 34, borderRadius: "var(--r)", background: "var(--c-red-bg)", border: "1px solid rgba(185,28,28,0.15)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all var(--t)" }}
                            onMouseEnter={e => e.currentTarget.style.background = "#FEE2E2"}
                            onMouseLeave={e => e.currentTarget.style.background = "var(--c-red-bg)"}
                          >
                            <svg width={13} height={13} viewBox="0 0 24 24" fill="var(--c-red)" stroke="none"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── Security Tab ── */}
        {tab === "security" && (
          <div className="anim-fade-in" style={{ maxWidth: 500 }}>
            <h2 style={{ fontFamily: "var(--f-serif)", fontSize: "1.3rem", marginBottom: 24 }}>Security Settings</h2>
            <div style={{ background: "var(--c-surface)", borderRadius: "var(--r-xl)", padding: 28, boxShadow: "var(--sh-sm)", border: "1px solid var(--c-border)", marginBottom: 16 }}>
              <h3 style={{ fontSize: ".95rem", fontWeight: 600, marginBottom: 18 }}>Change Password</h3>
              <div style={{ display: "grid", gap: 14 }}>
                {[
                  { key: "old_password", label: "Current Password", show: "old" },
                  { key: "new_password", label: "New Password", show: "new" },
                  { key: "confirm", label: "Confirm New Password", show: "confirm" },
                ].map(f => (
                  <div key={f.key}>
                    <label style={{ display: "block", fontSize: ".72rem", fontWeight: 600, color: "var(--c-text2)", marginBottom: 5, textTransform: "uppercase", letterSpacing: ".05em" }}>{f.label}</label>
                    <div style={{ position: "relative" }}>
                      <input type={showPw[f.show] ? "text" : "password"} value={pwForm[f.key]}
                        onChange={e => setPwForm(p => ({ ...p, [f.key]: e.target.value }))}
                        className="input" placeholder="••••••••" style={{ paddingRight: 40 }} />
                      <button type="button" onClick={() => setShowPw(p => ({ ...p, [f.show]: !p[f.show] }))} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--c-text3)", display: "flex" }}>
                        <I d={showPw[f.show] ? "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" : "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94 M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19 M1 1l22 22"} s={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={handleChangePw} className="btn btn-primary" style={{ marginTop: 20, padding: "11px 28px" }}>
                Update Password
              </button>
            </div>
            <button onClick={logout} className="btn btn-danger" style={{ width: "100%", padding: 13, fontSize: ".875rem" }}>
              <I d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9" s={15} c="var(--c-red)" />
              Sign Out of Account
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
