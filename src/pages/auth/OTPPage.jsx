import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuthStore } from "../../store";
import { authAPI as authService } from "../../services/api";

export default function OTPPage() {
  const navigate   = useNavigate();
  const { state }  = useLocation();
  const email      = state?.email   || "";
  const isReset    = state?.isReset || false;

  const [otp,       setOtp]       = useState(["","","","","",""]);
  const [loading,   setLoading]   = useState(false);
  const [success,   setSuccess]   = useState(false);
  const [error,     setError]     = useState("");
  const [timer,     setTimer]     = useState(60);
  const [canResend, setCanResend] = useState(false);

  const refs     = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    refs.current[0]?.focus();
    startTimer();
    return () => clearInterval(timerRef.current);
  }, []);

  const startTimer = () => {
    setTimer(60); setCanResend(false);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimer(p => {
        if (p <= 1) { clearInterval(timerRef.current); setCanResend(true); return 0; }
        return p - 1;
      });
    }, 1000);
  };

  const submit = async (code) => {
    if (loading || success) return;
    if (!code || code.length < 6) return;

    // ── Password Reset flow ──────────────────────────────────────────
    // DO NOT call verifyOTP here — that marks the OTP as is_used=True.
    // Instead, just carry {email, otp} to ResetPasswordPage which will
    // submit email+otp+new_password together in a single request.
    if (isReset) {
      setSuccess(true);
      setTimeout(() => {
        navigate("/reset-password", { state: { email, otp: code } });
      }, 400);
      return;
    }

    // ── Registration verification flow ──────────────────────────────
    setLoading(true);
    setError("");
    try {
      const res = await authService.verifyOTP({ email, otp: code });
      useAuthStore.getState().setTokens(res.access, res.refresh, res.user || null);
      setSuccess(true);
      const role = res.role || res.user?.role || "buyer";
      setTimeout(() => {
        if (role === "admin")        navigate("/admin");
        else if (role === "seller")  navigate("/seller/dashboard");
        else                         navigate("/");
      }, 800);
    } catch (e) {
      const msg = e.response?.data?.detail || "Invalid code. Try again.";
      setError(msg);
      setOtp(["","","","","",""]);
      refs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const onChange = (i, v) => {
    if (!/^\d?$/.test(v)) return;
    const n = [...otp]; n[i] = v; setOtp(n); setError("");
    if (v && i < 5) refs.current[i + 1]?.focus();
    if (n.every(d => d)) submit(n.join(""));
  };

  const onKey = (i, e) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowLeft"  && i > 0) refs.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus();
  };

  const onPaste = e => {
    e.preventDefault();
    const d = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (d.length === 6) { setOtp(d.split("")); refs.current[5]?.focus(); submit(d); }
  };

  const resend = async () => {
    if (!canResend) return;
    try {
      await authService.resendOTP({ email });
      startTimer(); setOtp(["","","","","",""]); setError("");
      refs.current[0]?.focus();
    } catch { setError("Failed to resend. Try again."); }
  };

  const filled   = otp.filter(Boolean).length;
  const progress = (filled / 6) * 100;
  const masked   = email.replace(/(.{2})(.*)(@.*)/, "$1***$3");

  return (
    <div style={{ minHeight:"100vh", background:"var(--c-bg)", display:"flex", alignItems:"center", justifyContent:"center", padding:20, position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute", top:"-5%",   right:"-5%", width:380, height:380, borderRadius:"50%", background:"radial-gradient(circle, rgba(26,26,46,0.04) 0%, transparent 70%)", pointerEvents:"none" }}/>
      <div style={{ position:"absolute", bottom:"-10%", left:"-5%", width:300, height:300, borderRadius:"50%", background:"radial-gradient(circle, rgba(184,134,11,0.05) 0%, transparent 70%)", pointerEvents:"none" }}/>

      <div style={{ width:"100%", maxWidth:400, position:"relative", zIndex:1 }}>
        {/* Logo */}
        <div className="anim-fade-up" style={{ textAlign:"center", marginBottom:32 }}>
          <Link to="/" style={{ display:"inline-flex", alignItems:"center", gap:10, marginBottom:28 }}>
            <div style={{ width:34, height:34, background:"var(--c-accent)", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center" }}>
              <span style={{ color:"white", fontFamily:"var(--f-serif)", fontSize:16 }}>L</span>
            </div>
            <span style={{ fontFamily:"var(--f-serif)", fontSize:"1.1rem", color:"var(--c-text)", letterSpacing:".08em" }}>Luxe Market</span>
          </Link>

          {/* Progress ring */}
          <div style={{ position:"relative", width:72, height:72, margin:"0 auto 16px" }}>
            <svg width="72" height="72" style={{ transform:"rotate(-90deg)" }}>
              <circle cx="36" cy="36" r="30" fill="none" stroke="var(--c-bg3)" strokeWidth="3"/>
              <circle cx="36" cy="36" r="30" fill="none"
                stroke={success ? "var(--c-green)" : "var(--c-accent)"}
                strokeWidth="3" strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 30}`}
                strokeDashoffset={`${2 * Math.PI * 30 * (1 - progress / 100)}`}
                style={{ transition:"stroke-dashoffset .35s ease, stroke .3s ease" }}/>
            </svg>
            <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
              {success ? (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--c-green)" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" strokeDasharray="40" strokeDashoffset="0" style={{ animation:"checkDraw .4s ease both" }}/>
                </svg>
              ) : (
                <span style={{ fontFamily:"var(--f-mono)", fontSize:12, color:error ? "var(--c-red)" : "var(--c-text2)" }}>
                  {filled}/6
                </span>
              )}
            </div>
          </div>

          <h1 style={{ fontSize:"1.5rem", marginBottom:6 }}>
            {success ? (isReset ? "Code confirmed!" : "Verified!") : "Verify your email"}
          </h1>
          <p style={{ fontSize:".8125rem", color:"var(--c-text2)" }}>
            {success
              ? "Redirecting you now…"
              : <>{isReset ? "Enter the reset code sent to " : "Code sent to "}<strong style={{ color:"var(--c-text)" }}>{masked}</strong></>
            }
          </p>
        </div>

        {/* Card */}
        <div style={{ background:"var(--c-surface)", borderRadius:"var(--r-xl)", padding:"28px 24px", boxShadow:"var(--sh-md)" }} className="anim-fade-up d2">
          {/* OTP inputs */}
          <div className={error ? "anim-shake" : ""} style={{ display:"flex", gap:8, justifyContent:"center", marginBottom:20 }}>
            {otp.map((d, i) => (
              <input key={i}
                ref={el => refs.current[i] = el}
                type="text" inputMode="numeric" maxLength={1} value={d}
                onChange={e => onChange(i, e.target.value)}
                onKeyDown={e => onKey(i, e)}
                onPaste={i === 0 ? onPaste : undefined}
                disabled={loading || success}
                autoComplete="one-time-code"
                style={{
                  width:44, height:52, textAlign:"center", fontSize:"1.3rem", fontWeight:700,
                  fontFamily:"var(--f-mono)", borderRadius:"var(--r)", outline:"none",
                  border:`2px solid ${error ? "var(--c-red)" : d ? "var(--c-accent)" : "var(--c-border2)"}`,
                  background: d ? "rgba(26,26,46,0.04)" : "var(--c-surface)",
                  color:"var(--c-text)", transition:"all var(--t)",
                  opacity: (loading || success) ? 0.6 : 1,
                }}
              />
            ))}
          </div>

          {/* Error */}
          {error && (
            <div className="anim-fade-in" style={{ background:"var(--c-red-bg)", border:"1px solid rgba(185,28,28,0.15)", borderRadius:"var(--r)", padding:"9px 12px", marginBottom:16, display:"flex", alignItems:"center", gap:8 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-red)" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>
              <span style={{ fontSize:".8rem", color:"var(--c-red)" }}>{error}</span>
            </div>
          )}

          {/* Button */}
          <button
            onClick={() => submit(otp.join(""))}
            disabled={filled < 6 || loading || success}
            style={{
              width:"100%", padding:"12px", borderRadius:"var(--r)", border:"none",
              background: filled < 6 ? "var(--c-bg3)" : "var(--c-accent)",
              color: filled < 6 ? "var(--c-text3)" : "white",
              fontSize:".875rem", fontWeight:600, cursor: filled < 6 ? "not-allowed" : "pointer",
              transition:"all var(--t)", display:"flex", alignItems:"center", justifyContent:"center", gap:8
            }}>
            {loading ? (
              <>
                <div style={{ width:16, height:16, border:"2px solid rgba(255,255,255,0.3)", borderTopColor:"white", borderRadius:"50%", animation:"spin .75s linear infinite" }}/>
                Verifying…
              </>
            ) : success ? "✓ Confirmed" : isReset ? "Continue →" : "Confirm Code"}
          </button>

          <div style={{ height:1, background:"var(--c-border)", margin:"20px 0" }}/>

          {/* Resend */}
          <div style={{ textAlign:"center" }}>
            <p style={{ fontSize:".75rem", color:"var(--c-text3)", marginBottom:8 }}>Didn't receive the code?</p>
            {canResend ? (
              <button onClick={resend} style={{ background:"none", border:"none", color:"var(--c-accent)", fontSize:".8rem", fontWeight:500, cursor:"pointer", textDecoration:"underline" }}>
                Resend code
              </button>
            ) : (
              <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:10 }}>
                <svg width="36" height="36" viewBox="0 0 36 36" style={{ transform:"rotate(-90deg)" }}>
                  <circle cx="18" cy="18" r="14" fill="none" stroke="var(--c-bg3)" strokeWidth="2"/>
                  <circle cx="18" cy="18" r="14" fill="none" stroke="var(--c-accent)" strokeWidth="2" strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 14}`}
                    strokeDashoffset={`${2 * Math.PI * 14 * (1 - timer / 60)}`}
                    style={{ transition:"stroke-dashoffset 1s linear" }}/>
                </svg>
                <span style={{ fontSize:".75rem", color:"var(--c-text3)" }}>Resend in <strong>{timer}s</strong></span>
              </div>
            )}
          </div>
        </div>

        <div className="anim-fade-up d3" style={{ textAlign:"center", marginTop:20 }}>
          <button onClick={() => navigate(-1)} style={{ background:"none", border:"none", color:"var(--c-text3)", fontSize:".8rem", cursor:"pointer", display:"inline-flex", alignItems:"center", gap:5, transition:"color var(--t)" }}
            onMouseEnter={e => e.currentTarget.style.color = "var(--c-text)"}
            onMouseLeave={e => e.currentTarget.style.color = "var(--c-text3)"}>
            ← Back
          </button>
        </div>
      </div>

      <style>{`@keyframes checkDraw{from{stroke-dashoffset:40}to{stroke-dashoffset:0}}`}</style>
    </div>
  );
}
