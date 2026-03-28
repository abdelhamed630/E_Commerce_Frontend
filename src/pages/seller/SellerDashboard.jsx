import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore, useUIStore } from "../../store";
import { ordersAPI, productsAPI, authAPI } from "../../services/api";

const I = ({ d, s=16, c="currentColor", sw=1.6, fill="none" }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={fill} stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    {[].concat(d).map((p,i)=><path key={i} d={p}/>)}
  </svg>
);

const Badge = ({ status }) => {
  const map = {
    pending:    { bg:"var(--c-amber-bg)",  c:"var(--c-amber)" },
    confirmed:  { bg:"var(--c-blue-bg)",   c:"var(--c-blue)" },
    processing: { bg:"var(--c-purple-bg)", c:"var(--c-purple)" },
    shipped:    { bg:"var(--c-blue-bg)",   c:"var(--c-blue)" },
    delivered:  { bg:"var(--c-green-soft)",c:"var(--c-green)" },
    cancelled:  { bg:"var(--c-red-bg)",    c:"var(--c-red)" },
    active:     { bg:"var(--c-green-soft)",c:"var(--c-green)" },
    "out of stock":{ bg:"var(--c-bg2)",    c:"var(--c-text3)" },
  };
  const cfg = map[status?.toLowerCase()] || { bg:"var(--c-bg2)", c:"var(--c-text2)" };
  return (
    <span style={{ background:cfg.bg, color:cfg.c, fontSize:".68rem", fontWeight:700, padding:"3px 9px", borderRadius:"var(--r)", letterSpacing:".04em", textTransform:"capitalize" }}>
      {status}
    </span>
  );
};

