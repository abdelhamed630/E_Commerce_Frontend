import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { productsAPI, cartAPI } from "../../services/api";
import { wishlistAPI } from "../../services/adminAPI";
import { useAuthStore, useUIStore, useCartStore } from "../../store";

/* ── Tiny SVG helper ── */
const I = ({ d, s = 16, c = "currentColor", sw = 1.6, fill = "none" }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={fill} stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    {[].concat(d).map((p, i) => <path key={i} d={p} />)}
  </svg>
);

const StarRating = ({ rating = 0, count = 0, size = 12 }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
    <div style={{ display: "flex", gap: 1 }}>
      {[1,2,3,4,5].map(i => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={i <= Math.round(rating) ? "var(--c-gold)" : "none"} stroke="var(--c-gold)" strokeWidth="1.5">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
      ))}
    </div>
    {count > 0 && <span style={{ fontSize: ".73rem", color: "var(--c-text3)" }}>({count})</span>}
  </div>
);

const Skeleton = () => (
  <div style={{ borderRadius: "var(--r-lg)", overflow: "hidden", background: "var(--c-surface)", boxShadow: "var(--sh-sm)" }}>
    <div style={{ height: 260, background: "linear-gradient(90deg,var(--c-bg2) 25%,var(--c-bg3) 50%,var(--c-bg2) 75%)", backgroundSize: "200% 100%", animation: "shimmer 1.5s infinite" }} />
    <div style={{ padding: "16px" }}>
      <div style={{ height: 12, background: "var(--c-bg2)", borderRadius: 4, marginBottom: 8, width: "60%", animation: "shimmer 1.5s infinite", backgroundSize: "200% 100%", backgroundImage: "linear-gradient(90deg,var(--c-bg2) 25%,var(--c-bg3) 50%,var(--c-bg2) 75%)" }} />
      <div style={{ height: 10, background: "var(--c-bg2)", borderRadius: 4, width: "80%", animation: "shimmer 1.5s infinite", backgroundSize: "200% 100%", backgroundImage: "linear-gradient(90deg,var(--c-bg2) 25%,var(--c-bg3) 50%,var(--c-bg2) 75%)" }} />
    </div>
  </div>
);

