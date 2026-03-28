import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authAPI as authService } from "../../services/api";
import { useAuthStore } from "../../store";

const Logo = () => (
  <Link to="/" style={{ display:"inline-flex", alignItems:"center", gap:10, marginBottom:28, textDecoration:"none" }}>
    <div style={{ width:34, height:34, background:"var(--c-accent)", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
      <span style={{ color:"white", fontFamily:"var(--f-serif)", fontSize:16 }}>L</span>
    </div>
    <span style={{ fontFamily:"var(--f-serif)", fontSize:"1.1rem", color:"var(--c-text)", letterSpacing:".06em" }}>Luxe Market</span>
  </Link>
);

const FieldIcon = ({ label, name, type="text", value, onChange, error, placeholder, icon, right }) => (
  <div>
    <label style={{ display:"block", fontSize:".7rem", color:"var(--c-text2)", fontWeight:500, marginBottom:6, textTransform:"uppercase", letterSpacing:".06em" }}>{label}</label>
    <div style={{ position:"relative" }}>
      {icon && <div style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", color:"var(--c-text3)", pointerEvents:"none", display:"flex" }}>{icon}</div>}
      <input className={`input ${error?"error":""}`} type={type} name={name} value={value} onChange={onChange}
        placeholder={placeholder} style={{ paddingLeft: icon?"38px":"13px", paddingRight: right?"38px":"13px" }}/>
      {right && <div style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)" }}>{right}</div>}
    </div>
    {error && <p style={{ marginTop:5, fontSize:".7rem", color:"var(--c-red)", display:"flex", alignItems:"center", gap:4 }}>
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>{error}</p>}
  </div>
);

const EyeBtn = ({ show, toggle }) => (
  <button type="button" onClick={toggle} style={{ background:"none", border:"none", padding:4, cursor:"pointer", color:"var(--c-text3)", display:"flex" }}>
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      {show ? <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>
             : <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></>}
    </svg>
  </button>
);

const BgBlobs = () => (
  <div style={{ position:"absolute", inset:0, overflow:"hidden", pointerEvents:"none" }}>
    <div style={{ position:"absolute", top:"-8%", right:"-4%", width:340, height:340, borderRadius:"50%", background:"radial-gradient(circle, rgba(26,26,46,0.05) 0%, transparent 70%)" }}/>
    <div style={{ position:"absolute", bottom:"-10%", left:"-6%", width:280, height:280, borderRadius:"50%", background:"radial-gradient(circle, rgba(184,134,11,0.06) 0%, transparent 70%)" }}/>
    <div style={{ position:"absolute", inset:0, backgroundImage:"radial-gradient(circle, rgba(0,0,0,0.04) 1px, transparent 1px)", backgroundSize:"32px 32px" }}/>
  </div>
);

/* ══════════════════════════ LOGIN ══════════════════════════ */
export function LoginPage() {
  const navigate = useNavigate();
  const { setTokens } = useAuthStore();
  const [form, setForm]     = useState({ email:"", password:"" });
  const [errors, setErrors] = useState({});
  const [apiErr, setApiErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const ch = e => { setForm(p=>({...p,[e.target.name]:e.target.value})); setErrors(p=>({...p,[e.target.name]:""})); setApiErr(""); };

  const validate = () => {
    const e={};
    if (!form.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.email="Enter a valid email";
    if (form.password.length<6) e.password="At least 6 characters";
    return e;
  };

  const submit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    setApiErr("");
    try {
      const res = await authService.login(form);
      setTokens(res.access, res.refresh, res.user || null);
      const role = res.role || res.user?.role || "buyer";
      if (role === "admin")       navigate("/admin");
      else if (role === "seller") navigate("/seller/dashboard");
      else                        navigate("/");
    } catch (err) {
      const status = err.response?.status;
      const detail = err.response?.data?.detail;
      if (status === 401 || status === 400) {
        setApiErr("Incorrect email or password. Please try again.");
      } else if (status === 403) {
        setApiErr("Account not verified. Please check your email for the OTP code.");
      } else if (!err.response) {
        setApiErr("Cannot connect to server. Make sure the backend is running.");
      } else {
        setApiErr(detail || "Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight:"100vh", display:"grid", gridTemplateColumns:"1fr 1fr", background:"var(--c-bg)" }}>
      {/* Left panel */}
      <div style={{ background:"var(--c-accent)", display:"flex", flexDirection:"column", justifyContent:"space-between", padding:48, position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", top:"-10%", right:"-10%", width:320, height:320, borderRadius:"50%", background:"rgba(255,255,255,0.03)" }}/>
        <div style={{ position:"absolute", bottom:"10%", left:"-5%", width:200, height:200, borderRadius:"50%", background:"rgba(255,255,255,0.02)" }}/>
        <div className="anim-fade-up">
          <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:0 }}>
            <div style={{ width:36, height:36, background:"rgba(255,255,255,0.1)", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", border:"1px solid rgba(255,255,255,0.15)" }}>
              <span style={{ color:"white", fontFamily:"var(--f-serif)", fontSize:16 }}>L</span>
            </div>
            <span style={{ fontFamily:"var(--f-serif)", fontSize:"1.1rem", color:"white", letterSpacing:".1em" }}>Luxe Market</span>
          </div>
        </div>
        <div className="anim-fade-up d3">
          <h2 style={{ fontFamily:"var(--f-serif)", fontSize:"2.2rem", color:"white", fontWeight:400, lineHeight:1.2, marginBottom:16 }}>
            Welcome<br/>back.
          </h2>
          <p style={{ color:"rgba(255,255,255,0.55)", fontSize:".875rem", lineHeight:1.8 }}>
            Sign in to manage your orders, wishlist, and personalized shopping experience.
          </p>
        </div>
        <div className="anim-fade-up d5" style={{ display:"flex", gap:8 }}>
          {[null,null,null].map((_,i)=>(<div key={i} style={{ width:i===0?24:8, height:8, borderRadius:4, background:i===0?"rgba(255,255,255,0.6)":"rgba(255,255,255,0.2)" }}/>))}
        </div>
      </div>

      {/* Right panel */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"center", padding:48, position:"relative", overflow:"hidden" }}>
        <BgBlobs/>
        <div style={{ width:"100%", maxWidth:380, position:"relative", zIndex:1 }}>
          <Logo/>
          <div className="anim-fade-up" style={{ marginBottom:28 }}>
            <h1 style={{ fontSize:"1.6rem", marginBottom:4 }}>Sign in</h1>
            <p style={{ fontSize:".8125rem", color:"var(--c-text2)" }}>
              New here? <Link to="/register" style={{ color:"var(--c-accent)", fontWeight:500 }}>Create account</Link>
            </p>
          </div>

          {apiErr && (
            <div className="anim-scale-in" style={{ background:"var(--c-red-bg)", border:"1px solid rgba(185,28,28,0.15)", borderRadius:"var(--r)", padding:"10px 14px", marginBottom:18, display:"flex", gap:8, alignItems:"center" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-red)" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>
              <span style={{ fontSize:".8rem", color:"var(--c-red)" }}>{apiErr}</span>
            </div>
          )}

          <form onSubmit={submit} noValidate style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <div className="anim-fade-up d1">
              <FieldIcon label="Email" name="email" type="email" value={form.email} onChange={ch} error={errors.email}
                placeholder="you@example.com"
                icon={<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>}/>
            </div>
            <div className="anim-fade-up d2">
              <FieldIcon label="Password" name="password" type={showPw?"text":"password"} value={form.password} onChange={ch} error={errors.password}
                placeholder="••••••••"
                icon={<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>}
                right={<EyeBtn show={showPw} toggle={()=>setShowPw(p=>!p)}/>}/>
            </div>
            <div className="anim-fade-up d3" style={{ display:"flex", justifyContent:"flex-end" }}>
              <Link to="/forgot-password" style={{ fontSize:".75rem", color:"var(--c-text2)", transition:"color var(--t)" }}
                onMouseEnter={e=>e.currentTarget.style.color="var(--c-accent)"}
                onMouseLeave={e=>e.currentTarget.style.color="var(--c-text2)"}>
                Forgot password?
              </Link>
            </div>
            <div className="anim-fade-up d4">
              <button type="submit" className={`btn btn-primary ${loading?"btn-loading":""}`} style={{ width:"100%", padding:"12px" }} disabled={loading}>
                {loading ? <><div className="spinner spinner-white spinner-sm"/>&nbsp;Signing in…</> : "Sign In"}
              </button>
            </div>
          </form>

          <div className="anim-fade-up d5" style={{ display:"flex", alignItems:"center", gap:10, margin:"20px 0" }}>
            <div className="divider" style={{ flex:1 }}/><span style={{ fontSize:".7rem", color:"var(--c-text3)", whiteSpace:"nowrap" }}>or continue with</span><div className="divider" style={{ flex:1 }}/>
          </div>

          <button className="anim-fade-up d6 btn btn-secondary" style={{ width:"100%", padding:"11px" }}>
            <svg width="16" height="16" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Google
          </button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════ REGISTER ══════════════════════════ */
export function RegisterPage() {
  const navigate = useNavigate();
  const [step, setStep]     = useState(1);
  const [form, setForm]     = useState({ full_name:"", email:"", password:"", password2:"" });
  const [errors, setErrors] = useState({});
  const [apiErr, setApiErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const ch = e => { setForm(p=>({...p,[e.target.name]:e.target.value})); setErrors(p=>({...p,[e.target.name]:""})); setApiErr(""); };

  const strength = pw => {
    let s=0;
    if(pw.length>=8)s++;if(/[A-Z]/.test(pw))s++;if(/[0-9]/.test(pw))s++;if(/[^A-Za-z0-9]/.test(pw))s++;return s;
  };
  const sw = strength(form.password);
  const swLabels = ["","Weak","Fair","Good","Strong"];
  const swColors = ["","var(--c-red)","var(--c-amber)","var(--c-gold)","var(--c-green)"];

  const v1 = () => {
    const e={};
    if(!form.full_name.trim()) e.full_name="Full name required";
    if(!form.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) e.email="Enter valid email";
    return e;
  };
  const v2 = () => {
    const e={};
    if(form.password.length<8) e.password="Min 8 characters";
    if(form.password!==form.password2) e.password2="Passwords don't match";
    return e;
  };

  const next = e => { e?.preventDefault(); const errs=v1(); if(Object.keys(errs).length){setErrors(errs);return;} setStep(2); };
  const submit = async e => {
    e.preventDefault(); const errs=v2(); if(Object.keys(errs).length){setErrors(errs);return;}
    setLoading(true);
    try { await authService.register(form); navigate("/verify-otp",{state:{email:form.email}}); }
    catch(err){ const d=err.response?.data; if(d?.email){setErrors(p=>({...p,email:d.email[0]})); setStep(1);} else setApiErr(d?.detail||"Registration failed."); }
    finally { setLoading(false); }
  };

  const stepItems = ["Personal info","Password"];

  return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"var(--c-bg)", padding:20, position:"relative", overflow:"hidden" }}>
      <BgBlobs/>
      <div style={{ width:"100%", maxWidth:420, position:"relative", zIndex:1, padding:"32px 0" }}>
        <Logo/>
        <div className="anim-fade-up" style={{ marginBottom:24 }}>
          <h1 style={{ fontSize:"1.6rem", marginBottom:4 }}>Create account</h1>
          <p style={{ fontSize:".8125rem", color:"var(--c-text2)" }}>Already have one? <Link to="/login" style={{ color:"var(--c-accent)", fontWeight:500 }}>Sign in</Link></p>
        </div>

        {/* Step indicators */}
        <div className="anim-fade-up d1" style={{ display:"flex", gap:8, marginBottom:24 }}>
          {stepItems.map((s,i)=>(
            <div key={i} style={{ display:"flex", alignItems:"center", gap:6, flex:i<stepItems.length-1?1:0 }}>
              <div style={{ width:24, height:24, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontSize:".6875rem", fontWeight:500, flexShrink:0, transition:"all .3s",
                background: step>i+1?"var(--c-green)":step===i+1?"var(--c-accent)":"var(--c-bg3)",
                color: step>=i+1?"white":"var(--c-text3)",
                boxShadow: step===i+1?"0 0 0 3px rgba(26,26,46,0.12)":"none" }}>
                {step>i+1 ? "✓" : i+1}
              </div>
              <span style={{ fontSize:".7rem", color:step===i+1?"var(--c-text)":"var(--c-text3)", fontWeight:step===i+1?500:400, whiteSpace:"nowrap" }}>{s}</span>
              {i < stepItems.length-1 && <div style={{ flex:1, height:1, background:step>i+1?"var(--c-green)":"var(--c-border2)", transition:"background .4s", minWidth:20 }}/>}
            </div>
          ))}
        </div>

        <div className="card anim-fade-up d2" style={{ padding:"28px 24px" }}>
          {apiErr && (
            <div style={{ background:"var(--c-red-bg)", border:"1px solid rgba(185,28,28,0.15)", borderRadius:"var(--r)", padding:"10px 14px", marginBottom:16, display:"flex", gap:8, alignItems:"center" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-red)" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>
              <span style={{ fontSize:".8rem", color:"var(--c-red)" }}>{apiErr}</span>
            </div>
          )}

          {step === 1 && (
            <form onSubmit={next} style={{ display:"flex", flexDirection:"column", gap:16 }} className="anim-slide-r">
              <FieldIcon label="Full Name" name="full_name" value={form.full_name} onChange={ch} error={errors.full_name}
                placeholder="Ahmed Mohamed"
                icon={<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>}/>
              <FieldIcon label="Email" name="email" type="email" value={form.email} onChange={ch} error={errors.email}
                placeholder="you@example.com"
                icon={<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>}/>
              <button type="submit" className="btn btn-primary" style={{ width:"100%", padding:"12px", marginTop:4 }}>
                Continue →
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={submit} noValidate style={{ display:"flex", flexDirection:"column", gap:16 }} className="anim-slide-r">
              <div>
                <label style={{ display:"block", fontSize:".7rem", color:"var(--c-text2)", fontWeight:500, marginBottom:6, textTransform:"uppercase", letterSpacing:".06em" }}>Password</label>
                <div style={{ position:"relative" }}>
                  <div style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", color:"var(--c-text3)", display:"flex" }}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                  </div>
                  <input className={`input ${errors.password?"error":""}`} type={showPw?"text":"password"} name="password" value={form.password} onChange={ch}
                    placeholder="Min 8 characters" style={{ paddingLeft:38, paddingRight:38 }}/>
                  <EyeBtn show={showPw} toggle={()=>setShowPw(p=>!p)}/>
                </div>
                {form.password && (
                  <div style={{ marginTop:8 }}>
                    <div style={{ display:"flex", gap:3, marginBottom:4 }}>
                      {[1,2,3,4].map(i=>(
                        <div key={i} style={{ flex:1, height:3, borderRadius:2, transition:"background .3s",
                          background:i<=sw?swColors[sw]:"var(--c-bg3)" }}/>
                      ))}
                    </div>
                    <span style={{ fontSize:".65rem", color:swColors[sw] }}>{swLabels[sw]}</span>
                  </div>
                )}
                {errors.password && <p style={{ marginTop:5, fontSize:".7rem", color:"var(--c-red)" }}>{errors.password}</p>}
              </div>
              <FieldIcon label="Confirm Password" name="password2" type={showPw?"text":"password"} value={form.password2} onChange={ch} error={errors.password2}
                placeholder="Repeat password"
                icon={<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 12l2 2 4-4"/><path d="M20.618 5.984A11.955 11.955 0 0 1 12 2.944a11.955 11.955 0 0 1-8.618 3.04A12.02 12.02 0 0 0 3 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>}/>
              <div style={{ display:"flex", gap:10 }}>
                <button type="button" className="btn btn-ghost" onClick={()=>setStep(1)} style={{ flex:1, padding:"11px" }}>← Back</button>
                <button type="submit" className={`btn btn-primary ${loading?"btn-loading":""}`} style={{ flex:2, padding:"11px" }}>
                  {loading ? <><div className="spinner spinner-white spinner-sm"/>&nbsp;Creating…</> : "Create Account"}
                </button>
              </div>
            </form>
          )}
        </div>

        <p style={{ textAlign:"center", marginTop:16, fontSize:".7rem", color:"var(--c-text3)" }}>
          By registering you agree to our <Link to="/terms" style={{ color:"var(--c-text2)" }}>Terms</Link> and <Link to="/privacy" style={{ color:"var(--c-text2)" }}>Privacy Policy</Link>
        </p>
      </div>
    </div>
  );
}

/* ══════════════════════════ FORGOT PASSWORD ══════════════════════════ */
export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async e => {
    e.preventDefault();
    if (!email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) { setError("Enter a valid email"); return; }
    setLoading(true);
    try { await authService.forgotPw({ email }); navigate("/verify-otp", { state: { email, isReset: true } }); }
    catch { setError("Email not found. Check and try again."); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:"var(--c-bg)", padding:20 }}>
      <div style={{ width:"100%", maxWidth:380 }}>
        <Logo/>
        <div className="anim-fade-up" style={{ marginBottom:24 }}>
          <h1 style={{ fontSize:"1.6rem", marginBottom:4 }}>Reset password</h1>
          <p style={{ fontSize:".8125rem", color:"var(--c-text2)" }}>We'll send a code to your email</p>
        </div>
        <div className="card anim-fade-up d1" style={{ padding:"28px 24px" }}>
          {error && <div style={{ background:"var(--c-red-bg)", border:"1px solid rgba(185,28,28,0.15)", borderRadius:"var(--r)", padding:"9px 12px", marginBottom:16, fontSize:".8rem", color:"var(--c-red)" }}>{error}</div>}
          <form onSubmit={submit} noValidate style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <FieldIcon label="Email Address" type="email" name="email" value={email} onChange={e=>{setEmail(e.target.value);setError("");}} placeholder="you@example.com"
              icon={<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>}/>
            <button type="submit" className={`btn btn-primary ${loading?"btn-loading":""}`} style={{ padding:"12px" }}>
              {loading ? <><div className="spinner spinner-white spinner-sm"/>&nbsp;Sending…</> : "Send Reset Code"}
            </button>
          </form>
        </div>
        <div style={{ textAlign:"center", marginTop:16 }}>
          <Link to="/login" style={{ fontSize:".8rem", color:"var(--c-text3)", transition:"color var(--t)" }}
            onMouseEnter={e=>e.currentTarget.style.color="var(--c-text)"}
            onMouseLeave={e=>e.currentTarget.style.color="var(--c-text3)"}>
            ← Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