const StatCard = ({ label, value, sub, icon, color, trend, delay=0 }) => (
  <div className="anim-fade-up hover-lift" style={{ animationDelay:`${delay}s`, background:"var(--c-surface)", borderRadius:"var(--r-xl)", padding:"22px 24px", boxShadow:"var(--sh-sm)", border:"1px solid var(--c-border)", position:"relative", overflow:"hidden" }}>
    <div style={{ position:"absolute", top:-20, right:-20, width:80, height:80, borderRadius:"50%", background:`${color}12` }}/>
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
      <div>
        <p style={{ fontSize:".72rem", color:"var(--c-text3)", fontWeight:600, textTransform:"uppercase", letterSpacing:".07em", marginBottom:8 }}>{label}</p>
        <p style={{ fontSize:"1.75rem", fontWeight:700, color:"var(--c-text)", lineHeight:1, marginBottom:4 }}>{value ?? "—"}</p>
        {sub && <p style={{ fontSize:".75rem", color: trend==="up" ? "var(--c-green)" : trend==="down" ? "var(--c-red)" : "var(--c-text3)" }}>{sub}</p>}
      </div>
      <div style={{ width:44, height:44, borderRadius:"var(--r-lg)", background:`${color}14`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
        <I d={icon} s={20} c={color}/>
      </div>
    </div>
  </div>
);

const Loader = () => (
  <div style={{ display:"flex", alignItems:"center", justifyContent:"center", padding:60 }}>
    <div style={{ width:32, height:32, border:"2.5px solid var(--c-bg3)", borderTopColor:"var(--c-accent)", borderRadius:"50%", animation:"spin .75s linear infinite" }}/>
  </div>
);

export default function SellerDashboard() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isSeller, isAdmin, logout } = useAuthStore();
  const { showToast } = useUIStore();

  const [section, setSection] = useState("dashboard");
  const [stats, setStats]     = useState(null);
  const [orders, setOrders]   = useState([]);
  const [products, setProducts] = useState([]);
  const [profile, setProfile]   = useState(null);
  const [loading, setLoading]   = useState({});
  const [orderFilter, setOrderFilter] = useState("all");
  const [productSearch, setProductSearch] = useState("");

  // Product form
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({ name:"", description:"", base_price:"", stock:"", category:"", image: null });
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    if (!isAuthenticated || (!isSeller() && !isAdmin())) {
      navigate("/login"); return;
    }
    fetchStats();
    fetchProfile();
    productsAPI.categories().then(d => setCategories(d.results || d)).catch(()=>{});
  }, []);

  useEffect(() => {
    if (section === "orders")   fetchOrders();
    if (section === "products") fetchProducts();
  }, [section]);

  const setLoad = (key, val) => setLoading(p => ({...p, [key]:val}));

  const fetchStats = async () => {
    setLoad("stats", true);
    try {
      const data = await ordersAPI.sellerDashboard();
      setStats(data);
    } catch { setStats(null); }
    setLoad("stats", false);
  };

  const fetchProfile = async () => {
    try { const p = await authAPI.getProfile(); setProfile(p); } catch {}
  };

  const fetchOrders = async () => {
    setLoad("orders", true);
    try {
      const data = await ordersAPI.sellerOrders();
      setOrders(data.results || data);
    } catch { showToast("Failed to load orders","error"); }
    setLoad("orders", false);
  };

  const fetchProducts = async () => {
    setLoad("products", true);
    try {
      const data = await productsAPI.myProducts();
      setProducts(data.results || data);
    } catch { showToast("Failed to load products","error"); }
    setLoad("products", false);
  };

  const handleUpdateOrderItem = async (itemId, newStatus) => {
    try {
      await ordersAPI.updateItem(itemId, { item_status: newStatus });
      fetchOrders();
      showToast("Order status updated!", "success");
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed to update", "error");
    }
  };

  const handleDeleteProduct = async (slug) => {
    if (!confirm("Delete this product?")) return;
    try {
      await productsAPI.remove(slug);
      fetchProducts();
      showToast("Product deleted", "info");
    } catch { showToast("Failed to delete", "error"); }
  };

  const handleSaveProduct = async () => {
    if (!productForm.name || !productForm.base_price) {
      showToast("Name and price are required", "error"); return;
    }
    try {
      const fd = new FormData();
      fd.append("name",        productForm.name);
      fd.append("base_price",  productForm.base_price);
      fd.append("stock",       productForm.stock || 0);
      fd.append("description", productForm.description || "");
      if (productForm.category)       fd.append("category",       productForm.category);
      if (productForm.discount_price) fd.append("discount_price", productForm.discount_price);
      if (productForm.image)          fd.append("image",           productForm.image);
      if (editingProduct) {
        await productsAPI.update(editingProduct, fd);
        showToast("Product updated!", "success");
      } else {
        await productsAPI.create(fd);
        showToast("Product created!", "success");
      }
      setShowProductForm(false);
      setEditingProduct(null);
      setProductForm({ name:"", description:"", base_price:"", stock:"", category:"", image: null });
      fetchProducts();
    } catch (err) {
      const d = err.response?.data;
      const msg = d?.detail || (typeof d === "object" ? Object.values(d).flat().join(" ") : null) || "Failed to save";
      showToast(msg, "error");
    }
  };

  const navItems = [
    { id:"dashboard", label:"Dashboard", icon:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z" },
    { id:"orders",    label:"Orders",    icon:"M9 11l3 3L22 4 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" },
    { id:"products",  label:"Products",  icon:"M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" },
    { id:"profile",   label:"Profile",   icon:"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" },
  ];

  const filteredOrders = orderFilter === "all" ? orders : orders.filter(o =>
    o.items?.some(i => i.item_status === orderFilter)
  );
  const filteredProducts = products.filter(p =>
    p.name?.toLowerCase().includes(productSearch.toLowerCase())
  );

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:"var(--c-bg)" }}>
      {/* Sidebar */}
      <aside style={{ width:220, background:"var(--c-accent)", display:"flex", flexDirection:"column", position:"fixed", height:"100vh", zIndex:100 }}>
        <div style={{ padding:"22px 18px 18px", borderBottom:"1px solid rgba(255,255,255,0.08)" }}>
          <Link to="/" style={{ display:"flex", alignItems:"center", gap:9, textDecoration:"none" }}>
            <div style={{ width:32, height:32, borderRadius:8, background:"rgba(255,255,255,0.1)", display:"flex", alignItems:"center", justifyContent:"center", border:"1px solid rgba(255,255,255,0.15)" }}>
              <span style={{ color:"white", fontFamily:"var(--f-serif)", fontSize:15 }}>L</span>
            </div>
            <div>
              <p style={{ color:"white", fontSize:".82rem", fontWeight:600 }}>Seller Hub</p>
              <p style={{ color:"rgba(255,255,255,0.4)", fontSize:".68rem" }}>Luxe Market</p>
            </div>
          </Link>
        </div>

        {/* Profile snippet */}
        <div style={{ padding:"14px 18px", borderBottom:"1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ display:"flex", alignItems:"center", gap:9 }}>
            <div style={{ width:34, height:34, borderRadius:"50%", background:"linear-gradient(135deg,rgba(255,255,255,0.2),rgba(255,255,255,0.05))", display:"flex", alignItems:"center", justifyContent:"center", color:"white", fontSize:".85rem", fontWeight:700, border:"1.5px solid rgba(255,255,255,0.2)" }}>
              {(profile?.full_name || profile?.email || "S")[0].toUpperCase()}
            </div>
            <div style={{ minWidth:0 }}>
              <p style={{ color:"white", fontSize:".8rem", fontWeight:500, overflow:"hidden", whiteSpace:"nowrap", textOverflow:"ellipsis" }}>
                {profile?.full_name || "Seller"}
              </p>
              <p style={{ color:"rgba(255,255,255,0.4)", fontSize:".68rem", overflow:"hidden", whiteSpace:"nowrap", textOverflow:"ellipsis" }}>
                {profile?.email}
              </p>
            </div>
          </div>
        </div>

        <nav style={{ flex:1, padding:"12px 10px" }}>
          {navItems.map(item => (
            <button key={item.id} onClick={()=>setSection(item.id)}
              style={{ display:"flex", alignItems:"center", gap:9, width:"100%", padding:"10px 12px", borderRadius:"var(--r)", background: section===item.id ? "rgba(255,255,255,0.12)" : "transparent", border:"none", color: section===item.id ? "white" : "rgba(255,255,255,0.55)", cursor:"pointer", fontSize:".82rem", fontWeight: section===item.id ? 500 : 400, transition:"all var(--t)", marginBottom:2, textAlign:"left" }}>
              <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                {item.icon.split(" M").map((seg,i)=><path key={i} d={i===0?seg:"M"+seg}/>)}
              </svg>
              {item.label}
            </button>
          ))}
        </nav>

        <div style={{ padding:"12px 10px", borderTop:"1px solid rgba(255,255,255,0.08)" }}>
          <Link to="/shop" style={{ display:"flex", alignItems:"center", gap:9, padding:"9px 12px", borderRadius:"var(--r)", color:"rgba(255,255,255,0.5)", fontSize:".8rem", textDecoration:"none", transition:"all var(--t)", marginBottom:4 }}
            onMouseEnter={e=>{e.currentTarget.style.background="rgba(255,255,255,0.08)";e.currentTarget.style.color="white"}}
            onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color="rgba(255,255,255,0.5)"}}>
            <I d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10" s={14} c="currentColor"/>
            View Shop
          </Link>
          <button onClick={logout} style={{ display:"flex", alignItems:"center", gap:9, width:"100%", padding:"9px 12px", borderRadius:"var(--r)", background:"transparent", border:"none", color:"rgba(255,255,255,0.5)", cursor:"pointer", fontSize:".8rem", transition:"all var(--t)", textAlign:"left" }}
            onMouseEnter={e=>{e.currentTarget.style.background="rgba(185,28,28,0.15)";e.currentTarget.style.color="#FCA5A5"}}
            onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color="rgba(255,255,255,0.5)"}}>
            <I d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9" s={14} c="currentColor"/>
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{ marginLeft:220, flex:1, padding:"28px 28px", minWidth:0 }}>

        {/* ── Dashboard ── */}
        {section === "dashboard" && (
          <div className="anim-fade-in">
            <div style={{ marginBottom:24 }}>
              <h1 style={{ fontFamily:"var(--f-serif)", fontSize:"1.7rem", fontWeight:400 }}>Dashboard</h1>
              <p style={{ color:"var(--c-text3)", fontSize:".82rem" }}>
                {new Date().toLocaleDateString("en-EG",{weekday:"long",year:"numeric",month:"long",day:"numeric"})}
              </p>
            </div>

            {loading.stats ? <Loader/> : (
              <>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:16, marginBottom:28 }}>
                  <StatCard delay={0}   label="Total Revenue"   value={stats ? `${Number(stats.all_time?.revenue||0).toLocaleString()} EGP` : null} icon="M12 1v22 M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" color="var(--c-green)" trend="up" sub={`This month: ${Number(stats?.this_month?.revenue||0).toLocaleString()} EGP`}/>
                  <StatCard delay={0.08} label="Total Orders"    value={stats?.all_time?.orders} icon="M9 11l3 3L22 4 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" color="var(--c-blue)" sub={`This month: ${stats?.this_month?.orders||0}`}/>
                  <StatCard delay={0.16} label="Pending Orders"  value={stats?.pending_orders} icon="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" color="var(--c-amber)" trend={stats?.pending_orders>5?"down":undefined}/>
                  <StatCard delay={0.24} label="Units Sold"      value={stats?.all_time?.units_sold} icon="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" color="var(--c-purple)"/>
                </div>

                {/* Revenue Chart */}
                {stats?.daily_revenue?.length > 0 && (
                  <div className="anim-fade-up d3" style={{ background:"var(--c-surface)", borderRadius:"var(--r-xl)", padding:"22px 24px", boxShadow:"var(--sh-sm)", border:"1px solid var(--c-border)", marginBottom:24 }}>
                    <h3 style={{ fontSize:".875rem", fontWeight:600, marginBottom:18 }}>Revenue — Last 30 Days</h3>
                    <div style={{ display:"flex", alignItems:"flex-end", gap:3, height:80 }}>
                      {stats.daily_revenue.map((d,i) => {
                        const max = Math.max(...stats.daily_revenue.map(x=>x.revenue), 1);
                        const h = Math.max(3, (d.revenue/max)*80);
                        return (
                          <div key={i} title={`${d.date}: ${d.revenue} EGP`}
                            style={{ flex:1, height:`${h}px`, background: d.revenue>0 ? "var(--c-accent)" : "var(--c-bg3)", borderRadius:"2px 2px 0 0", transition:"all var(--t)", opacity: d.revenue>0 ? 0.7+i/stats.daily_revenue.length*0.3 : 1, animation:`barGrow .6s ease ${i*0.02}s both`, cursor:"pointer" }}
                            onMouseEnter={e=>e.currentTarget.style.opacity="1"}
                            onMouseLeave={e=>e.currentTarget.style.opacity=d.revenue>0?String(0.7+i/stats.daily_revenue.length*0.3):"1"}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Top Products */}
                {stats?.top_products?.length > 0 && (
                  <div className="anim-fade-up d4" style={{ background:"var(--c-surface)", borderRadius:"var(--r-xl)", padding:"22px 24px", boxShadow:"var(--sh-sm)", border:"1px solid var(--c-border)" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
                      <h3 style={{ fontSize:".875rem", fontWeight:600 }}>Top Products</h3>
                      <button onClick={()=>setSection("products")} style={{ fontSize:".75rem", color:"var(--c-accent)", background:"none", border:"none", cursor:"pointer", fontWeight:500 }}>
                        View All →
                      </button>
                    </div>
                    <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                      {stats.top_products.map((p,i) => (
                        <div key={i} className="anim-fade-up" style={{ animationDelay:`${0.45+i*0.06}s`, display:"flex", alignItems:"center", gap:12 }}>
                          <div style={{ width:26, height:26, borderRadius:"50%", background:"var(--c-bg2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:".72rem", fontWeight:700, color:"var(--c-text3)", flexShrink:0 }}>{i+1}</div>
                          <div style={{ flex:1, minWidth:0 }}>
                            <p style={{ fontSize:".82rem", fontWeight:500, overflow:"hidden", whiteSpace:"nowrap", textOverflow:"ellipsis" }}>{p.product_name}</p>
                            <div style={{ display:"flex", gap:12, marginTop:2 }}>
                              <span style={{ fontSize:".72rem", color:"var(--c-text3)" }}>{p.units} units</span>
                              <span style={{ fontSize:".72rem", color:"var(--c-green)", fontWeight:500 }}>{Number(p.revenue).toLocaleString()} EGP</span>
                            </div>
                          </div>
                          <div style={{ width:80, height:5, background:"var(--c-bg2)", borderRadius:3, overflow:"hidden" }}>
                            <div style={{ height:"100%", width:`${(p.revenue/stats.top_products[0].revenue)*100}%`, background:"var(--c-accent)", borderRadius:3, transition:"width .8s ease", animationDelay:`${i*0.1}s` }}/>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ── Orders ── */}
        {section === "orders" && (
          <div className="anim-fade-in">
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
              <div>
                <h2 style={{ fontFamily:"var(--f-serif)", fontSize:"1.5rem", fontWeight:400 }}>Orders</h2>
                <p style={{ color:"var(--c-text3)", fontSize:".78rem" }}>{orders.length} total orders</p>
              </div>
              <button onClick={fetchOrders} className="btn btn-secondary" style={{ padding:"8px 14px", fontSize:".8rem", display:"flex", alignItems:"center", gap:6 }}>
                <I d="M23 4 23 10 17 10 M20.49 15a9 9 0 1 1-2.12-9.36L23 10" s={14}/>
                Refresh
              </button>
            </div>

            {/* Filter tabs */}
            <div style={{ display:"flex", gap:4, marginBottom:18, background:"var(--c-surface)", padding:4, borderRadius:"var(--r-lg)", width:"fit-content", boxShadow:"var(--sh-xs)" }}>
              {["all","pending","confirmed","processing","shipped","delivered","cancelled"].map(f => (
                <button key={f} onClick={()=>setOrderFilter(f)}
                  style={{ padding:"6px 14px", borderRadius:"var(--r)", border:"none", cursor:"pointer", fontSize:".75rem", fontWeight: orderFilter===f ? 600 : 400, background: orderFilter===f ? "var(--c-accent)" : "transparent", color: orderFilter===f ? "white" : "var(--c-text2)", transition:"all var(--t)", textTransform:"capitalize" }}>
                  {f}
                </button>
              ))}
            </div>

            {loading.orders ? <Loader/> : (
              <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                {filteredOrders.length === 0 ? (
                  <div style={{ textAlign:"center", padding:"60px 20px", background:"var(--c-surface)", borderRadius:"var(--r-xl)", boxShadow:"var(--sh-sm)" }}>
                    <div style={{ fontSize:"3rem", marginBottom:12 }}>📦</div>
                    <p style={{ color:"var(--c-text2)" }}>No orders found</p>
                  </div>
                ) : filteredOrders.map((order, i) => (
                  <div key={order.id} className="anim-fade-up" style={{ animationDelay:`${i*0.05}s`, background:"var(--c-surface)", borderRadius:"var(--r-xl)", padding:"18px 22px", boxShadow:"var(--sh-sm)", border:"1px solid var(--c-border)" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:12 }}>
                      <div>
                        <p style={{ fontSize:".9rem", fontWeight:600, fontFamily:"var(--f-mono)" }}>#{order.order_number}</p>
                        <p style={{ fontSize:".75rem", color:"var(--c-text3)", marginTop:2 }}>
                          {new Date(order.created_at).toLocaleDateString("en-EG",{year:"numeric",month:"short",day:"numeric"})}
                        </p>
                      </div>
                      <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                        <span style={{ fontSize:".9rem", fontWeight:700, color:"var(--c-accent)" }}>
                          {Number(order.total_price || order.total || 0).toLocaleString()} EGP
                        </span>
                      </div>
                    </div>

                    {/* Order Items */}
                    <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                      {order.items?.map(item => (
                        <div key={item.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 12px", background:"var(--c-bg)", borderRadius:"var(--r)", gap:12 }}>
                          <div style={{ flex:1, minWidth:0 }}>
                            <p style={{ fontSize:".82rem", fontWeight:500, overflow:"hidden", whiteSpace:"nowrap", textOverflow:"ellipsis" }}>{item.product_name}</p>
                            <p style={{ fontSize:".73rem", color:"var(--c-text3)" }}>×{item.quantity} · {Number(item.unit_price).toLocaleString()} EGP each</p>
                          </div>
                          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                            <Badge status={item.item_status}/>
                            {["pending","confirmed","processing"].includes(item.item_status) && (
                              <select value={item.item_status}
                                onChange={e=>handleUpdateOrderItem(item.id, e.target.value)}
                                style={{ fontSize:".75rem", padding:"4px 8px", borderRadius:"var(--r)", border:"1px solid var(--c-border2)", background:"var(--c-surface)", cursor:"pointer", outline:"none" }}>
                                <option value="pending">Pending</option>
                                <option value="confirmed">Confirmed</option>
                                <option value="processing">Processing</option>
                                <option value="shipped">Shipped</option>
                              </select>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Products ── */}
        {section === "products" && (
          <div className="anim-fade-in">
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
              <div>
                <h2 style={{ fontFamily:"var(--f-serif)", fontSize:"1.5rem", fontWeight:400 }}>My Products</h2>
                <p style={{ color:"var(--c-text3)", fontSize:".78rem" }}>{products.length} products</p>
              </div>
              <button onClick={()=>{ setShowProductForm(true); setEditingProduct(null); setProductForm({name:"",description:"",base_price:"",stock:"",category:"",image:null}); }}
                className="btn btn-primary" style={{ padding:"9px 18px", fontSize:".82rem", display:"flex", alignItems:"center", gap:6 }}>
                <I d="M12 5v14 M5 12h14" s={14} c="white"/>
                Add Product
              </button>
            </div>

            {/* Search */}
            <div style={{ position:"relative", marginBottom:18, maxWidth:320 }}>
              <div style={{ position:"absolute", left:11, top:"50%", transform:"translateY(-50%)" }}>
                <I d="M11 17.25a6.25 6.25 0 1 1 0-12.5 6.25 6.25 0 0 1 0 12.5zm10.25 3-4.5-4.5" s={15} c="var(--c-text3)"/>
              </div>
              <input value={productSearch} onChange={e=>setProductSearch(e.target.value)}
                placeholder="Search products..." className="input" style={{ paddingLeft:34, fontSize:".82rem" }}/>
            </div>

            {loading.products ? <Loader/> : (
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))", gap:16 }}>
                {filteredProducts.map((p,i) => {
                  const img = p.images?.[0]?.thumbnail || "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=200&h=200&fit=crop";
                  return (
                    <div key={p.id} className="anim-fade-up hover-lift" style={{ animationDelay:`${i*0.05}s`, background:"var(--c-surface)", borderRadius:"var(--r-xl)", overflow:"hidden", boxShadow:"var(--sh-sm)", border:"1px solid var(--c-border)" }}>
                      <div style={{ height:160, overflow:"hidden", background:"var(--c-bg2)", position:"relative" }}>
                        <img src={img} alt={p.name} style={{ width:"100%", height:"100%", objectFit:"cover", transition:"transform .5s ease" }}
                          onMouseEnter={e=>e.currentTarget.style.transform="scale(1.06)"}
                          onMouseLeave={e=>e.currentTarget.style.transform="scale(1)"}/>
                        <div style={{ position:"absolute", top:8, right:8 }}>
                          <span style={{ background: p.stock>0?"var(--c-green-soft)":"var(--c-red-bg)", color: p.stock>0?"var(--c-green)":"var(--c-red)", fontSize:".65rem", fontWeight:700, padding:"2px 7px", borderRadius:"var(--r)", border:`1px solid ${p.stock>0?"rgba(22,101,52,0.2)":"rgba(185,28,28,0.2)"}` }}>
                            {p.stock>0 ? `${p.stock} in stock` : "Out of stock"}
                          </span>
                        </div>
                      </div>
                      <div style={{ padding:"14px 16px" }}>
                        <p style={{ fontSize:".85rem", fontWeight:600, marginBottom:3, overflow:"hidden", whiteSpace:"nowrap", textOverflow:"ellipsis" }}>{p.name}</p>
                        <p style={{ fontSize:".75rem", color:"var(--c-text3)", marginBottom:10 }}>{p.category?.name}</p>
                        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                          <span style={{ fontSize:".95rem", fontWeight:700, color:"var(--c-accent)" }}>{Number(p.price).toLocaleString()} EGP</span>
                          <div style={{ display:"flex", gap:6 }}>
                            <button onClick={()=>{ setEditingProduct(p.slug); setProductForm({name:p.name,description:p.description||"",base_price:p.base_price||p.price||"",stock:p.variants?.[0]?.stock||"",category:p.category?.id||"",image:null}); setShowProductForm(true); }}
                              className="btn-icon" style={{ width:30, height:30 }}>
                              <I d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7 M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" s={13}/>
                            </button>
                            <button onClick={()=>handleDeleteProduct(p.slug)} style={{ width:30, height:30, borderRadius:"var(--r)", border:"none", background:"var(--c-red-bg)", color:"var(--c-red)", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", transition:"all var(--t)" }}
                              onMouseEnter={e=>e.currentTarget.style.background="var(--c-red-soft)"}
                              onMouseLeave={e=>e.currentTarget.style.background="var(--c-red-bg)"}>
                              <I d="M3 6h18 M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m5 0V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2" s={13} c="var(--c-red)"/>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {filteredProducts.length === 0 && (
                  <div style={{ gridColumn:"1/-1", textAlign:"center", padding:"60px 20px", background:"var(--c-surface)", borderRadius:"var(--r-xl)" }}>
                    <div style={{ fontSize:"3rem", marginBottom:12 }}>📦</div>
                    <p style={{ color:"var(--c-text2)", marginBottom:16 }}>No products yet</p>
                    <button onClick={()=>setShowProductForm(true)} className="btn btn-primary">Add Your First Product</button>
                  </div>
                )}
              </div>
            )}

            {/* Product Form Modal */}
            {showProductForm && (
              <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.5)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:1000, padding:20, backdropFilter:"blur(4px)" }}
                onClick={e=>e.target===e.currentTarget&&setShowProductForm(false)}>
                <div className="anim-scale-in" style={{ background:"var(--c-surface)", borderRadius:"var(--r-xl)", padding:28, width:"100%", maxWidth:480, boxShadow:"var(--sh-xl)", maxHeight:"90vh", overflowY:"auto" }}>
                  <h3 style={{ fontFamily:"var(--f-serif)", fontSize:"1.2rem", marginBottom:20 }}>
                    {editingProduct ? "Edit Product" : "New Product"}
                  </h3>
                  <div style={{ display:"grid", gap:14 }}>
                    {[
                      { key:"name",       label:"Product Name",    placeholder:"e.g. Premium Leather Jacket" },
                      { key:"base_price", label:"Price (EGP)",     placeholder:"0.00",  type:"number" },
                      { key:"stock",      label:"Stock Quantity",  placeholder:"0",     type:"number" },
                    ].map(f => (
                      <div key={f.key}>
                        <label style={{ display:"block", fontSize:".75rem", fontWeight:600, color:"var(--c-text2)", marginBottom:5 }}>{f.label}</label>
                        <input type={f.type||"text"} value={productForm[f.key]} onChange={e=>setProductForm(p=>({...p,[f.key]:e.target.value}))}
                          className="input" placeholder={f.placeholder}/>
                      </div>
                    ))}
                    {/* Image upload */}
                    <div>
                      <label style={{ display:"block", fontSize:".75rem", fontWeight:600, color:"var(--c-text2)", marginBottom:5 }}>Product Image</label>
                      <input type="file" accept="image/*" onChange={e=>setProductForm(p=>({...p,image:e.target.files[0]||null}))}
                        style={{ display:"block", width:"100%", padding:"8px 12px", border:"1px solid var(--c-border2)", borderRadius:"var(--r)", fontSize:".82rem", color:"var(--c-text2)", background:"var(--c-bg2)", cursor:"pointer" }}/>
                      {productForm.image && (
                        <div style={{ marginTop:8, display:"flex", alignItems:"center", gap:8 }}>
                          <img src={URL.createObjectURL(productForm.image)} alt="preview"
                            style={{ width:52, height:52, objectFit:"cover", borderRadius:"var(--r)", border:"1px solid var(--c-border)" }}/>
                          <span style={{ fontSize:".75rem", color:"var(--c-text2)" }}>{productForm.image.name}</span>
                        </div>
                      )}
                    </div>
                    <div>
                      <label style={{ display:"block", fontSize:".75rem", fontWeight:600, color:"var(--c-text2)", marginBottom:5 }}>Category</label>
                      <select value={productForm.category} onChange={e=>setProductForm(p=>({...p,category:e.target.value}))}
                        className="input">
                        <option value="">Select category</option>
                        {categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{ display:"block", fontSize:".75rem", fontWeight:600, color:"var(--c-text2)", marginBottom:5 }}>Description</label>
                      <textarea value={productForm.description} onChange={e=>setProductForm(p=>({...p,description:e.target.value}))}
                        className="input" rows={3} style={{ resize:"vertical" }} placeholder="Describe your product..."/>
                    </div>
                  </div>
                  <div style={{ display:"flex", gap:10, marginTop:20 }}>
                    <button onClick={handleSaveProduct} className="btn btn-primary" style={{ flex:1, padding:12 }}>
                      {editingProduct ? "Update Product" : "Create Product"}
                    </button>
                    <button onClick={()=>setShowProductForm(false)} className="btn btn-secondary" style={{ flex:1, padding:12 }}>Cancel</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Profile ── */}
        {section === "profile" && (
          <div className="anim-fade-in" style={{ maxWidth:520 }}>
            <h2 style={{ fontFamily:"var(--f-serif)", fontSize:"1.5rem", fontWeight:400, marginBottom:24 }}>Seller Profile</h2>
            <div style={{ background:"var(--c-surface)", borderRadius:"var(--r-xl)", padding:28, boxShadow:"var(--sh-sm)", border:"1px solid var(--c-border)" }}>
              <div style={{ display:"flex", alignItems:"center", gap:16, marginBottom:24, paddingBottom:20, borderBottom:"1px solid var(--c-border)" }}>
                <div style={{ width:56, height:56, borderRadius:"50%", background:"linear-gradient(135deg,var(--c-accent),#4a4a8a)", display:"flex", alignItems:"center", justifyContent:"center", color:"white", fontSize:"1.3rem", fontWeight:700, boxShadow:"var(--sh-md)" }}>
                  {(profile?.full_name||"S")[0].toUpperCase()}
                </div>
                <div>
                  <p style={{ fontSize:"1rem", fontWeight:600 }}>{profile?.full_name}</p>
                  <p style={{ fontSize:".82rem", color:"var(--c-text3)" }}>{profile?.email}</p>
                  <span style={{ background:"var(--c-gold-bg)", color:"var(--c-gold)", fontSize:".68rem", fontWeight:700, padding:"2px 8px", borderRadius:"var(--r)", border:"1px solid rgba(184,134,11,0.2)" }}>SELLER</span>
                </div>
              </div>
              {[
                { label:"Full Name", val:profile?.full_name },
                { label:"Email", val:profile?.email },
                { label:"Phone", val:profile?.phone_number || "Not set" },
                { label:"Member Since", val:profile?.created_at ? new Date(profile.created_at).toLocaleDateString("en-EG",{year:"numeric",month:"long"}) : "—" },
              ].map(f => (
                <div key={f.label} style={{ display:"flex", justifyContent:"space-between", padding:"10px 0", borderBottom:"1px solid var(--c-border)" }}>
                  <span style={{ fontSize:".8rem", color:"var(--c-text3)" }}>{f.label}</span>
                  <span style={{ fontSize:".85rem", fontWeight:500 }}>{f.val}</span>
                </div>
              ))}
              <Link to="/profile" className="btn btn-secondary" style={{ marginTop:20, width:"100%", padding:10, textAlign:"center", justifyContent:"center" }}>
                Edit Profile
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