const ProductCard = ({ product, onAddToCart, wishlist, onToggleWishlist }) => {
  const [adding, setAdding] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const isWished = wishlist.has(product.slug);
  const img = product.images?.[0]?.image || product.thumbnail || `https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop&q=80`;
  const hasDiscount = product.discount_percent > 0;

  const handleAdd = async (e) => {
    e.preventDefault();
    setAdding(true);
    await onAddToCart(product);
    setTimeout(() => setAdding(false), 700);
  };

  return (
    <Link to={`/product/${product.slug}`} style={{ textDecoration: "none", display: "block" }}>
      <div className="product-card" style={{
        borderRadius: "var(--r-lg)", overflow: "hidden", background: "var(--c-surface)",
        boxShadow: "var(--sh-sm)", transition: "all var(--t)", cursor: "pointer",
        position: "relative"
      }}
        onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.boxShadow = "var(--sh-lg)"; }}
        onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "var(--sh-sm)"; }}
      >
        {/* Image */}
        <div style={{ position: "relative", height: 260, overflow: "hidden", background: "var(--c-bg2)" }}>
          {!imgLoaded && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg,var(--c-bg2) 25%,var(--c-bg3) 50%,var(--c-bg2) 75%)", backgroundSize: "200% 100%", animation: "shimmer 1.5s infinite" }} />}
          <img src={img} alt={product.name} onLoad={() => setImgLoaded(true)}
            style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 0.5s ease", display: imgLoaded ? "block" : "none" }}
            onMouseEnter={e => e.currentTarget.style.transform = "scale(1.06)"}
            onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
          />
          {/* Badges */}
          <div style={{ position: "absolute", top: 10, left: 10, display: "flex", flexDirection: "column", gap: 4 }}>
            {hasDiscount && (
              <span style={{ background: "var(--c-red)", color: "white", fontSize: ".65rem", fontWeight: 600, padding: "3px 7px", borderRadius: "var(--r)", letterSpacing: ".04em" }}>
                -{product.discount_percent}%
              </span>
            )}
            {product.is_featured && (
              <span style={{ background: "var(--c-gold)", color: "white", fontSize: ".65rem", fontWeight: 600, padding: "3px 7px", borderRadius: "var(--r)", letterSpacing: ".04em" }}>
                FEATURED
              </span>
            )}
          </div>
          {/* Wishlist */}
          <button onClick={e => { e.preventDefault(); onToggleWishlist(product.slug); }}
            style={{ position: "absolute", top: 10, right: 10, width: 32, height: 32, borderRadius: "50%", background: "rgba(255,255,255,0.9)", border: "none", display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)", transition: "all var(--t)", cursor: "pointer" }}
            onMouseEnter={e => e.currentTarget.style.transform = "scale(1.1)"}
            onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
          >
            <svg width={15} height={15} viewBox="0 0 24 24" fill={isWished ? "var(--c-red)" : "none"} stroke={isWished ? "var(--c-red)" : "var(--c-text2)"} strokeWidth="2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
          </button>
          {/* Quick Add */}
          <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, background: "linear-gradient(transparent, rgba(0,0,0,0.7))", padding: "24px 12px 12px", opacity: 0, transition: "opacity var(--t)" }}
            className="card-overlay"
          >
            <button onClick={handleAdd}
              style={{ width: "100%", padding: "8px", background: "white", color: "var(--c-accent)", border: "none", borderRadius: "var(--r)", fontSize: ".78rem", fontWeight: 600, cursor: "pointer", transition: "all var(--t)" }}
            >
              {adding ? "Adding..." : product.stock === 0 ? "Out of Stock" : "Add to Cart"}
            </button>
          </div>
        </div>
        {/* Info */}
        <div style={{ padding: "14px 16px 16px" }}>
          <p style={{ fontSize: ".68rem", color: "var(--c-text3)", marginBottom: 4, letterSpacing: ".04em", textTransform: "uppercase" }}>
            {product.category?.name || "Uncategorized"}
          </p>
          <h3 style={{ fontSize: ".875rem", fontFamily: "var(--f-sans)", fontWeight: 500, color: "var(--c-text)", marginBottom: 6, lineHeight: 1.3,
            overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
            {product.name}
          </h3>
          <StarRating rating={product.average_rating || 0} count={product.reviews_count || 0} />
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8 }}>
            <span style={{ fontSize: ".9rem", fontWeight: 600, color: "var(--c-text)" }}>
              {Number(product.price).toLocaleString()} EGP
            </span>
            {hasDiscount && (
              <span style={{ fontSize: ".78rem", color: "var(--c-text3)", textDecoration: "line-through" }}>
                {Number(product.original_price || product.price).toLocaleString()}
              </span>
            )}
          </div>
          {product.stock === 0 && (
            <p style={{ fontSize: ".7rem", color: "var(--c-red)", marginTop: 4, fontWeight: 500 }}>Out of stock</p>
          )}
        </div>
      </div>
    </Link>
  );
};

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuthStore();
  const { showToast } = useUIStore();
  const { count: cartCount, setCount } = useCartStore();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [wishlist, setWishlist] = useState(new Set());
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [filters, setFilters] = useState({
    search: searchParams.get("search") || "",
    category: searchParams.get("category") || "",
    ordering: searchParams.get("ordering") || "-created_at",
    on_sale: searchParams.get("on_sale") || "",
    featured: searchParams.get("featured") || "",
    min_price: searchParams.get("min_price") || "",
    max_price: searchParams.get("max_price") || "",
  });

  const searchRef = useRef(null);
  const PAGE_SIZE = 12;

  useEffect(() => {
    productsAPI.categories().then(d => setCategories(d.results || d)).catch(() => {});
    if (isAuthenticated) {
      wishlistAPI.list()
        .then(data => {
          const items = data.results || data || [];
          const slugs = items.map(i => i.product?.slug || i.slug).filter(Boolean);
          setWishlist(new Set(slugs));
        })
        .catch(() => {});
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchProducts();
  }, [filters, page]);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = { page, page_size: PAGE_SIZE, ...filters };
      Object.keys(params).forEach(k => !params[k] && delete params[k]);
      const data = await productsAPI.list(params);
      setProducts(data.results || data);
      setTotal(data.count || (data.results || data).length);
    } catch { setProducts([]); }
    finally { setLoading(false); }
  };

  const handleAddToCart = async (product) => {
    if (!isAuthenticated) { navigate("/login"); return; }
    if (product.stock === 0) return;
    try {
      await cartAPI.add({ product_id: product.id, quantity: 1 });
      setCount(cartCount + 1);
      showToast(`${product.name} added to cart! 🛒`, "success");
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed to add to cart", "error");
    }
  };

  const handleToggleWishlist = async (slug) => {
    if (!isAuthenticated) { navigate("/login"); return; }
    try {
      await wishlistAPI.toggle(slug);
      setWishlist(prev => {
        const next = new Set(prev);
        next.has(slug) ? next.delete(slug) : next.add(slug);
        return next;
      });
    } catch {}
  };

  const updateFilter = (key, val) => {
    setFilters(p => ({ ...p, [key]: val }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({ search: "", category: "", ordering: "-created_at", on_sale: "", featured: "", min_price: "", max_price: "" });
    setPage(1);
  };

  const sortOptions = [
    { val: "-created_at", label: "Newest First" },
    { val: "created_at", label: "Oldest First" },
    { val: "price", label: "Price: Low to High" },
    { val: "-price", label: "Price: High to Low" },
    { val: "-average_rating", label: "Top Rated" },
    { val: "-total_sold", label: "Best Sellers" },
  ];

  const hasActiveFilters = filters.category || filters.on_sale || filters.featured || filters.min_price || filters.max_price;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div style={{ minHeight: "100vh", background: "var(--c-bg)" }}>
      {/* Header */}
      <div style={{ background: "var(--c-accent)", padding: "48px 0 32px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: "-30%", right: "-5%", width: 400, height: 400, borderRadius: "50%", background: "rgba(255,255,255,0.03)" }} />
        <div style={{ position: "absolute", bottom: "-20%", left: "-3%", width: 300, height: 300, borderRadius: "50%", background: "rgba(255,255,255,0.02)" }} />
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 24px" }}>
          <p style={{ color: "rgba(255,255,255,0.5)", fontSize: ".78rem", letterSpacing: ".08em", textTransform: "uppercase", marginBottom: 6 }}>
            <Link to="/" style={{ color: "inherit", textDecoration: "none" }}>Home</Link> / Shop
          </p>
          <h1 style={{ fontFamily: "var(--f-serif)", color: "white", fontSize: "2.4rem", fontWeight: 400, marginBottom: 20 }}>
            Discover Our Collection
          </h1>
          {/* Search bar */}
          <div style={{ position: "relative", maxWidth: 520 }}>
            <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)" }}>
              <I d="M11 17.25a6.25 6.25 0 1 1 0-12.5 6.25 6.25 0 0 1 0 12.5zm10.25 3-4.5-4.5" s={17} c="rgba(255,255,255,0.5)" />
            </div>
            <input ref={searchRef} value={filters.search} onChange={e => updateFilter("search", e.target.value)}
              placeholder="Search products..."
              style={{ width: "100%", padding: "12px 14px 12px 44px", borderRadius: "var(--r-lg)", border: "1px solid rgba(255,255,255,0.15)", background: "rgba(255,255,255,0.1)", color: "white", fontSize: ".875rem", outline: "none", backdropFilter: "blur(10px)" }}
              onFocus={e => e.target.style.borderColor = "rgba(255,255,255,0.4)"}
              onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.15)"}
            />
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "28px 24px", display: "flex", gap: 28 }}>
        {/* Sidebar Filters */}
        <aside style={{
          width: 240, flexShrink: 0, display: window.innerWidth < 768 ? (sidebarOpen ? "block" : "none") : "block",
          position: "sticky", top: 20, height: "fit-content"
        }}>
          <div style={{ background: "var(--c-surface)", borderRadius: "var(--r-lg)", padding: 20, boxShadow: "var(--sh-sm)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ fontSize: ".875rem", fontWeight: 600 }}>Filters</h3>
              {hasActiveFilters && (
                <button onClick={clearFilters} style={{ fontSize: ".72rem", color: "var(--c-red)", background: "none", border: "none", cursor: "pointer", fontWeight: 500 }}>
                  Clear all
                </button>
              )}
            </div>

            {/* Categories */}
            <div style={{ marginBottom: 20 }}>
              <p style={{ fontSize: ".72rem", fontWeight: 600, color: "var(--c-text3)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 10 }}>Category</p>
              <button onClick={() => updateFilter("category", "")}
                style={{ display: "block", width: "100%", textAlign: "left", padding: "6px 10px", borderRadius: "var(--r)", fontSize: ".82rem", background: !filters.category ? "var(--c-accent)" : "transparent", color: !filters.category ? "white" : "var(--c-text2)", border: "none", cursor: "pointer", marginBottom: 2, transition: "all var(--t)" }}>
                All Categories
              </button>
              {categories.map(cat => (
                <button key={cat.id} onClick={() => updateFilter("category", cat.slug)}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "6px 10px", borderRadius: "var(--r)", fontSize: ".82rem", background: filters.category === cat.slug ? "var(--c-accent)" : "transparent", color: filters.category === cat.slug ? "white" : "var(--c-text2)", border: "none", cursor: "pointer", marginBottom: 2, transition: "all var(--t)" }}>
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Price Range */}
            <div style={{ marginBottom: 20 }}>
              <p style={{ fontSize: ".72rem", fontWeight: 600, color: "var(--c-text3)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 10 }}>Price Range (EGP)</p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <input value={filters.min_price} onChange={e => updateFilter("min_price", e.target.value)}
                  placeholder="Min" type="number" className="input" style={{ padding: "8px 10px", fontSize: ".8rem" }} />
                <input value={filters.max_price} onChange={e => updateFilter("max_price", e.target.value)}
                  placeholder="Max" type="number" className="input" style={{ padding: "8px 10px", fontSize: ".8rem" }} />
              </div>
            </div>

            {/* Special Filters */}
            <div>
              <p style={{ fontSize: ".72rem", fontWeight: 600, color: "var(--c-text3)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 10 }}>Special</p>
              {[{ key: "on_sale", label: "On Sale 🔥" }, { key: "featured", label: "Featured ⭐" }].map(({ key, label }) => (
                <label key={key} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", marginBottom: 8, fontSize: ".82rem", color: "var(--c-text2)" }}>
                  <input type="checkbox" checked={filters[key] === "true"} onChange={e => updateFilter(key, e.target.checked ? "true" : "")}
                    style={{ accentColor: "var(--c-accent)", width: 14, height: 14 }} />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </aside>

        {/* Main content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Toolbar */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, gap: 12, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button onClick={() => setSidebarOpen(p => !p)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", background: "var(--c-surface)", border: "1px solid var(--c-border2)", borderRadius: "var(--r)", fontSize: ".8rem", cursor: "pointer" }}>
                <I d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" s={15} />
                Filters {hasActiveFilters && <span style={{ background: "var(--c-accent)", color: "white", width: 16, height: 16, borderRadius: "50%", fontSize: ".65rem", display: "flex", alignItems: "center", justifyContent: "center" }}>!</span>}
              </button>
              <span style={{ fontSize: ".8rem", color: "var(--c-text3)" }}>
                {loading ? "Loading..." : `${total} products`}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: ".78rem", color: "var(--c-text3)" }}>Sort:</span>
              <select value={filters.ordering} onChange={e => updateFilter("ordering", e.target.value)}
                style={{ padding: "7px 12px", borderRadius: "var(--r)", border: "1px solid var(--c-border2)", background: "var(--c-surface)", fontSize: ".8rem", color: "var(--c-text)", cursor: "pointer", outline: "none" }}>
                {sortOptions.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {/* Grid */}
          {loading ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 20 }}>
              {Array(8).fill(0).map((_, i) => <Skeleton key={i} />)}
            </div>
          ) : products.length === 0 ? (
            <div style={{ textAlign: "center", padding: "80px 20px" }}>
              <div style={{ fontSize: "3rem", marginBottom: 16 }}>🛍️</div>
              <h3 style={{ fontFamily: "var(--f-serif)", fontSize: "1.4rem", marginBottom: 8 }}>No products found</h3>
              <p style={{ color: "var(--c-text2)", marginBottom: 20 }}>Try adjusting your filters or search term</p>
              <button onClick={clearFilters} className="btn btn-primary">Clear Filters</button>
            </div>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 20 }}>
                {products.map((p, i) => (
                  <div key={p.id} className="anim-fade-up" style={{ animationDelay: `${i * 0.04}s` }}>
                    <ProductCard product={p} onAddToCart={handleAddToCart} wishlist={wishlist} onToggleWishlist={handleToggleWishlist} />
                  </div>
                ))}
              </div>
              {/* Pagination */}
              {totalPages > 1 && (
                <div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: 40 }}>
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn btn-secondary" style={{ padding: "8px 14px", fontSize: ".8rem" }}>
                    ← Prev
                  </button>
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
                    return (
                      <button key={p} onClick={() => setPage(p)}
                        style={{ width: 36, height: 36, borderRadius: "var(--r)", border: "1px solid", borderColor: p === page ? "var(--c-accent)" : "var(--c-border2)", background: p === page ? "var(--c-accent)" : "var(--c-surface)", color: p === page ? "white" : "var(--c-text)", fontSize: ".8rem", cursor: "pointer" }}>
                        {p}
                      </button>
                    );
                  })}
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn btn-secondary" style={{ padding: "8px 14px", fontSize: ".8rem" }}>
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <style>{`
        .product-card:hover .card-overlay { opacity: 1 !important; }
      `}</style>
    </div>
  );
}
