import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { chatAPI } from "../../services/api";
import { useAuthStore } from "../../store";

export default function ChatPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [convos, setConvos]     = useState([]);
  const [messages, setMessages] = useState([]);
  const [active, setActive]     = useState(id ? Number(id) : null);
  const [text, setText]         = useState("");
  const [sending, setSending]   = useState(false);
  const [loading, setLoading]   = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const bottomRef = useRef(null);

  // Load conversations
  useEffect(() => {
    chatAPI.list()
      .then(data => {
        const list = Array.isArray(data) ? data : (data?.results || []);
        setConvos(list);
        // auto-open first if no id in url
        if (!id && list.length > 0) {
          setActive(list[0].id);
          navigate(`/chat/${list[0].id}`, { replace: true });
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Load messages when active changes
  useEffect(() => {
    if (!active) return;
    setLoadingMsgs(true);
    chatAPI.messages(active)
      .then(data => {
        const msgs = Array.isArray(data) ? data : (data?.messages || data?.results || []);
        setMessages(msgs);
      })
      .catch(() => {})
      .finally(() => setLoadingMsgs(false));
  }, [active]);

  // Scroll to bottom when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSelect = (convo) => {
    setActive(convo.id);
    navigate(`/chat/${convo.id}`, { replace: true });
    // mark unread visually
    setConvos(c => c.map(x => x.id===convo.id ? { ...x, unread_count:0 } : x));
  };

  const handleSend = async () => {
    const content = text.trim();
    if (!content || !active || sending) return;
    setSending(true);
    setText("");
    // Optimistic
    const temp = { id: Date.now(), sender: { id: user?.id, full_name: user?.full_name }, content, is_read: false, created_at: new Date().toISOString(), _pending: true };
    setMessages(m => [...m, temp]);
    try {
      const msg = await chatAPI.send(active, { content });
      setMessages(m => m.map(x => x.id===temp.id ? msg : x));
      setConvos(c => c.map(x => x.id===active ? { ...x, last_message:{ content:content.slice(0,60), created_at:msg.created_at, sender_name:user?.full_name } } : x));
    } catch {
      setMessages(m => m.filter(x => x.id !== temp.id));
      setText(content);
    } finally {
      setSending(false);
    }
  };

  const timeStr = (dateStr) => {
    const d = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now - d) / 86400000);
    if (diffDays === 0) return d.toLocaleTimeString("en-EG", { hour:"2-digit", minute:"2-digit" });
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7)  return d.toLocaleDateString("en-EG", { weekday:"short" });
    return d.toLocaleDateString("en-EG", { month:"short", day:"numeric" });
  };

  const activeConvo = convos.find(c => c.id === active);

  const s = {
    page: { display:"flex", height:"calc(100vh - 60px)", background:"var(--c-bg)" },
    sidebar: { width:300, borderRight:"1px solid var(--c-border)", background:"var(--c-surface)", display:"flex", flexDirection:"column", flexShrink:0 },
    sHead: { padding:"20px 16px", borderBottom:"1px solid var(--c-border)" },
    sTitle: { fontFamily:"var(--f-serif)", fontSize:"1.1rem", color:"var(--c-text)", fontWeight:400 },
    convoItem: { display:"flex", gap:11, padding:"12px 16px", cursor:"pointer", transition:"background var(--t)", borderBottom:"1px solid var(--c-border)" },
    avatar: { width:40, height:40, borderRadius:"50%", background:"linear-gradient(135deg,var(--c-accent),#4a4a8a)", display:"flex", alignItems:"center", justifyContent:"center", color:"white", fontSize:".8rem", fontWeight:700, flexShrink:0 },
    convoName: { fontSize:".88rem", fontWeight:600, color:"var(--c-text)", marginBottom:2 },
    convoPreview: { fontSize:".78rem", color:"var(--c-text2)", overflow:"hidden", whiteSpace:"nowrap", textOverflow:"ellipsis", maxWidth:170 },
    unreadBadge: { minWidth:18, height:18, borderRadius:9, background:"var(--c-accent)", color:"white", fontSize:".65rem", fontWeight:700, display:"flex", alignItems:"center", justifyContent:"center", padding:"0 4px" },
    main: { flex:1, display:"flex", flexDirection:"column", minWidth:0 },
    mHead: { padding:"16px 20px", borderBottom:"1px solid var(--c-border)", background:"var(--c-surface)", display:"flex", alignItems:"center", gap:12 },
    mTitle: { fontWeight:600, color:"var(--c-text)", fontSize:".95rem" },
    msgsArea: { flex:1, overflowY:"auto", padding:"20px", display:"flex", flexDirection:"column", gap:10 },
    bubble: (mine) => ({ maxWidth:"70%", alignSelf: mine ? "flex-end" : "flex-start", background: mine ? "var(--c-accent)" : "var(--c-surface)", color: mine ? "white" : "var(--c-text)", padding:"10px 14px", borderRadius: mine ? "18px 18px 4px 18px" : "18px 18px 18px 4px", fontSize:".88rem", lineHeight:1.5, boxShadow:"var(--sh-xs)", border: mine ? "none" : "1px solid var(--c-border)", opacity:1 }),
    msgTime: (mine) => ({ fontSize:".7rem", color: mine ? "rgba(255,255,255,0.6)" : "var(--c-text3)", marginTop:3, textAlign: mine ? "right" : "left" }),
    inputBar: { padding:"12px 16px", borderBottom:"none", borderTop:"1px solid var(--c-border)", background:"var(--c-surface)", display:"flex", gap:10, alignItems:"flex-end" },
    input: { flex:1, background:"var(--c-bg2)", border:"1px solid var(--c-border)", borderRadius:"var(--r-lg)", padding:"10px 14px", fontSize:".88rem", color:"var(--c-text)", outline:"none", resize:"none", fontFamily:"var(--f-sans)", lineHeight:1.5, maxHeight:120, overflowY:"auto", transition:"border-color var(--t)" },
    sendBtn: { padding:"10px 18px", borderRadius:"var(--r-lg)", background:"var(--c-accent)", color:"white", border:"none", fontWeight:700, fontSize:".85rem", cursor:"pointer", flexShrink:0, transition:"opacity var(--t)" },
    empty: { flex:1, display:"flex", alignItems:"center", justifyContent:"center", color:"var(--c-text2)", flexDirection:"column", gap:12 },
  };

  return (
    <div style={s.page}>
      {/* Sidebar */}
      <div style={s.sidebar}>
        <div style={s.sHead}>
          <div style={s.sTitle}>Messages</div>
          <div style={{ fontSize:".78rem", color:"var(--c-text2)", marginTop:3 }}>{convos.length} conversation{convos.length!==1?"s":""}</div>
        </div>
        <div style={{ overflowY:"auto", flex:1 }}>
          {loading ? (
            [1,2,3].map(i => (
              <div key={i} style={{ ...s.convoItem, cursor:"default" }}>
                <div style={{ ...s.avatar, animation:"pulse 1.4s ease-in-out infinite" }}/>
                <div style={{ flex:1 }}>
                  <div style={{ height:12, background:"var(--c-bg2)", borderRadius:4, marginBottom:6, animation:"pulse 1.4s ease-in-out infinite" }}/>
                  <div style={{ height:10, background:"var(--c-bg2)", borderRadius:4, width:"70%", animation:"pulse 1.4s ease-in-out infinite" }}/>
                </div>
              </div>
            ))
          ) : convos.length === 0 ? (
            <div style={{ padding:"40px 16px", textAlign:"center", color:"var(--c-text2)", fontSize:".85rem" }}>
              <div style={{ fontSize:"2rem", marginBottom:10 }}>💬</div>
              No conversations yet
            </div>
          ) : (
            convos.map(convo => {
              const isActive = convo.id === active;
              const other = user?.id === convo.buyer?.id ? convo.seller : convo.buyer;
              const initials = (other?.full_name || "?")[0].toUpperCase();
              return (
                <div key={convo.id}
                  style={{ ...s.convoItem, background: isActive ? "var(--c-bg2)" : "transparent" }}
                  onClick={() => handleSelect(convo)}
                  onMouseEnter={e => { if(!isActive) e.currentTarget.style.background="var(--c-bg2)"; }}
                  onMouseLeave={e => { if(!isActive) e.currentTarget.style.background="transparent"; }}>
                  <div style={s.avatar}>{initials}</div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <div style={{ ...s.convoName, fontWeight: convo.unread_count>0 ? 700 : 600 }}>{other?.full_name || other?.email}</div>
                      {convo.last_message && <div style={{ fontSize:".7rem", color:"var(--c-text3)", flexShrink:0 }}>{timeStr(convo.last_message.created_at)}</div>}
                    </div>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                      <div style={s.convoPreview}>{convo.last_message?.content || "No messages yet"}</div>
                      {convo.unread_count > 0 && <div style={s.unreadBadge}>{convo.unread_count}</div>}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Main area */}
      <div style={s.main}>
        {!active ? (
          <div style={s.empty}>
            <div style={{ fontSize:"3rem" }}>💬</div>
            <div style={{ fontFamily:"var(--f-serif)", fontSize:"1.2rem", color:"var(--c-text)", fontWeight:400 }}>Select a conversation</div>
            <div style={{ fontSize:".85rem" }}>Choose a conversation from the left to start chatting</div>
          </div>
        ) : (
          <>
            <div style={s.mHead}>
              {(() => {
                const other = user?.id === activeConvo?.buyer?.id ? activeConvo?.seller : activeConvo?.buyer;
                const initials = (other?.full_name || "?")[0].toUpperCase();
                return (
                  <>
                    <div style={{ ...s.avatar, width:34, height:34, fontSize:".75rem" }}>{initials}</div>
                    <div>
                      <div style={s.mTitle}>{other?.full_name || other?.email}</div>
                      {activeConvo?.order_number && <div style={{ fontSize:".75rem", color:"var(--c-text2)" }}>Order #{activeConvo.order_number}</div>}
                    </div>
                  </>
                );
              })()}
            </div>

            <div style={s.msgsArea}>
              {loadingMsgs ? (
                <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                  {[1,2,3].map(i => (
                    <div key={i} style={{ alignSelf: i%2===0 ? "flex-end" : "flex-start", width:200, height:44, background:"var(--c-surface)", borderRadius:18, animation:"pulse 1.4s ease-in-out infinite", border:"1px solid var(--c-border)" }}/>
                  ))}
                </div>
              ) : messages.length === 0 ? (
                <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", color:"var(--c-text2)", fontSize:".85rem", flexDirection:"column", gap:8 }}>
                  <div style={{ fontSize:"2rem" }}>👋</div>
                  Start the conversation!
                </div>
              ) : (
                messages.map(msg => {
                  const mine = msg.sender?.id === user?.id;
                  return (
                    <div key={msg.id} style={{ display:"flex", flexDirection:"column", alignSelf: mine ? "flex-end" : "flex-start", maxWidth:"70%", opacity: msg._pending ? 0.65 : 1 }}>
                      {!mine && <div style={{ fontSize:".72rem", color:"var(--c-text3)", marginBottom:3, paddingLeft:4 }}>{msg.sender?.full_name}</div>}
                      <div style={s.bubble(mine)}>{msg.content}</div>
                      <div style={s.msgTime(mine)}>{timeStr(msg.created_at)}{msg._pending ? " · Sending…" : ""}</div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef}/>
            </div>

            <div style={s.inputBar}>
              <textarea
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={e => { if(e.key==="Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }}}
                placeholder="Type a message… (Enter to send)"
                rows={1}
                style={s.input}
                onFocus={e => e.currentTarget.style.borderColor="var(--c-accent)"}
                onBlur={e => e.currentTarget.style.borderColor="var(--c-border)"}
              />
              <button onClick={handleSend} disabled={!text.trim() || sending}
                style={{ ...s.sendBtn, opacity: (!text.trim() || sending) ? 0.5 : 1, cursor: (!text.trim() || sending) ? "not-allowed" : "pointer" }}>
                {sending ? "…" : "Send"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
