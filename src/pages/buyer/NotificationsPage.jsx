import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { notificationsAPI } from "../../services/adminAPI";

const TYPE_ICONS = {
  order_placed:    "🛍️",
  order_confirmed: "✅",
  order_shipped:   "🚚",
  order_delivered: "📦",
  order_cancelled: "❌",
  new_message:     "💬",
  new_review:      "⭐",
  seller_approved: "🏪",
  seller_rejected: "❌",
  promo:           "🎁",
};

export default function NotificationsPage() {
  const [notifs, setNotifs]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    notificationsAPI.list()
      .then(data => setNotifs(Array.isArray(data) ? data : (data?.results || [])))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleMarkAll = async () => {
    setMarking(true);
    try {
      await notificationsAPI.markAllRead();
      setNotifs(n => n.map(x => ({ ...x, is_read: true })));
    } catch {}
    setMarking(false);
  };

  const handleClick = async (notif) => {
    if (!notif.is_read) {
      notificationsAPI.markRead(notif.id).catch(() => {});
      setNotifs(n => n.map(x => x.id === notif.id ? { ...x, is_read: true } : x));
    }
    if (notif.link) navigate(notif.link);
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await notificationsAPI.remove(id);
      setNotifs(n => n.filter(x => x.id !== id));
    } catch {}
  };

  const unread = notifs.filter(n => !n.is_read).length;

  const s = {
    page:  { minHeight:"calc(100vh - 60px)", background:"var(--c-bg)", padding:"40px 24px" },
    wrap:  { maxWidth:700, margin:"0 auto" },
    head:  { display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:28 },
    title: { fontFamily:"var(--f-serif)", fontSize:"1.6rem", color:"var(--c-text)", fontWeight:400 },
    sub:   { fontSize:".82rem", color:"var(--c-text2)", marginTop:4 },
    markBtn:{ padding:"8px 16px", borderRadius:"var(--r)", background:"var(--c-bg2)", color:"var(--c-text2)", border:"1px solid var(--c-border)", fontSize:".8rem", fontWeight:600, cursor:"pointer", transition:"all var(--t)" },
    item:  { display:"flex", gap:14, padding:"16px 20px", borderRadius:"var(--r-xl)", marginBottom:8, cursor:"pointer", transition:"background var(--t), box-shadow var(--t)", position:"relative" },
    icon:  { width:40, height:40, borderRadius:"50%", background:"var(--c-bg2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.1rem", flexShrink:0 },
    body:  { flex:1, minWidth:0 },
    ttl:   { fontSize:".9rem", fontWeight:600, color:"var(--c-text)", marginBottom:3 },
    msg:   { fontSize:".82rem", color:"var(--c-text2)", lineHeight:1.5 },
    time:  { fontSize:".75rem", color:"var(--c-text3)", marginTop:4 },
    dot:   { width:8, height:8, borderRadius:"50%", background:"var(--c-accent)", flexShrink:0, marginTop:6 },
    del:   { position:"absolute", top:10, right:12, background:"transparent", border:"none", color:"var(--c-text3)", fontSize:"1rem", cursor:"pointer", padding:4, borderRadius:4, opacity:0, transition:"opacity var(--t)" },
    empty: { textAlign:"center", padding:"80px 24px", color:"var(--c-text2)" },
  };

  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString("en-EG", { month:"short", day:"numeric" });
  };

  if (loading) return (
    <div style={s.page}>
      <div style={s.wrap}>
        {[1,2,3,4].map(i => (
          <div key={i} style={{ display:"flex", gap:14, padding:"16px 20px", marginBottom:8, background:"var(--c-surface)", borderRadius:"var(--r-xl)", border:"1px solid var(--c-border)" }}>
            <div style={{ width:40, height:40, borderRadius:"50%", background:"var(--c-bg2)", animation:"pulse 1.4s ease-in-out infinite", flexShrink:0 }}/>
            <div style={{ flex:1 }}>
              <div style={{ height:14, background:"var(--c-bg2)", borderRadius:6, marginBottom:8, animation:"pulse 1.4s ease-in-out infinite" }}/>
              <div style={{ height:12, background:"var(--c-bg2)", borderRadius:6, width:"75%", animation:"pulse 1.4s ease-in-out infinite" }}/>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div style={s.page}>
      <div style={s.wrap}>
        <div style={s.head}>
          <div>
            <h1 style={s.title}>Notifications</h1>
            <p style={s.sub}>{unread > 0 ? `${unread} unread` : "All caught up!"}</p>
          </div>
          {unread > 0 && (
            <button style={s.markBtn} disabled={marking} onClick={handleMarkAll}
              onMouseEnter={e=>e.currentTarget.style.background="var(--c-bg3)"}
              onMouseLeave={e=>e.currentTarget.style.background="var(--c-bg2)"}>
              {marking ? "Marking…" : "Mark all read"}
            </button>
          )}
        </div>

        {notifs.length === 0 ? (
          <div style={s.empty}>
            <div style={{ fontSize:"3rem", marginBottom:16 }}>🔔</div>
            <h2 style={{ fontFamily:"var(--f-serif)", fontSize:"1.3rem", fontWeight:400, color:"var(--c-text)", marginBottom:10 }}>No notifications yet</h2>
            <p>We'll notify you about orders, messages, and promotions.</p>
          </div>
        ) : (
          notifs.map(notif => {
            const icon = TYPE_ICONS[notif.type] || "🔔";
            const isUnread = !notif.is_read;
            return (
              <div key={notif.id}
                style={{ ...s.item, background: isUnread ? "var(--c-surface)" : "transparent", border:`1px solid ${isUnread ? "var(--c-border)" : "transparent"}`, boxShadow: isUnread ? "var(--sh-sm)" : "none" }}
                onClick={() => handleClick(notif)}
                onMouseEnter={e => {
                  e.currentTarget.style.background = "var(--c-surface)";
                  e.currentTarget.style.boxShadow = "var(--sh-sm)";
                  e.currentTarget.querySelector(".del-btn").style.opacity = "1";
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = isUnread ? "var(--c-surface)" : "transparent";
                  e.currentTarget.style.boxShadow = isUnread ? "var(--sh-sm)" : "none";
                  e.currentTarget.querySelector(".del-btn").style.opacity = "0";
                }}>
                <div style={{ ...s.icon, background: isUnread ? "rgba(26,26,46,0.06)" : "var(--c-bg2)" }}>{icon}</div>
                <div style={s.body}>
                  <div style={{ ...s.ttl, fontWeight: isUnread ? 700 : 500 }}>{notif.title}</div>
                  <div style={s.msg}>{notif.body}</div>
                  <div style={s.time}>{timeAgo(notif.created_at)}</div>
                </div>
                {isUnread && <div style={s.dot}/>}
                <button className="del-btn" style={s.del} onClick={(e) => handleDelete(e, notif.id)}
                  title="Delete notification">✕</button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
