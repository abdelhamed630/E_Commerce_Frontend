import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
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

const ITEM_STATUS_COLORS = {
  pending:    { bg:"#fef3c7", color:"#92400e" },
  processing: { bg:"#ede9fe", color:"#5b21b6" },
  shipped:    { bg:"#dbeafe", color:"#1e40af" },
  delivered:  { bg:"#d1fae5", color:"#065f46" },
  cancelled:  { bg:"#fee2e2", color:"#991b1b" },
};

export default function OrderDetailPage() {
  const { orderNumber } = useParams();
  const navigate = useNavigate();
  const [order, setOrder]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [toast, setToast]     = useState(null);

  const showToast = (msg, type="success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    ordersAPI.detail(orderNumber)
      .then(setOrder)
      .catch(() => navigate("/orders", { replace:true }))
      .finally(() => setLoading(false));
  }, [orderNumber]);

  const handleCancel = async () => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    setCancelling(true);
    try {
      await ordersAPI.cancel(orderNumber);
      setOrder(o => ({ ...o, status:"cancelled" }));
      showToast("Order cancelled successfully");
    } catch (e) {
      showToast(e?.response?.data?.detail || "Cannot cancel this order", "error");
    } finally {
      setCancelling(false);
    }
  };

  const handleInvoice = async () => {
    try {
      const blob = await ordersAPI.invoice(orderNumber);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `invoice-${orderNumber}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch {
      showToast("Could not download invoice", "error");
    }
  };

  const s = {
    page:   { minHeight:"calc(100vh - 60px)", background:"var(--c-bg)", padding:"40px 24px" },
    wrap:   { maxWidth:860, margin:"0 auto" },
    back:   { display:"inline-flex", alignItems:"center", gap:6, fontSize:".82rem", color:"var(--c-text2)", textDecoration:"none", marginBottom:24, transition:"color var(--t)" },
    card:   { background:"var(--c-surface)", borderRadius:"var(--r-xl)", border:"1px solid var(--c-border)", marginBottom:20, overflow:"hidden", boxShadow:"var(--sh-sm)" },
    sec:    { padding:"20px 24px" },
    secHd:  { fontSize:".8rem", fontWeight:700, color:"var(--c-text3)", letterSpacing:".06em", textTransform:"uppercase", marginBottom:14 },
    badge:  { padding:"5px 14px", borderRadius:20, fontSize:".8rem", fontWeight:600 },
    row:    { display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:12 },
    label:  { fontSize:".8rem", color:"var(--c-text2)", marginBottom:3 },
    val:    { fontSize:".9rem", color:"var(--c-text)", fontWeight:500 },
    divider:{ borderTop:"1px solid var(--c-border)", margin:"0 24px" },
    irow:   { display:"flex", gap:14, alignItems:"flex-start", padding:"14px 0", borderBottom:"1px solid var(--c-border)" },
    iimg:   { width:60, height:60, borderRadius:"var(--r)", objectFit:"cover", border:"1px solid var(--c-border)", background:"var(--c-bg2)", flexShrink:0 },
    iname:  { fontSize:".9rem", fontWeight:600, color:"var(--c-text)", marginBottom:3 },
    iattr:  { fontSize:".75rem", color:"var(--c-text2)" },
    itotal: { fontSize:".9rem", fontWeight:700, color:"var(--c-text)", marginLeft:"auto", flexShrink:0 },
    logRow: { display:"flex", gap:14, padding:"10px 0" },
    logDot: { width:10, height:10, borderRadius:"50%", background:"var(--c-accent)", marginTop:5, flexShrink:0 },
    logTxt: { fontSize:".82rem", color:"var(--c-text)" },
    logDate:{ fontSize:".75rem", color:"var(--c-text3)", marginTop:2 },
    sumRow: { display:"flex", justifyContent:"space-between", marginBottom:10, fontSize:".88rem", color:"var(--c-text2)" },
    sumTot: { display:"flex", justifyContent:"space-between", fontSize:"1rem", fontWeight:700, color:"var(--c-text)", paddingTop:10, borderTop:"1px solid var(--c-border)" },
    acts:   { display:"flex", gap:10, flexWrap:"wrap" },
  };

  if (loading) return (
    <div style={s.page}>
      <div style={s.wrap}>
        <div style={{ height:200, background:"var(--c-surface)", borderRadius:"var(--r-xl)", border:"1px solid var(--c-border)", animation:"pulse 1.4s ease-in-out infinite" }}/>
      </div>
    </div>
  );

  if (!order) return null;

  const sc = STATUS_COLORS[order.status] || { bg:"var(--c-bg2)", color:"var(--c-text2)" };
  const canCancel = ["pending","confirmed"].includes(order.status);
  const date = new Date(order.created_at).toLocaleDateString("en-EG", { year:"numeric", month:"long", day:"numeric", hour:"2-digit", minute:"2-digit" });

  return (
    <div style={s.page}>
      {toast && (
        <div style={{ position:"fixed", top:80, right:24, zIndex:9999, padding:"12px 20px", borderRadius:"var(--r)", background:toast.type==="error"?"var(--c-red)":"var(--c-green)", color:"white", fontSize:".85rem", fontWeight:600, boxShadow:"var(--sh-md)", animation:"scaleIn .2s ease" }}>
          {toast.msg}
        </div>
      )}
      <div style={s.wrap}>
        <Link to="/orders" style={s.back}
          onMouseEnter={e=>e.currentTarget.style.color="var(--c-text)"}
          onMouseLeave={e=>e.currentTarget.style.color="var(--c-text2)"}>
          ← Back to Orders
        </Link>

        {/* Header */}
        <div style={s.card}>
          <div style={s.sec}>
            <div style={s.row}>
              <div>
                <div style={{ fontFamily:"var(--f-serif)", fontSize:"1.3rem", color:"var(--c-text)", marginBottom:4 }}>
                  Order #{order.order_number}
                </div>
                <div style={{ fontSize:".82rem", color:"var(--c-text2)" }}>{date}</div>
              </div>
              <span style={{ ...s.badge, background:sc.bg, color:sc.color }}>
                {order.status.charAt(0).toUpperCase()+order.status.slice(1)}
              </span>
            </div>
            <div style={{ ...s.acts, marginTop:20 }}>
              <button onClick={handleInvoice}
                style={{ padding:"8px 18px", borderRadius:"var(--r)", background:"var(--c-bg2)", color:"var(--c-text)", border:"1px solid var(--c-border)", fontSize:".82rem", fontWeight:600, cursor:"pointer", transition:"all var(--t)" }}
                onMouseEnter={e=>e.currentTarget.style.background="var(--c-bg3)"}
                onMouseLeave={e=>e.currentTarget.style.background="var(--c-bg2)"}>
                📄 Download Invoice
              </button>
              {canCancel && (
                <button onClick={handleCancel} disabled={cancelling}
                  style={{ padding:"8px 18px", borderRadius:"var(--r)", background:"transparent", color:"var(--c-red)", border:"1px solid var(--c-red)", fontSize:".82rem", fontWeight:600, cursor:cancelling?"not-allowed":"pointer", opacity: cancelling ? 0.6 : 1, transition:"all var(--t)" }}
                  onMouseEnter={e=>{ if(!cancelling){e.currentTarget.style.background="var(--c-red)";e.currentTarget.style.color="white"; }}}
                  onMouseLeave={e=>{ e.currentTarget.style.background="transparent";e.currentTarget.style.color="var(--c-red)"; }}>
                  {cancelling ? "Cancelling…" : "✕ Cancel Order"}
                </button>
              )}
            </div>
          </div>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
          {/* Shipping */}
          <div style={s.card}>
            <div style={s.sec}>
              <div style={s.secHd}>Shipping Address</div>
              <div style={s.val}>{order.shipping_name}</div>
              <div style={{ fontSize:".85rem", color:"var(--c-text2)", marginTop:6, lineHeight:1.7 }}>
                {order.shipping_phone}<br/>
                {order.shipping_address1}{order.shipping_address2 ? ", "+order.shipping_address2 : ""}<br/>
                {order.shipping_city}, {order.shipping_country}
              </div>
            </div>
          </div>

          {/* Payment */}
          <div style={s.card}>
            <div style={s.sec}>
              <div style={s.secHd}>Payment</div>
              <div style={{ ...s.row, alignItems:"center" }}>
                <div>
                  <div style={s.label}>Method</div>
                  <div style={s.val}>{order.payment_method?.replace("_"," ").toUpperCase()}</div>
                </div>
                <div>
                  <div style={s.label}>Status</div>
                  <span style={{ ...s.badge, fontSize:".75rem", background: order.payment_status==="paid"?"#d1fae5":"#fef3c7", color: order.payment_status==="paid"?"#065f46":"#92400e" }}>
                    {order.payment_status}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Items */}
        <div style={s.card}>
          <div style={s.sec}>
            <div style={s.secHd}>Items ({order.items?.length || 0})</div>
            {(order.items || []).map((item, i) => {
              const isc = ITEM_STATUS_COLORS[item.item_status] || { bg:"var(--c-bg2)", color:"var(--c-text2)" };
              const attrs = item.variant_attrs ? Object.entries(item.variant_attrs).map(([k,v])=>`${k}: ${v}`).join(" · ") : "";
              return (
                <div key={i} style={{ ...s.irow, borderBottom: i<order.items.length-1?"1px solid var(--c-border)":"none" }}>
                  {item.product_image
                    ? <img src={item.product_image} alt={item.product_name} style={s.iimg} onError={e=>e.target.style.display="none"}/>
                    : <div style={{ ...s.iimg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.4rem" }}>🛍️</div>
                  }
                  <div style={{ flex:1 }}>
                    <div style={s.iname}>{item.product_name}</div>
                    {attrs && <div style={s.iattr}>{attrs}</div>}
                    <div style={{ marginTop:6, display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
                      <span style={{ fontSize:".8rem", color:"var(--c-text2)" }}>Qty: {item.quantity} × EGP {Number(item.unit_price).toLocaleString()}</span>
                      <span style={{ ...s.badge, fontSize:".7rem", padding:"3px 10px", background:isc.bg, color:isc.color }}>
                        {item.item_status}
                      </span>
                      {item.tracking_number && (
                        <span style={{ fontSize:".75rem", color:"var(--c-text2)" }}>Track: {item.tracking_number}</span>
                      )}
                    </div>
                  </div>
                  <div style={s.itotal}>EGP {Number(item.total_price).toLocaleString()}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
          {/* Order Summary */}
          <div style={s.card}>
            <div style={s.sec}>
              <div style={s.secHd}>Order Summary</div>
              <div style={s.sumRow}><span>Subtotal</span><span>EGP {Number(order.subtotal).toLocaleString()}</span></div>
              {Number(order.discount_amount) > 0 && (
                <div style={{ ...s.sumRow, color:"var(--c-green)" }}><span>Discount{order.coupon_code?" ("+order.coupon_code+")":""}</span><span>- EGP {Number(order.discount_amount).toLocaleString()}</span></div>
              )}
              <div style={s.sumRow}><span>Shipping</span><span>{Number(order.shipping_cost)===0?"Free":"EGP "+Number(order.shipping_cost).toLocaleString()}</span></div>
              <div style={s.sumTot}><span>Total</span><span>EGP {Number(order.total).toLocaleString()}</span></div>
            </div>
          </div>

          {/* Status Log */}
          {order.status_logs?.length > 0 && (
            <div style={s.card}>
              <div style={s.sec}>
                <div style={s.secHd}>Order History</div>
                {order.status_logs.map((log, i) => (
                  <div key={i} style={s.logRow}>
                    <div style={s.logDot}/>
                    <div>
                      <div style={s.logTxt}>
                        <strong>{log.from_status||"New"}</strong> → <strong>{log.to_status}</strong>
                        {log.note && <span style={{ color:"var(--c-text2)" }}> · {log.note}</span>}
                      </div>
                      <div style={s.logDate}>{new Date(log.created_at).toLocaleString("en-EG")}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
