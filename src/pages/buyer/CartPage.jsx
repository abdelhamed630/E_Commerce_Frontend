import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { cartAPI, ordersAPI, addressAPI } from "../../services/api";
import { useAuthStore, useUIStore, useCartStore } from "../../store";

const I = ({ d, s = 16, c = "currentColor", sw = 1.6, fill = "none" }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={fill} stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    {[].concat(d).map((p, i) => <path key={i} d={p} />)}
  </svg>
);

/* ── Cart Item ── */
const CartItem = ({ item, onUpdate, onRemove, onSave }) => {
  const [updating, setUpdating] = useState(false);
  const img =
    item.product?.images?.[0]?.image ||
    item.product?.thumbnail ||
    "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=120&h=120&fit=crop";

  const handleQty = async (newQty) => {
    if (newQty < 1) { onRemove(item.id); return; }
    setUpdating(true);
    await onUpdate(item.id, newQty);
    setUpdating(false);
  };

  /* unit price: prefer variant price → product price → item.unit_price */
  const unitPrice =
    Number(item.unit_price) ||
    Number(item.product?.price) ||
    0;

  return (
    <div
      className="anim-fade-up"
      style={{ display: "flex", gap: 16, padding: "20px 0", borderBottom: "1px solid var(--c-border)", alignItems: "center" }}
    >
      {/* Thumbnail */}
      <Link to={`/product/${item.product?.slug}`}>
        <div style={{ width: 88, height: 88, borderRadius: "var(--r-lg)", overflow: "hidden", background: "var(--c-bg2)", flexShrink: 0, transition: "transform var(--t)" }}
          onMouseEnter={e => e.currentTarget.style.transform = "scale(1.04)"}
          onMouseLeave={e => e.currentTarget.style.transform = ""}
        >
          <img src={img} alt={item.product?.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
      </Link>

      {/* Details */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <Link to={`/product/${item.product?.slug}`} style={{ textDecoration: "none" }}>
          <h4 style={{ fontSize: ".875rem", fontWeight: 500, color: "var(--c-text)", marginBottom: 3, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
            {item.product?.name || item.product_name || "Product"}
          </h4>
        </Link>
        {item.variant?.name && (
          <p style={{ fontSize: ".75rem", color: "var(--c-text3)", marginBottom: 6 }}>{item.variant.name}</p>
        )}
        <p style={{ fontSize: ".82rem", fontWeight: 600, color: "var(--c-accent)" }}>
          {unitPrice.toLocaleString("en-EG")} EGP
        </p>
      </div>

      {/* Qty Controls */}
      <div style={{ display: "flex", alignItems: "center", border: "1.5px solid var(--c-border2)", borderRadius: "var(--r)", overflow: "hidden" }}>
        <button
          onClick={() => handleQty(item.quantity - 1)}
          disabled={updating}
          style={{ width: 34, height: 34, background: "var(--c-bg2)", border: "none", cursor: "pointer", fontSize: "1.1rem", transition: "background var(--t)", fontWeight: 400, color: "var(--c-text)" }}
          onMouseEnter={e => e.currentTarget.style.background = "var(--c-bg3)"}
          onMouseLeave={e => e.currentTarget.style.background = "var(--c-bg2)"}
        >−</button>
        <span style={{ width: 36, textAlign: "center", fontSize: ".875rem", fontWeight: 600, color: "var(--c-text)" }}>
          {updating ? "…" : item.quantity}
        </span>
        <button
          onClick={() => handleQty(item.quantity + 1)}
          disabled={updating}
          style={{ width: 34, height: 34, background: "var(--c-bg2)", border: "none", cursor: "pointer", fontSize: "1.1rem", transition: "background var(--t)", fontWeight: 400, color: "var(--c-text)" }}
          onMouseEnter={e => e.currentTarget.style.background = "var(--c-bg3)"}
          onMouseLeave={e => e.currentTarget.style.background = "var(--c-bg2)"}
        >+</button>
      </div>

      {/* Line total */}
      <div style={{ textAlign: "right", minWidth: 96 }}>
        <p style={{ fontSize: ".95rem", fontWeight: 700, color: "var(--c-text)" }}>
          {(unitPrice * item.quantity).toLocaleString("en-EG")} EGP
        </p>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <button
          onClick={() => onSave(item.id)}
          style={{ fontSize: ".72rem", color: "var(--c-text3)", background: "none", border: "none", cursor: "pointer", padding: "4px 0", whiteSpace: "nowrap", transition: "color var(--t)" }}
          onMouseEnter={e => e.currentTarget.style.color = "var(--c-text)"}
          onMouseLeave={e => e.currentTarget.style.color = "var(--c-text3)"}
        >
          Save for later
        </button>
        <button
          onClick={() => onRemove(item.id)}
          style={{ fontSize: ".72rem", color: "var(--c-red)", background: "none", border: "none", cursor: "pointer", padding: "4px 0", transition: "opacity var(--t)" }}
          onMouseEnter={e => e.currentTarget.style.opacity = ".7"}
          onMouseLeave={e => e.currentTarget.style.opacity = "1"}
        >
          Remove
        </button>
      </div>
    </div>
  );
};

/* ── Main Component ── */
export default function CartPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuthStore();
  const { setCart: setGlobalCart } = useCartStore();
  const { showToast } = useUIStore();

  const [cart, setCart] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [step, setStep] = useState("cart"); // cart | checkout | success
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [orderNotes, setOrderNotes] = useState("");
  const [placing, setPlacing] = useState(false);
  const [lastOrder, setLastOrder] = useState(null);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [addressForm, setAddressForm] = useState({
    label: "Home", full_name: "", phone: "", address_line1: "",
    address_line2: "", city: "", state: "", postal_code: "", country: "Egypt", is_default: false,
  });
  const [savingAddress, setSavingAddress] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) { navigate("/login"); return; }
    Promise.all([fetchCart(), fetchAddresses()]);
  }, []);

  const fetchCart = async () => {
    try {
      const data = await cartAPI.get();
      setCart(data);
      const active = (data.items || []).filter(i => !i.saved_for_later);
      setGlobalCart({ items: active, total_items: active.length, total: data.total || data.subtotal || 0 });
    } catch (err) {
      console.error("fetchCart error:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAddresses = async () => {
    try {
      const data = await addressAPI.list();
      const list = data.results || data;
      setAddresses(list);
      const def = list.find(a => a.is_default) || list[0];
      if (def) setSelectedAddress(def.id);
    } catch {}
  };

  const handleUpdate = async (id, qty) => {
    try { await cartAPI.update(id, { quantity: qty }); fetchCart(); } catch {}
  };

  const handleRemove = async (id) => {
    try { await cartAPI.remove(id); fetchCart(); showToast("Item removed", "info"); } catch {}
  };

  const handleSave = async (id) => {
    try { await cartAPI.saveForLater(id); fetchCart(); showToast("Saved for later ✓", "success"); } catch {}
  };

  const handleMoveTo = async (id) => {
    try { await cartAPI.moveToCart(id); fetchCart(); } catch {}
  };

  const handleCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      await cartAPI.applyCoupon({ code: couponCode });
      fetchCart();
      showToast("Coupon applied! 🎉", "success");
    } catch (err) {
      showToast(err.response?.data?.detail || "Invalid coupon code", "error");
    }
    setCouponLoading(false);
  };

  const handleRemoveCoupon = async () => {
    try { await cartAPI.removeCoupon(); fetchCart(); setCouponCode(""); } catch {}
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddress) { showToast("Please select a shipping address", "error"); return; }
    setPlacing(true);
    try {
      const payload = {
        address_id: selectedAddress,
        payment_method: paymentMethod,
        notes: orderNotes,
      };
      const data = await ordersAPI.place(payload);
      setLastOrder(data);
      setStep("success");
      // Clear global cart
      setGlobalCart({ items: [], total_items: 0, total: 0 });
      fetchCart();
    } catch (err) {
      const detail = err.response?.data?.detail || err.response?.data?.address_id?.[0] || "Failed to place order";
      showToast(detail, "error");
    }
    setPlacing(false);
  };

  const handleSaveAddress = async () => {
    if (!addressForm.full_name || !addressForm.address_line1 || !addressForm.city) {
      showToast("Please fill Name, Address, and City", "error");
      return;
    }
    setSavingAddress(true);
    try {
      const created = await addressAPI.create(addressForm);
      showToast("Address saved! ✓", "success");
      setShowAddressModal(false);
      await fetchAddresses();
      setSelectedAddress(created.id);
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed to save address", "error");
    }
    setSavingAddress(false);
  };

  /* ── Loading ── */
  if (loading) return (
    <div style={{ minHeight: "60vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <div style={{ width: 40, height: 40, background: "var(--c-accent)", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", animation: "float 2s ease-in-out infinite" }}>
          <span style={{ color: "white", fontFamily: "var(--f-serif)", fontSize: 18 }}>L</span>
        </div>
        <div style={{ display: "flex", gap: 4 }}>
          {[0,1,2].map(i => <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--c-text3)", animation: `dotBlink 1.4s ease-in-out ${i*0.2}s infinite` }} />)}
        </div>
      </div>
    </div>
  );

  const items = (cart?.items || []).filter(i => !i.saved_for_later);
  const savedItems = (cart?.items || []).filter(i => i.saved_for_later);
  const subtotal = Number(cart?.subtotal || 0);
  const discount = Number(cart?.discount_amount || 0);
  const shipping = subtotal > 500 ? 0 : 50;
  const total = subtotal - discount + shipping;

  /* ── Success ── */
  if (step === "success") return (
    <div style={{ minHeight: "100vh", background: "var(--c-bg)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div className="anim-scale-in" style={{ background: "var(--c-surface)", borderRadius: "var(--r-xl)", padding: "52px 44px", textAlign: "center", maxWidth: 480, width: "100%", boxShadow: "var(--sh-xl)", border: "1px solid var(--c-border)" }}>
        <div style={{ width: 80, height: 80, borderRadius: "50%", background: "var(--c-green-soft)", margin: "0 auto 24px", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width={36} height={36} viewBox="0 0 24 24" fill="none" stroke="var(--c-green)" strokeWidth="2.5" strokeLinecap="round">
            <polyline points="20 6 9 17 4 12" strokeDasharray="40" strokeDashoffset="0" style={{ animation: "checkDraw 0.6s ease 0.3s both" }} />
          </svg>
        </div>
        <h2 style={{ fontFamily: "var(--f-serif)", fontSize: "2rem", marginBottom: 8 }}>Order Placed!</h2>
        <p style={{ color: "var(--c-text2)", marginBottom: 6 }}>
          Order <strong style={{ color: "var(--c-text)" }}>#{lastOrder?.order_number}</strong> confirmed.
        </p>
        <p style={{ color: "var(--c-text3)", fontSize: ".82rem", marginBottom: 32 }}>You'll receive a confirmation email shortly.</p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
          <Link to="/profile" onClick={() => setTimeout(() => window.dispatchEvent(new CustomEvent("set-profile-tab", { detail: "orders" })), 100)} className="btn btn-primary" style={{ padding: "11px 24px" }}>
            Track Orders
          </Link>
          <Link to="/shop" className="btn btn-secondary" style={{ padding: "11px 24px" }}>Continue Shopping</Link>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "var(--c-bg)", paddingBottom: 60 }}>
      {/* Step header */}
      <div style={{ background: "var(--c-surface)", borderBottom: "1px solid var(--c-border)", padding: "18px 0", boxShadow: "var(--sh-xs, 0 1px 4px rgba(0,0,0,0.05))" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {["cart", "checkout"].map((s, i) => (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {i > 0 && <div style={{ width: 40, height: 2, background: step === "checkout" ? "var(--c-accent)" : "var(--c-border2)", transition: "background .4s" }} />}
                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  <div style={{
                    width: 26, height: 26, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: ".72rem", fontWeight: 700, transition: "all var(--t)",
                    background: step === s ? "var(--c-accent)" : "var(--c-bg3)",
                    color: step === s ? "white" : "var(--c-text3)",
                    boxShadow: step === s ? "0 2px 8px rgba(26,26,46,0.3)" : "none",
                  }}>
                    {i + 1}
                  </div>
                  <span style={{ fontSize: ".82rem", fontWeight: step === s ? 600 : 400, color: step === s ? "var(--c-text)" : "var(--c-text3)", textTransform: "capitalize", transition: "all var(--t)" }}>
                    {s}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "36px 24px" }}>
        {step === "cart" ? (
          /* ── Cart Step ── */
          <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 32, alignItems: "start" }}>
            {/* Left: items */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 24 }}>
                <div>
                  <h2 style={{ fontFamily: "var(--f-serif)", fontSize: "1.7rem", marginBottom: 2 }}>Shopping Cart</h2>
                  <p style={{ color: "var(--c-text3)", fontSize: ".82rem" }}>{items.length} item{items.length !== 1 ? "s" : ""}</p>
                </div>
                {items.length > 0 && (
                  <Link to="/shop" style={{ fontSize: ".8rem", color: "var(--c-text3)", transition: "color var(--t)" }}
                    onMouseEnter={e => e.currentTarget.style.color = "var(--c-accent)"}
                    onMouseLeave={e => e.currentTarget.style.color = "var(--c-text3)"}
                  >← Continue Shopping</Link>
                )}
              </div>

              {items.length === 0 ? (
                <div className="anim-fade-up" style={{ textAlign: "center", padding: "72px 20px", background: "var(--c-surface)", borderRadius: "var(--r-xl)", boxShadow: "var(--sh-sm)", border: "1px solid var(--c-border)" }}>
                  <div style={{ fontSize: "3.5rem", marginBottom: 16, animation: "float 3s ease-in-out infinite" }}>🛒</div>
                  <h3 style={{ fontFamily: "var(--f-serif)", fontSize: "1.4rem", marginBottom: 10 }}>Your cart is empty</h3>
                  <p style={{ color: "var(--c-text2)", marginBottom: 24, fontSize: ".875rem" }}>Start adding items you love</p>
                  <Link to="/shop" className="btn btn-primary" style={{ padding: "12px 28px" }}>Browse Products →</Link>
                </div>
              ) : (
                <div style={{ background: "var(--c-surface)", borderRadius: "var(--r-xl)", padding: "0 24px", boxShadow: "var(--sh-sm)", border: "1px solid var(--c-border)" }}>
                  {items.map(item => (
                    <CartItem key={item.id} item={item} onUpdate={handleUpdate} onRemove={handleRemove} onSave={handleSave} />
                  ))}
                </div>
              )}

              {/* Saved for later */}
              {savedItems.length > 0 && (
                <div style={{ marginTop: 28 }}>
                  <h3 style={{ fontSize: ".875rem", fontWeight: 600, marginBottom: 14, color: "var(--c-text2)" }}>Saved for Later ({savedItems.length})</h3>
                  <div style={{ background: "var(--c-surface)", borderRadius: "var(--r-xl)", padding: "0 24px", boxShadow: "var(--sh-sm)", border: "1px solid var(--c-border)" }}>
                    {savedItems.map(item => (
                      <div key={item.id} style={{ display: "flex", gap: 16, padding: "16px 0", borderBottom: "1px solid var(--c-border)", alignItems: "center" }}>
                        <img src={item.product?.images?.[0]?.image || "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=80&h=80&fit=crop"} alt="" style={{ width: 64, height: 64, borderRadius: "var(--r)", objectFit: "cover" }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ fontSize: ".875rem", fontWeight: 500, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{item.product?.name}</p>
                          <p style={{ fontSize: ".82rem", color: "var(--c-accent)", fontWeight: 600, marginTop: 3 }}>{Number(item.unit_price || item.product?.price || 0).toLocaleString("en-EG")} EGP</p>
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button onClick={() => handleMoveTo(item.id)} className="btn btn-secondary" style={{ padding: "6px 12px", fontSize: ".75rem" }}>Move to Cart</button>
                          <button onClick={() => handleRemove(item.id)} style={{ background: "none", border: "none", color: "var(--c-red)", cursor: "pointer", fontSize: ".75rem" }}>Remove</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right: summary */}
            <div style={{ position: "sticky", top: 80 }}>
              <div style={{ background: "var(--c-surface)", borderRadius: "var(--r-xl)", padding: 24, boxShadow: "var(--sh-md)", border: "1px solid var(--c-border)" }}>
                <h3 style={{ fontSize: ".95rem", fontWeight: 600, marginBottom: 20 }}>Order Summary</h3>

                {/* Coupon */}
                <div style={{ marginBottom: 20 }}>
                  {cart?.coupon ? (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", background: "var(--c-green-soft)", borderRadius: "var(--r)", border: "1px solid rgba(22,101,52,0.2)" }}>
                      <div>
                        <p style={{ fontSize: ".78rem", fontWeight: 600, color: "var(--c-green)" }}>🎉 {cart.coupon.code}</p>
                        <p style={{ fontSize: ".72rem", color: "var(--c-green)" }}>-{cart.coupon.discount_percent}% off</p>
                      </div>
                      <button onClick={handleRemoveCoupon} style={{ background: "none", border: "none", color: "var(--c-red)", cursor: "pointer", fontSize: ".78rem", fontWeight: 500 }}>Remove</button>
                    </div>
                  ) : (
                    <div style={{ display: "flex", gap: 8 }}>
                      <input value={couponCode} onChange={e => setCouponCode(e.target.value.toUpperCase())}
                        placeholder="Coupon code" className="input" style={{ flex: 1, padding: "9px 12px", fontSize: ".82rem" }}
                        onKeyDown={e => e.key === "Enter" && handleCoupon()} />
                      <button onClick={handleCoupon} disabled={couponLoading} className="btn btn-secondary" style={{ padding: "9px 14px", fontSize: ".8rem", flexShrink: 0 }}>
                        {couponLoading ? "…" : "Apply"}
                      </button>
                    </div>
                  )}
                </div>

                {/* Totals */}
                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
                  {[
                    { label: "Subtotal", val: `${subtotal.toLocaleString("en-EG")} EGP` },
                    discount > 0 && { label: "Discount", val: `-${discount.toLocaleString("en-EG")} EGP`, green: true },
                    { label: "Shipping", val: shipping === 0 ? "Free 🎉" : `${shipping} EGP` },
                  ].filter(Boolean).map((row, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: ".855rem" }}>
                      <span style={{ color: "var(--c-text2)" }}>{row.label}</span>
                      <span style={{ fontWeight: 500, color: row.green ? "var(--c-green)" : "var(--c-text)" }}>{row.val}</span>
                    </div>
                  ))}
                  <div style={{ height: 1, background: "var(--c-border)", margin: "6px 0" }} />
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ fontWeight: 700, fontSize: ".95rem" }}>Total</span>
                    <span style={{ fontWeight: 700, fontSize: "1.1rem", color: "var(--c-accent)" }}>{total.toLocaleString("en-EG")} EGP</span>
                  </div>
                </div>

                {subtotal > 0 && subtotal <= 500 && (
                  <p style={{ fontSize: ".75rem", color: "var(--c-text2)", background: "var(--c-bg2)", padding: "8px 10px", borderRadius: "var(--r)", marginBottom: 16, textAlign: "center" }}>
                    Add {(500 - subtotal + 1).toLocaleString("en-EG")} EGP more for free shipping
                  </p>
                )}

                <button onClick={() => items.length > 0 && setStep("checkout")} disabled={items.length === 0}
                  className="btn btn-primary" style={{ width: "100%", padding: "14px", fontSize: ".9rem", opacity: items.length === 0 ? 0.5 : 1 }}>
                  Checkout →
                </button>
              </div>
            </div>
          </div>

        ) : (
          /* ── Checkout Step ── */
          <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 32, alignItems: "start" }}>
            <div>
              <h2 style={{ fontFamily: "var(--f-serif)", fontSize: "1.7rem", marginBottom: 24 }}>Shipping Details</h2>

              {/* Address Selection */}
              {addresses.length > 0 ? (
                <div style={{ marginBottom: 24 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <p style={{ fontSize: ".875rem", fontWeight: 600 }}>Delivery Address</p>
                    <button onClick={() => setShowAddressModal(true)} style={{ fontSize: ".78rem", color: "var(--c-accent)", background: "none", border: "none", cursor: "pointer", fontWeight: 500 }}>+ Add New</button>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {addresses.map(addr => (
                      <label key={addr.id} style={{
                        display: "flex", gap: 14, padding: "16px", borderRadius: "var(--r-lg)", cursor: "pointer",
                        border: `1.5px solid ${selectedAddress === addr.id ? "var(--c-accent)" : "var(--c-border2)"}`,
                        background: selectedAddress === addr.id ? "rgba(26,26,46,0.03)" : "var(--c-surface)",
                        transition: "all var(--t)",
                      }}>
                        <input type="radio" name="address" value={addr.id}
                          checked={selectedAddress === addr.id}
                          onChange={() => setSelectedAddress(addr.id)}
                          style={{ accentColor: "var(--c-accent)", marginTop: 3, flexShrink: 0 }} />
                        <div style={{ flex: 1 }}>
                          <p style={{ fontSize: ".875rem", fontWeight: 600, marginBottom: 3 }}>{addr.label} — {addr.full_name}</p>
                          <p style={{ fontSize: ".8rem", color: "var(--c-text2)", lineHeight: 1.5 }}>
                            {addr.address_line1}{addr.address_line2 ? `, ${addr.address_line2}` : ""}<br />
                            {addr.city}{addr.state ? `, ${addr.state}` : ""} — {addr.country}
                          </p>
                          <p style={{ fontSize: ".78rem", color: "var(--c-text3)", marginTop: 4 }}>{addr.phone}</p>
                        </div>
                        {addr.is_default && (
                          <span style={{ fontSize: ".65rem", background: "var(--c-accent)", color: "white", padding: "2px 8px", borderRadius: "var(--r)", height: "fit-content", fontWeight: 600 }}>DEFAULT</span>
                        )}
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <div style={{ padding: 20, background: "var(--c-amber-bg)", borderRadius: "var(--r-lg)", marginBottom: 24, border: "1px solid rgba(146,64,14,0.15)" }}>
                  <p style={{ fontSize: ".875rem", color: "var(--c-amber)", marginBottom: 12 }}>
                    No saved addresses. Add one to continue.
                  </p>
                  <button onClick={() => setShowAddressModal(true)} className="btn btn-secondary" style={{ padding: "8px 16px", fontSize: ".8rem" }}>
                    + Add Address
                  </button>
                </div>
              )}

              {/* Payment Method */}
              <div style={{ marginBottom: 24 }}>
                <p style={{ fontSize: ".875rem", fontWeight: 600, marginBottom: 12 }}>Payment Method</p>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {[
                    { value: "cod", label: "💵 Cash on Delivery", desc: "Pay when you receive your order" },
                    { value: "card", label: "💳 Credit / Debit Card", desc: "Visa, Mastercard accepted" },
                    { value: "wallet", label: "📱 Digital Wallet", desc: "Fawry, Vodafone Cash" },
                  ].map(pm => (
                    <label key={pm.value} style={{
                      display: "flex", gap: 12, padding: "14px 16px", borderRadius: "var(--r-lg)", cursor: "pointer",
                      border: `1.5px solid ${paymentMethod === pm.value ? "var(--c-accent)" : "var(--c-border2)"}`,
                      background: paymentMethod === pm.value ? "rgba(26,26,46,0.03)" : "var(--c-surface)",
                      transition: "all var(--t)",
                    }}>
                      <input type="radio" name="payment" value={pm.value}
                        checked={paymentMethod === pm.value}
                        onChange={() => setPaymentMethod(pm.value)}
                        style={{ accentColor: "var(--c-accent)", marginTop: 3 }} />
                      <div>
                        <p style={{ fontSize: ".875rem", fontWeight: 500 }}>{pm.label}</p>
                        <p style={{ fontSize: ".75rem", color: "var(--c-text3)", marginTop: 2 }}>{pm.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div>
                <p style={{ fontSize: ".875rem", fontWeight: 600, marginBottom: 8 }}>Order Notes <span style={{ fontWeight: 400, color: "var(--c-text3)" }}>(optional)</span></p>
                <textarea value={orderNotes} onChange={e => setOrderNotes(e.target.value)}
                  placeholder="Any special instructions for your order…"
                  rows={3} className="input" style={{ resize: "none", lineHeight: 1.6 }} />
              </div>
            </div>

            {/* Order summary sidebar */}
            <div style={{ position: "sticky", top: 80 }}>
              <div style={{ background: "var(--c-surface)", borderRadius: "var(--r-xl)", padding: 24, boxShadow: "var(--sh-md)", border: "1px solid var(--c-border)" }}>
                <h3 style={{ fontSize: ".95rem", fontWeight: 600, marginBottom: 16 }}>Order Summary</h3>
                <div style={{ maxHeight: 220, overflowY: "auto", marginBottom: 16, paddingRight: 4 }}>
                  {items.map(item => {
                    const unitPrice = Number(item.unit_price) || Number(item.product?.price) || 0;
                    return (
                      <div key={item.id} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "center" }}>
                        <img src={item.product?.images?.[0]?.image || "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=48&h=48&fit=crop"} alt="" style={{ width: 44, height: 44, borderRadius: "var(--r)", objectFit: "cover", flexShrink: 0 }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ fontSize: ".78rem", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{item.product?.name}</p>
                          <p style={{ fontSize: ".72rem", color: "var(--c-text3)" }}>×{item.quantity}</p>
                        </div>
                        <span style={{ fontSize: ".78rem", fontWeight: 600, flexShrink: 0 }}>{(unitPrice * item.quantity).toLocaleString("en-EG")} EGP</span>
                      </div>
                    );
                  })}
                </div>
                <div style={{ borderTop: "1px solid var(--c-border)", paddingTop: 12, marginBottom: 16 }}>
                  {discount > 0 && (
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".82rem", marginBottom: 6 }}>
                      <span style={{ color: "var(--c-text2)" }}>Discount</span>
                      <span style={{ color: "var(--c-green)", fontWeight: 500 }}>-{discount.toLocaleString("en-EG")} EGP</span>
                    </div>
                  )}
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".82rem", marginBottom: 10 }}>
                    <span style={{ color: "var(--c-text2)" }}>Shipping</span>
                    <span style={{ fontWeight: 500 }}>{shipping === 0 ? "Free" : `${shipping} EGP`}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: "1rem" }}>
                    <span>Total</span>
                    <span style={{ color: "var(--c-accent)" }}>{total.toLocaleString("en-EG")} EGP</span>
                  </div>
                </div>
                <button onClick={handlePlaceOrder} disabled={placing || !selectedAddress}
                  className="btn btn-primary" style={{ width: "100%", padding: "14px", fontSize: ".9rem", opacity: (!selectedAddress || placing) ? 0.7 : 1 }}>
                  {placing
                    ? <><div style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "white", borderRadius: "50%", animation: "spin .7s linear infinite" }} /> Placing Order…</>
                    : "Place Order 🎉"
                  }
                </button>
                <button onClick={() => setStep("cart")} style={{ width: "100%", background: "none", border: "none", color: "var(--c-text3)", fontSize: ".8rem", marginTop: 10, cursor: "pointer", transition: "color var(--t)" }}
                  onMouseEnter={e => e.currentTarget.style.color = "var(--c-text)"}
                  onMouseLeave={e => e.currentTarget.style.color = "var(--c-text3)"}
                >
                  ← Back to Cart
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add Address Modal */}
      {showAddressModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20, backdropFilter: "blur(6px)" }}
          onClick={e => e.target === e.currentTarget && setShowAddressModal(false)}>
          <div className="anim-scale-in" style={{ background: "var(--c-surface)", borderRadius: "var(--r-xl)", padding: 28, width: "100%", maxWidth: 480, maxHeight: "90vh", overflowY: "auto", boxShadow: "var(--sh-xl)" }}>
            <h3 style={{ fontFamily: "var(--f-serif)", fontSize: "1.2rem", marginBottom: 20 }}>New Delivery Address</h3>
            <div style={{ display: "grid", gap: 14 }}>
              {[
                { key: "label", label: "Label", placeholder: "Home / Work / Other" },
                { key: "full_name", label: "Full Name *", placeholder: "Recipient name" },
                { key: "phone", label: "Phone", placeholder: "+20 xxx xxx xxxx" },
                { key: "address_line1", label: "Address *", placeholder: "Street address, building" },
                { key: "address_line2", label: "Address Line 2", placeholder: "Apartment, floor (optional)" },
                { key: "city", label: "City *", placeholder: "Cairo" },
                { key: "postal_code", label: "Postal Code", placeholder: "11511" },
              ].map(f => (
                <div key={f.key}>
                  <label style={{ display: "block", fontSize: ".75rem", fontWeight: 600, color: "var(--c-text2)", marginBottom: 5 }}>{f.label}</label>
                  <input value={addressForm[f.key] || ""} onChange={e => setAddressForm(p => ({ ...p, [f.key]: e.target.value }))}
                    className="input" placeholder={f.placeholder} />
                </div>
              ))}
              <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: ".82rem" }}>
                <input type="checkbox" checked={addressForm.is_default} onChange={e => setAddressForm(p => ({ ...p, is_default: e.target.checked }))}
                  style={{ accentColor: "var(--c-accent)", width: 14, height: 14 }} />
                Set as default address
              </label>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 22 }}>
              <button onClick={handleSaveAddress} disabled={savingAddress} className="btn btn-primary" style={{ flex: 1, padding: 12 }}>
                {savingAddress ? "Saving…" : "Save Address"}
              </button>
              <button onClick={() => setShowAddressModal(false)} className="btn btn-secondary" style={{ flex: 1, padding: 12 }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
