import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { authAPI as authService } from "../../services/api";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const email = state?.email || "";
  const otp   = state?.otp   || "";

  const [form, setForm]     = useState({ new_password: "", new_password2: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);

  // If arrived without email/otp, redirect back
  if (!email || !otp) {
    navigate("/forgot-password", { replace: true });
    return null;
  }

  const validate = () => {
    const e = {};
    if (form.new_password.length < 8) e.new_password = "Min 8 characters";
    if (form.new_password !== form.new_password2) e.new_password2 = "Passwords don't match";
    return e;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      await authService.resetPw({ email, otp, new_password: form.new_password, new_password2: form.new_password2 });
      navigate("/login", { state: { resetSuccess: true }, replace: true });
    } catch (err) {
      const d = err.response?.data;
      setErrors({ api: d?.detail || d?.new_password?.[0] || "Reset failed. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const ch = (e) => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    setErrors(p => ({ ...p, [e.target.name]: "", api: "" }));
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--c-bg)", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 400 }}>
        {/* Logo */}
        <Link to="/" style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 28, textDecoration: "none" }}>
          <div style={{ width: 34, height: 34, background: "var(--c-accent)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ color: "white", fontFamily: "var(--f-serif)", fontSize: 16 }}>L</span>
          </div>
          <span style={{ fontFamily: "var(--f-serif)", fontSize: "1.1rem", color: "var(--c-text)", letterSpacing: ".06em" }}>Luxe Market</span>
        </Link>

        <div className="anim-fade-up" style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: "1.6rem", marginBottom: 4 }}>Set new password</h1>
          <p style={{ fontSize: ".8125rem", color: "var(--c-text2)" }}>Choose a strong password for <strong>{email}</strong></p>
        </div>

        <div className="card anim-fade-up d1" style={{ padding: "28px 24px" }}>
          {errors.api && (
            <div style={{ background: "var(--c-red-bg)", border: "1px solid rgba(185,28,28,0.15)", borderRadius: "var(--r)", padding: "10px 14px", marginBottom: 16, display: "flex", gap: 8, alignItems: "center" }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--c-red)" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>
              <span style={{ fontSize: ".8rem", color: "var(--c-red)" }}>{errors.api}</span>
            </div>
          )}

          <form onSubmit={submit} noValidate style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {[
              { name: "new_password",  label: "New Password",      placeholder: "Min 8 characters" },
              { name: "new_password2", label: "Confirm Password",  placeholder: "Repeat password" },
            ].map(f => (
              <div key={f.name}>
                <label style={{ display: "block", fontSize: ".7rem", color: "var(--c-text2)", fontWeight: 500, marginBottom: 6, textTransform: "uppercase", letterSpacing: ".06em" }}>{f.label}</label>
                <div style={{ position: "relative" }}>
                  <input
                    className={`input ${errors[f.name] ? "error" : ""}`}
                    type={showPw ? "text" : "password"}
                    name={f.name}
                    value={form[f.name]}
                    onChange={ch}
                    placeholder={f.placeholder}
                    style={{ paddingRight: 38 }}
                  />
                  <button type="button" onClick={() => setShowPw(p => !p)}
                    style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--c-text3)", display: "flex" }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      {showPw
                        ? <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>
                        : <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><line x1="1" y1="1" x2="23" y2="23"/></>
                      }
                    </svg>
                  </button>
                </div>
                {errors[f.name] && <p style={{ marginTop: 5, fontSize: ".7rem", color: "var(--c-red)" }}>{errors[f.name]}</p>}
              </div>
            ))}

            <button type="submit" className={`btn btn-primary ${loading ? "btn-loading" : ""}`} style={{ padding: "12px" }} disabled={loading}>
              {loading ? <><div className="spinner spinner-white spinner-sm"/>&nbsp;Resetting…</> : "Reset Password"}
            </button>
          </form>
        </div>

        <div style={{ textAlign: "center", marginTop: 16 }}>
          <Link to="/login" style={{ fontSize: ".8rem", color: "var(--c-text3)", transition: "color var(--t)" }}
            onMouseEnter={e => e.currentTarget.style.color = "var(--c-text)"}
            onMouseLeave={e => e.currentTarget.style.color = "var(--c-text3)"}>
            ← Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
