import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { productsAPI, cartAPI } from "../../services/api";
import { wishlistAPI, reviewsAPI } from "../../services/adminAPI";
import { useAuthStore, useUIStore, useCartStore } from "../../store";

const I = ({ d, s = 16, c = "currentColor", sw = 1.6, fill = "none" }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={fill} stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
    {[].concat(d).map((p, i) => <path key={i} d={p} />)}
  </svg>
);

const StarPicker = ({ value, onChange, size = 20 }) => (
  <div style={{ display: "flex", gap: 4 }}>
    {[1,2,3,4,5].map(i => (
      <button key={i} onClick={() => onChange(i)} style={{ background: "none", border: "none", cursor: "pointer", padding: 2 }}>
        <svg width={size} height={size} viewBox="0 0 24 24" fill={i <= value ? "var(--c-gold)" : "none"} stroke="var(--c-gold)" strokeWidth="1.5">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
      </button>
    ))}
  </div>
);

const StarDisplay = ({ rating, size = 14 }) => (
  <div style={{ display: "flex", gap: 2 }}>
    {[1,2,3,4,5].map(i => (
      <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={i <= Math.round(rating) ? "var(--c-gold)" : "none"} stroke="var(--c-gold)" strokeWidth="1.5">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
      </svg>
    ))}
  </div>
);

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const { showToast } = useUIStore();
  const { count: cartCount, setCount } = useCartStore();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [wished, setWished] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [tab, setTab] = useState("description");

  useEffect(() => {
    fetchProduct();
    fetchReviews();
    if (isAuthenticated) checkWishlist();
  }, [slug]);

  const fetchProduct = async () => {
    try {
      const data = await productsAPI.detail(slug);
      setProduct(data);
      if (data.variants?.length > 0) setSelectedVariant(data.variants[0]);
    } catch { navigate("/shop"); }
    finally { setLoading(false); }
  };

  const fetchReviews = async () => {
    try {
      const data = await reviewsAPI.list(slug);
      setReviews(data.results || data);
    } catch {}
  };

  const checkWishlist = async () => {
    try {
      const data = await wishlistAPI.check(slug);
      setWished(data.in_wishlist);
    } catch {}
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated) { navigate("/login"); return; }
    if (!product || product.stock === 0) return;
    setAdding(true);
    try {
      await cartAPI.add({ product_id: product.id, quantity: qty, variant_id: selectedVariant?.id });
      setCount(cartCount + qty);
      showToast(`Added ${qty > 1 ? `×${qty}` : ""} to cart! 🛒`, "success");
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed to add to cart", "error");
    }
    setTimeout(() => setAdding(false), 600);
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) { navigate("/login"); return; }
    try {
      await wishlistAPI.toggle(slug);
      setWished(p => !p);
    } catch {}
  };

  const handleReviewSubmit = async () => {
    if (!reviewForm.comment.trim()) return;
    setSubmittingReview(true);
    try {
      await reviewsAPI.create(slug, reviewForm);
      fetchReviews();
      setReviewForm({ rating: 5, comment: "" });
      setShowReviewForm(false);
      showToast("Review submitted!", "success");
    } catch (err) {
      showToast(err.response?.data?.detail || "Failed to submit review", "error");
    }
    setSubmittingReview(false);
  };

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ display: "flex", gap: 6 }}>
        {[0,1,2].map(i => <div key={i} style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--c-accent)", animation: `dotBlink 1.4s ease-in-out ${i*0.2}s infinite` }} />)}
      </div>
    </div>
  );

  if (!product) return null;

  const images = product.images?.length > 0 ? product.images.map(i => i.image) : [`https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&h=800&fit=crop`];
  const hasDiscount = product.discount_percent > 0;

  return (
    <div style={{ minHeight: "100vh", background: "var(--c-bg)", paddingBottom: 80 }}>
      {/* Breadcrumb */}
      <div style={{ background: "var(--c-surface)", borderBottom: "1px solid var(--c-border)", padding: "12px 0" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 24px" }}>
          <p style={{ fontSize: ".78rem", color: "var(--c-text3)" }}>
            <Link to="/" style={{ color: "inherit" }}>Home</Link>
            {" / "}
            <Link to="/shop" style={{ color: "inherit" }}>Shop</Link>
            {product.category && <>{" / "}<Link to={`/shop?category=${product.category.slug}`} style={{ color: "inherit" }}>{product.category.name}</Link></>}
            {" / "}
            <span style={{ color: "var(--c-text)" }}>{product.name}</span>
          </p>
        </div>
      </div>

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "36px 24px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 56, alignItems: "start" }}>
          {/* Images */}
          <div className="anim-fade-in">
            <div style={{ borderRadius: "var(--r-xl)", overflow: "hidden", background: "var(--c-bg2)", marginBottom: 12, position: "relative", aspectRatio: "1/1" }}>
              <img src={images[activeImg]} alt={product.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              {hasDiscount && (
                <div style={{ position: "absolute", top: 16, left: 16, background: "var(--c-red)", color: "white", padding: "4px 10px", borderRadius: "var(--r)", fontSize: ".75rem", fontWeight: 700 }}>
                  -{product.discount_percent}% OFF
                </div>
              )}
            </div>
            {images.length > 1 && (
              <div style={{ display: "flex", gap: 8 }}>
                {images.map((img, i) => (
                  <button key={i} onClick={() => setActiveImg(i)}
                    style={{ width: 72, height: 72, borderRadius: "var(--r)", overflow: "hidden", border: `2px solid ${i === activeImg ? "var(--c-accent)" : "transparent"}`, cursor: "pointer", padding: 0, transition: "border-color var(--t)" }}>
                    <img src={img} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="anim-slide-r">
            <p style={{ fontSize: ".72rem", color: "var(--c-text3)", letterSpacing: ".07em", textTransform: "uppercase", marginBottom: 8 }}>
              {product.category?.name}
              {product.seller && <> · <Link to={`/store/${product.seller.store_slug}`} style={{ color: "var(--c-gold)", fontWeight: 500 }}>{product.seller.store_name}</Link></>}
            </p>
            <h1 style={{ fontFamily: "var(--f-serif)", fontSize: "1.9rem", fontWeight: 400, lineHeight: 1.2, marginBottom: 12 }}>{product.name}</h1>

            {/* Rating */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
              <StarDisplay rating={product.average_rating || 0} />
              <span style={{ fontSize: ".82rem", color: "var(--c-text2)" }}>
                {Number(product.average_rating || 0).toFixed(1)} · {product.reviews_count || 0} reviews
              </span>
              <span style={{ color: "var(--c-border2)" }}>·</span>
              <span style={{ fontSize: ".82rem", color: "var(--c-text3)" }}>{product.total_sold || 0} sold</span>
            </div>

            {/* Price */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24, padding: "16px 20px", background: "var(--c-bg2)", borderRadius: "var(--r-lg)" }}>
              <span style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--c-accent)" }}>
                {Number(product.price).toLocaleString()} EGP
              </span>
              {hasDiscount && product.original_price && (
                <div>
                  <span style={{ fontSize: "1rem", color: "var(--c-text3)", textDecoration: "line-through", display: "block" }}>
                    {Number(product.original_price).toLocaleString()} EGP
                  </span>
                  <span style={{ fontSize: ".72rem", color: "var(--c-green)", fontWeight: 600 }}>
                    You save {(Number(product.original_price) - Number(product.price)).toLocaleString()} EGP
                  </span>
                </div>
              )}
            </div>

            {/* Variants */}
            {product.variants?.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <p style={{ fontSize: ".78rem", fontWeight: 600, marginBottom: 8, color: "var(--c-text2)" }}>
                  Select Option: <span style={{ color: "var(--c-text)", fontWeight: 500 }}>{selectedVariant?.name}</span>
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {product.variants.map(v => (
                    <button key={v.id} onClick={() => setSelectedVariant(v)}
                      style={{ padding: "7px 14px", borderRadius: "var(--r)", border: `1.5px solid ${selectedVariant?.id === v.id ? "var(--c-accent)" : "var(--c-border2)"}`, background: selectedVariant?.id === v.id ? "var(--c-accent)" : "var(--c-surface)", color: selectedVariant?.id === v.id ? "white" : "var(--c-text)", fontSize: ".8rem", cursor: "pointer", transition: "all var(--t)" }}>
                      {v.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity + Actions */}
            <div style={{ display: "flex", gap: 12, marginBottom: 20, alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", border: "1px solid var(--c-border2)", borderRadius: "var(--r)", overflow: "hidden" }}>
                <button onClick={() => setQty(p => Math.max(1, p - 1))} style={{ width: 36, height: 40, background: "var(--c-bg2)", border: "none", cursor: "pointer", fontSize: "1.2rem", transition: "background var(--t)" }}
                  onMouseEnter={e => e.currentTarget.style.background = "var(--c-bg3)"}
                  onMouseLeave={e => e.currentTarget.style.background = "var(--c-bg2)"}>−</button>
                <span style={{ width: 44, textAlign: "center", fontSize: ".9rem", fontWeight: 600 }}>{qty}</span>
                <button onClick={() => setQty(p => Math.min(product.stock || 99, p + 1))} style={{ width: 36, height: 40, background: "var(--c-bg2)", border: "none", cursor: "pointer", fontSize: "1.2rem", transition: "background var(--t)" }}
                  onMouseEnter={e => e.currentTarget.style.background = "var(--c-bg3)"}
                  onMouseLeave={e => e.currentTarget.style.background = "var(--c-bg2)"}>+</button>
              </div>
              <button onClick={handleAddToCart} disabled={adding || product.stock === 0}
                className="btn btn-primary"
                style={{ flex: 1, padding: "12px", fontSize: ".875rem", opacity: product.stock === 0 ? 0.5 : 1 }}>
                {adding ? "Adding..." : product.stock === 0 ? "Out of Stock" : "Add to Cart 🛒"}
              </button>
              <button onClick={handleWishlist}
                style={{ width: 44, height: 44, borderRadius: "var(--r)", border: `1.5px solid ${wished ? "var(--c-red)" : "var(--c-border2)"}`, background: wished ? "var(--c-red-bg)" : "var(--c-surface)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all var(--t)" }}>
                <svg width={18} height={18} viewBox="0 0 24 24" fill={wished ? "var(--c-red)" : "none"} stroke={wished ? "var(--c-red)" : "var(--c-text2)"} strokeWidth="2">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                </svg>
              </button>
            </div>

            {/* Stock status */}
            <div style={{ display: "flex", gap: 16, marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: ".8rem" }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: product.stock > 0 ? "var(--c-green)" : "var(--c-red)" }} />
                <span style={{ color: product.stock > 0 ? "var(--c-green)" : "var(--c-red)", fontWeight: 500 }}>
                  {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
                </span>
              </div>
              {product.product_type && (
                <span style={{ fontSize: ".8rem", color: "var(--c-text3)", padding: "2px 8px", background: "var(--c-bg2)", borderRadius: "var(--r)" }}>
                  {product.product_type}
                </span>
              )}
            </div>

            {/* Tags */}
            {product.tags?.length > 0 && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {product.tags.map(tag => (
                  <Link key={tag.id} to={`/shop?tag=${tag.slug}`}
                    style={{ fontSize: ".7rem", padding: "3px 10px", background: "var(--c-bg2)", color: "var(--c-text2)", borderRadius: "var(--r)", transition: "all var(--t)", textDecoration: "none" }}
                    onMouseEnter={e => { e.currentTarget.style.background = "var(--c-accent)"; e.currentTarget.style.color = "white"; }}
                    onMouseLeave={e => { e.currentTarget.style.background = "var(--c-bg2)"; e.currentTarget.style.color = "var(--c-text2)"; }}>
                    #{tag.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Tabs: Description / Reviews */}
        <div style={{ marginTop: 56 }}>
          <div style={{ display: "flex", borderBottom: "2px solid var(--c-border)", marginBottom: 32, gap: 0 }}>
            {[{ id: "description", label: "Description" }, { id: "reviews", label: `Reviews (${reviews.length})` }, { id: "shipping", label: "Shipping & Returns" }].map(t => (
              <button key={t.id} onClick={() => setTab(t.id)}
                style={{ padding: "12px 24px", background: "none", border: "none", cursor: "pointer", fontSize: ".875rem", fontWeight: tab === t.id ? 600 : 400, color: tab === t.id ? "var(--c-accent)" : "var(--c-text2)", borderBottom: `2px solid ${tab === t.id ? "var(--c-accent)" : "transparent"}`, marginBottom: -2, transition: "all var(--t)" }}>
                {t.label}
              </button>
            ))}
          </div>

          {tab === "description" && (
            <div className="anim-fade-in" style={{ maxWidth: 680 }}>
              <p style={{ color: "var(--c-text2)", lineHeight: 1.9, fontSize: ".9rem" }}>
                {product.description || "No description available."}
              </p>
            </div>
          )}

          {tab === "reviews" && (
            <div className="anim-fade-in">
              {/* Review Stats */}
              <div style={{ display: "flex", gap: 32, marginBottom: 32, padding: 24, background: "var(--c-surface)", borderRadius: "var(--r-lg)", boxShadow: "var(--sh-sm)", alignItems: "center" }}>
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: "3rem", fontWeight: 700, color: "var(--c-accent)", lineHeight: 1 }}>{Number(product.average_rating || 0).toFixed(1)}</div>
                  <StarDisplay rating={product.average_rating || 0} size={16} />
                  <p style={{ fontSize: ".78rem", color: "var(--c-text3)", marginTop: 4 }}>{reviews.length} reviews</p>
                </div>
                <div style={{ flex: 1 }}>
                  {[5,4,3,2,1].map(star => {
                    const count = reviews.filter(r => Math.round(r.rating) === star).length;
                    const pct = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                    return (
                      <div key={star} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                        <span style={{ fontSize: ".75rem", color: "var(--c-text3)", width: 14 }}>{star}</span>
                        <svg width={12} height={12} viewBox="0 0 24 24" fill="var(--c-gold)" stroke="var(--c-gold)" strokeWidth="1.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                        <div style={{ flex: 1, height: 6, background: "var(--c-bg2)", borderRadius: 3, overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${pct}%`, background: "var(--c-gold)", borderRadius: 3, transition: "width 0.6s ease" }} />
                        </div>
                        <span style={{ fontSize: ".73rem", color: "var(--c-text3)", width: 20 }}>{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Write Review */}
              {isAuthenticated && (
                <div style={{ marginBottom: 28 }}>
                  {!showReviewForm ? (
                    <button onClick={() => setShowReviewForm(true)} className="btn btn-secondary">
                      Write a Review
                    </button>
                  ) : (
                    <div style={{ background: "var(--c-surface)", borderRadius: "var(--r-lg)", padding: 24, boxShadow: "var(--sh-sm)", animation: "scaleIn .3s ease" }}>
                      <h3 style={{ fontSize: ".9rem", fontWeight: 600, marginBottom: 16 }}>Write Your Review</h3>
                      <div style={{ marginBottom: 14 }}>
                        <p style={{ fontSize: ".78rem", color: "var(--c-text2)", marginBottom: 8 }}>Rating</p>
                        <StarPicker value={reviewForm.rating} onChange={r => setReviewForm(p => ({ ...p, rating: r }))} />
                      </div>
                      <textarea value={reviewForm.comment} onChange={e => setReviewForm(p => ({ ...p, comment: e.target.value }))}
                        placeholder="Share your experience with this product..."
                        rows={4} className="input" style={{ resize: "vertical", marginBottom: 12 }} />
                      <div style={{ display: "flex", gap: 10 }}>
                        <button onClick={handleReviewSubmit} disabled={submittingReview} className="btn btn-primary" style={{ padding: "9px 20px" }}>
                          {submittingReview ? "Submitting..." : "Submit Review"}
                        </button>
                        <button onClick={() => setShowReviewForm(false)} className="btn btn-secondary" style={{ padding: "9px 20px" }}>Cancel</button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Reviews List */}
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {reviews.map((review, i) => (
                  <div key={review.id} className="anim-fade-up" style={{ animationDelay: `${i * 0.06}s`, background: "var(--c-surface)", borderRadius: "var(--r-lg)", padding: 20, boxShadow: "var(--sh-sm)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--c-accent)", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: ".8rem", fontWeight: 600 }}>
                          {(review.user?.full_name || review.user?.email || "U")[0].toUpperCase()}
                        </div>
                        <div>
                          <p style={{ fontSize: ".85rem", fontWeight: 500 }}>{review.user?.full_name || review.user?.email || "Anonymous"}</p>
                          <StarDisplay rating={review.rating} size={12} />
                        </div>
                      </div>
                      <span style={{ fontSize: ".73rem", color: "var(--c-text3)" }}>
                        {new Date(review.created_at).toLocaleDateString("en-EG", { year: "numeric", month: "short", day: "numeric" })}
                      </span>
                    </div>
                    <p style={{ fontSize: ".85rem", color: "var(--c-text2)", lineHeight: 1.6 }}>{review.comment}</p>
                    {review.seller_reply && (
                      <div style={{ marginTop: 12, padding: "12px 14px", background: "var(--c-bg2)", borderRadius: "var(--r)", borderLeft: "3px solid var(--c-accent)" }}>
                        <p style={{ fontSize: ".72rem", fontWeight: 600, color: "var(--c-accent)", marginBottom: 4 }}>Seller Reply</p>
                        <p style={{ fontSize: ".82rem", color: "var(--c-text2)" }}>{review.seller_reply}</p>
                      </div>
                    )}
                  </div>
                ))}
                {reviews.length === 0 && (
                  <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--c-text3)" }}>
                    <div style={{ fontSize: "2rem", marginBottom: 8 }}>⭐</div>
                    <p>No reviews yet. Be the first!</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "shipping" && (
            <div className="anim-fade-in" style={{ maxWidth: 600 }}>
              {[
                { icon: "🚚", title: "Standard Shipping", desc: "3-5 business days. Free on orders over 500 EGP." },
                { icon: "⚡", title: "Express Delivery", desc: "1-2 business days. Available in Cairo and Giza." },
                { icon: "🔄", title: "Returns & Exchanges", desc: "14-day return policy. Item must be unused in original packaging." },
                { icon: "🛡️", title: "Buyer Protection", desc: "100% secure checkout with full buyer protection guarantee." },
              ].map((item, i) => (
                <div key={i} style={{ display: "flex", gap: 16, padding: "20px 0", borderBottom: i < 3 ? "1px solid var(--c-border)" : "none" }}>
                  <div style={{ fontSize: "1.5rem" }}>{item.icon}</div>
                  <div>
                    <h4 style={{ fontSize: ".9rem", fontWeight: 600, marginBottom: 4 }}>{item.title}</h4>
                    <p style={{ fontSize: ".85rem", color: "var(--c-text2)" }}>{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
