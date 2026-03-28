import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ordersAPI } from "../../services/api";

const STATUS_COLORS = {
  pending:    { bg:"#fef3c7", color:"#92400e" },
  confirmed:  { bg:"#dbeafe", color:"#1e40af" },
  processing: { bg:"#ede9fe", color:"#5b21b6" },
  shipped:    { bg:"#d1fae5", color:"#065f46" },
  delivered:  { bg:"#d1fae5", color:"#064e3b" },
  cancelled:  { bg:"#fee2e2", color:"#991b1b" },
  refunded:   { bg:"#f1f5f9", color:"#475569" },
};

const STATUS_ICONS = {
  pending:"⏳", confirmed:"✅", processing:"⚙️",
  shipped:"🚚", delivered:"📦", cancelled:"❌", refunded:"↩️",
};

export default function OrdersPage() {
  const [orders, setOrders]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    ordersAPI.list()
      .then(data => setOrders(Array.isArray(data) ? data : (data?.results || [])))
      .catch(() => setError("Failed to load orders"))
      .finally(() => setLoading(false));
  }, []);

  const s = {
    page:   { minHeight:"calc(100vh - 60px)", background:"var(--c-bg)", padding:"40px 24px" },
    wrap:   { maxWidth:900, margin:"0 auto" },
    head:   { marginBottom:32 },
    title:  { fontFamily:"var(--f-serif)", fontSize:"1.6rem", color:"var(--c-text)", fontWeight:400, marginBottom:6 },
    sub:    { fontSize:".85rem", color:"var(--c-text2)" },
    card:   { background:"var(--c-surface)", borderRadius:"var(--r-xl)", border:"1px solid var(--c-border)", marginBottom:16, overflow:"hidden", boxShadow:"var(--sh-sm)", transition:"box-shadow var(--t)", cursor:"pointer" },
    top:    { display:"flex", alignItems:"center", justifyContent:"space-between", padding:"16px 20px", borderBottom:"1px solid var(--c-border)" },
    num:    { fontWeight:700, fontSize:".95rem", color:"var(--c-text)" },
    date:   { fontSize:".8rem", color:"var(--c-text2)", marginTop:2 },
    badge:  { padding:"4px 12px", borderRadius:20, fontSize:".75rem", fontWeight:600 },
    body:   { padding:"16px 20px" },
    items:  { display:"flex", gap:10, flexWrap:"wrap", marginBottom:14 },
    imgWrap:{ width:52, height:52, borderRadius:"var(--r)", overflow:"hidden", border:"1px solid var(--c-border)", background:"var(--c-bg2)", flexShrink:0 },
    img:    { width:"100%", height:"100%", objectFit:"cover" },
    foot:   { display:"flex", alignItems:"center", justifyContent:"space-between" },
    total:  { fontWeight:700, fontSize:"1rem", color:"var(--c-text)" },
    link:   { fontSize:".82rem", color:"var(--c-accent)", textDecoration:"none", fontWeight:500 },
    empty:  { textAlign:"center", padding:"80px 24px", color:"var(--c-text2)" },
  };

  if (loading) return (
    <div style={s.page}>
      <div style={s.wrap}>
        {[1,2,3].map(i => (
          <div key={i} style={{ ...s.card, cursor:"default" }}>
            <div style={{ padding:"16px 20px", borderBottom:"1px solid var(--c-border)", display:"flex", justifyContent:"space-between" }}>
              <div style={{ height:14, width:120, background:"var(--c-bg2)", borderRadius:6, animation:"pulse 1.4s ease-in-out infinite" }}/>
              <div style={{ height:22, width:80, background:"var(--c-bg2)", borderRadius:20, animation:"pulse 1.4s ease-in-out infinite" }}/>
            </div>
            <div style={{ padding:"16px 20px" }}>
              <div style={{ height:52, width:52, background:"var(--c-bg2)", borderRadius:"var(--r)", animation:"pulse 1.4s ease-in-out infinite" }}/>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  if (error) return (
    <div style={s.page}>
      <div style={{ ...s.wrap, textAlign:"center", paddingTop:80 }}>
        <div style={{ fontSize:"2.5rem", marginBottom:16 }}>⚠️</div>
        <p style={{ color:"var(--c-text2)" }}>{error}</p>
        <button onClick={()=>window.location.reload()} className="btn btn-primary" style={{ marginTop:20 }}>Retry</button>
      </div>
    </div>
  );

  return (
    <div style={s.page}>
      <div style={s.wrap}>
        <div style={s.head}>
          <h1 style={s.title}>My Orders</h1>
          <p style={s.sub}>{orders.length} {orders.length===1?"order":"orders"} total</p>
        </div>

        {orders.length === 0 ? (
          <div style={s.empty}>
            <div style={{ fontSize:"3.5rem", marginBottom:20 }}>📦</div>
            <h2 style={{ fontFamily:"var(--f-serif)", fontSize:"1.4rem", fontWeight:400, color:"var(--c-text)", marginBottom:12 }}>No orders yet</h2>
            <p style={{ marginBottom:28, lineHeight:1.7 }}>When you place an order, it will appear here.</p>
            <Link to="/shop" className="btn btn-primary" style={{ padding:"12px 32px" }}>Start Shopping</Link>
          </div>
        ) : (
          orders.map(order => {
            const sc = STATUS_COLORS[order.status] || { bg:"var(--c-bg2)", color:"var(--c-text2)" };
            const icon = STATUS_ICONS[order.status] || "📋";
            const date = new Date(order.created_at).toLocaleDateString("en-EG", { year:"numeric", month:"short", day:"numeric" });
            return (
              <div key={order.order_number} style={s.card}
                onClick={() => navigate(`/orders/${order.order_number}`)}
                onMouseEnter={e=>e.currentTarget.style.boxShadow="var(--sh-md)"}
                onMouseLeave={e=>e.currentTarget.style.boxShadow="var(--sh-sm)"}>
                <div style={s.top}>
                  <div>
                    <div style={s.num}>Order #{order.order_number}</div>
                    <div style={s.date}>{date} · {order.items?.length || 0} item{order.items?.length!==1?"s":""}</div>
                  </div>
                  <span style={{ ...s.badge, background:sc.bg, color:sc.color }}>
                    {icon} {order.status.charAt(0).toUpperCase()+order.status.slice(1)}
                  </span>
                </div>
                <div style={s.body}>
                  <div style={s.items}>
                    {(order.items||[]).slice(0,5).map((item, i) => (
                      <div key={i} style={s.imgWrap} title={item.product_name}>
                        {item.product_image
                          ? <img src={item.product_image} alt={item.product_name} style={s.img} onError={e=>e.target.style.display="none"}/>
                          : <div style={{ ...s.img, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.2rem" }}>🛍️</div>
                        }
                      </div>
                    ))}
                    {(order.items||[]).length > 5 && (
                      <div style={{ ...s.imgWrap, display:"flex", alignItems:"center", justifyContent:"center", fontSize:".8rem", color:"var(--c-text2)", fontWeight:600 }}>
                        +{order.items.length - 5}
                      </div>
                    )}
                  </div>
                  <div style={s.foot}>
                    <div style={s.total}>EGP {Number(order.total).toLocaleString()}</div>
                    <span style={s.link}>View Details →</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
