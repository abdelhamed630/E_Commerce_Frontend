import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { wishlistAPI } from "../../services/adminAPI";

const BASE_URL = import.meta.env.VITE_API_URL?.replace("/api", "") || "http://localhost:8000";

function getImg(product) {
  const img = product?.primary_image;
  if (!img) return null;
  const url = img.image || img.thumbnail || img.url || "";
  if (!url) return null;
  return url.startsWith("http") ? url : `${BASE_URL}${url}`;
}

export default function WishlistPage() {
  const [items, setItems]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState({});
  const [adding, setAdding]   = useState({});
  const [toast, setToast]     = useState(null);
  const navigate = useNavigate();

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    wishlistAPI.list()
      .then(data => setItems(Array.isArray(data) ? data : []))
      .catch(() => showToast("Failed to load wishlist", "error"))
      .finally(() => setLoading(false));
  }, []);

  const handleRemove = async (slug) => {
    setRemoving(r => ({ ...r, [slug]: true }));
    try {
      await wishlistAPI.toggle(slug);
      setItems(prev => prev.filter(p => p.slug !== slug));
      showToast("Removed from wishlist");
    } catch {
      showToast("Could not remove item", "error");
    } finally {
      setRemoving(r => ({ ...r, [slug]: false }));
    }
  };

  const handleAddToCart = async (slug) => {
    setAdding(a => ({ ...a, [slug]: true }));
    try {
      // Need a variant — navigate to product detail for now if no default variant
      navigate(`/product/${slug}`);
    } finally {
      setAdding(a => ({ ...a, [slug]: false }));
    }
  };

  const s = {
    page:  { minHeight:"calc(100vh - 60px)", background:"var(--c-bg)", padding:"40px 24px" },
    wrap:  { maxWidth:1100, margin:"0 auto" },
    head:  { display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:32 },
    title: { fontFamily:"var(--f-serif)", fontSize:"1.6rem", color:"var(--c-text)", fontWeight:400 },
    grid:  { display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))", gap:20 },
    card:  { background:"var(--c-surface)", borderRadius:"var(--r-xl)", border:"1px solid var(--c-border)", overflow:"hidden", boxShadow:"var(--sh-sm)", transition:"transform var(--t), box-shadow var(--t)" },
    img:   { width:"100%", aspectRatio:"4/3", objectFit:"cover", background:"var(--c-bg2)", display:"block" },
    body:  { padding:"16px" },
    name:  { fontSize:".9rem", fontWeight:600, color:"var(--c-text)", marginBottom:6, textDecoration:"none", display:"block", lineHeight:1.4, overflow:"hidden", display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical" },
    price: { fontSize:"1rem", fontWeight:700, color:"var(--c-accent)", marginBottom:12 },
    orig:  { fontSize:".8rem", color:"var(--c-text3)", textDecoration:"line-through", marginLeft:6, fontWeight:400 },
    row:   { display:"flex", gap:8 },
    btn:   { flex:1, padding:"8px 0", borderRadius:"var(--r)", fontSize:".8rem", fontWeight:600, cursor:"pointer", border:"none", transition:"all var(--t)" },
    empty: { textAlign:"center", padding:"80px 24px", color:"var(--c-text2)" },
  };

  if (loading) return (
    <div style={s.page}>
      <div style={s.wrap}>
        <div style={{ display:"flex", gap:20, flexWrap:"wrap" }}>
          {[1,2,3,4].map(i => (
            <div key={i} style={{ width:240, borderRadius:"var(--r-xl)", overflow:"hidden", background:"var(--c-surface)", border:"1px solid var(--c-border)" }}>
              <div style={{ height:180, background:"var(--c-bg2)", animation:"pulse 1.4s ease-in-out infinite" }}/>
              <div style={{ padding:16 }}>
                <div style={{ height:14, background:"var(--c-bg2)", borderRadius:6, marginBottom:10, animation:"pulse 1.4s ease-in-out infinite" }}/>
                <div style={{ height:14, background:"var(--c-bg2)", borderRadius:6, width:"60%", animation:"pulse 1.4s ease-in-out infinite" }}/>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div style={s.page}>
      {toast && (
        <div style={{ position:"fixed", top:80, right:24, zIndex:9999, padding:"12px 20px", borderRadius:"var(--r)", background: toast.type==="error" ? "var(--c-red)" : "var(--c-green)", color:"white", fontSize:".85rem", fontWeight:600, boxShadow:"var(--sh-md)", animation:"scaleIn .2s ease" }}>
          {toast.msg}
        </div>
      )}
      <div style={s.wrap}>
        <div style={s.head}>
          <div>
            <h1 style={s.title}>My Wishlist</h1>
            <p style={{ fontSize:".85rem", color:"var(--c-text2)", marginTop:4 }}>{items.length} {items.length===1?"item":"items"} saved</p>
          </div>
          {items.length > 0 && (
            <Link to="/shop" style={{ fontSize:".85rem", color:"var(--c-accent)", textDecoration:"none", fontWeight:500 }}>
              Continue Shopping →
            </Link>
          )}
        </div>

        {items.length === 0 ? (
          <div style={s.empty}>
            <div style={{ fontSize:"3.5rem", marginBottom:20 }}>🤍</div>
            <h2 style={{ fontFamily:"var(--f-serif)", fontSize:"1.4rem", fontWeight:400, color:"var(--c-text)", marginBottom:12 }}>Your wishlist is empty</h2>
            <p style={{ marginBottom:28, lineHeight:1.7 }}>Save items you love to find them easily later.</p>
            <Link to="/shop" className="btn btn-primary" style={{ padding:"12px 32px" }}>
              Browse Shop
            </Link>
          </div>
        ) : (
          <div style={s.grid}>
            {items.map(product => {
              const img = getImg(product);
              const isOnSale = product.is_on_sale && product.discount_price;
              return (
                <div key={product.slug} style={s.card}
                  onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-3px)";e.currentTarget.style.boxShadow="var(--sh-md)"}}
                  onMouseLeave={e=>{e.currentTarget.style.transform="translateY(0)";e.currentTarget.style.boxShadow="var(--sh-sm)"}}>
                  <Link to={`/product/${product.slug}`}>
                    {img
                      ? <img src={img} alt={product.name} style={s.img} onError={e=>{ e.target.style.display="none"; e.target.nextSibling.style.display="flex"; }}/>
                      : null
                    }
                    <div style={{ ...s.img, display: img ? "none" : "flex", alignItems:"center", justifyContent:"center", fontSize:"2rem", color:"var(--c-text3)" }}>🛍️</div>
                  </Link>
                  <div style={s.body}>
                    <Link to={`/product/${product.slug}`} style={s.name}>{product.name}</Link>
                    <div style={s.price}>
                      {isOnSale
                        ? <>EGP {Number(product.discount_price).toLocaleString()}<span style={s.orig}>EGP {Number(product.base_price).toLocaleString()}</span></>
                        : <>EGP {Number(product.base_price || product.effective_price).toLocaleString()}</>
                      }
                    </div>
                    <div style={s.row}>
                      <button
                        onClick={() => handleAddToCart(product.slug)}
                        disabled={adding[product.slug]}
                        style={{ ...s.btn, background:"var(--c-accent)", color:"white" }}
                        onMouseEnter={e=>e.currentTarget.style.opacity=".88"}
                        onMouseLeave={e=>e.currentTarget.style.opacity="1"}>
                        {adding[product.slug] ? "..." : "View Product"}
                      </button>
                      <button
                        onClick={() => handleRemove(product.slug)}
                        disabled={removing[product.slug]}
                        style={{ ...s.btn, flex:"0 0 auto", padding:"8px 14px", background:"transparent", color:"var(--c-red)", border:"1px solid var(--c-red)" }}
                        onMouseEnter={e=>{e.currentTarget.style.background="var(--c-red)";e.currentTarget.style.color="white"}}
                        onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color="var(--c-red)"}}>
                        {removing[product.slug] ? "..." : "✕"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
