import { useState } from "react";

const C = {
  navy: "#0f172a", navyMid: "#1e293b", navyLight: "#334155",
  slate: "#475569", slateLight: "#94a3b8", slateXL: "#cbd5e1",
  white: "#ffffff", offWhite: "#f8fafc", muted: "#f1f5f9",
  accent: "#6366f1", accentDark: "#4f46e5", accentLight: "#e0e7ff",
  green: "#10b981", greenLight: "#d1fae5", greenDark: "#065f46",
  amber: "#f59e0b", amberLight: "#fef3c7", amberDark: "#92400e",
  red: "#ef4444", redLight: "#fee2e2", redDark: "#991b1b",
  blue: "#3b82f6", blueLight: "#dbeafe", blueDark: "#1e40af",
  purple: "#8b5cf6", purpleLight: "#ede9fe",
};
export { C };

export function StatusBadge({ status }) {
  const map = {
    verified: { bg: C.greenLight, color: C.greenDark, label: "Verified" },
    approved: { bg: C.greenLight, color: C.greenDark, label: "Approved" },
    pending: { bg: C.amberLight, color: C.amberDark, label: "Pending" },
    under_review: { bg: C.blueLight, color: C.blueDark, label: "Under Review" },
    rejected: { bg: C.redLight, color: C.redDark, label: "Rejected" },
    resolved: { bg: C.muted, color: C.slate, label: "Resolved" },
    active: { bg: C.greenLight, color: C.greenDark, label: "Active" },
    suspended: { bg: C.redLight, color: C.redDark, label: "Suspended" },
    draft: { bg: C.muted, color: C.slate, label: "Draft" },
  };
  const s = map[status] || { bg: C.muted, color: C.slate, label: status };
  return <span style={{ background: s.bg, color: s.color, padding: "2px 10px", borderRadius: 12, fontSize: 12, fontWeight: 600 }}>{s.label}</span>;
}

export function Avatar({ name = "?", size = 36, role }) {
  const colors = { student: [C.accentLight, C.accentDark], faculty_verifier: [C.greenLight, C.greenDark], recruiter: [C.purpleLight, C.purple], portfolio_admin: [C.amberLight, C.amberDark] };
  const [bg, fg] = colors[role] || [C.muted, C.slate];
  const initials = (name || "?").split(" ").map(w => w[0]).slice(0, 2).join("");
  return <div style={{ width: size, height: size, borderRadius: "50%", background: bg, color: fg, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: size * 0.38, flexShrink: 0 }}>{initials}</div>;
}

export function Button({ children, onClick, variant = "primary", size = "md", disabled, type = "button", style: extra }) {
  const styles = {
    primary: { background: C.accent, color: C.white, border: "none" },
    secondary: { background: "transparent", color: C.accent, border: `1.5px solid ${C.accent}` },
    danger: { background: C.red, color: C.white, border: "none" },
    ghost: { background: "transparent", color: C.slate, border: `1px solid ${C.slateXL}` },
    success: { background: C.green, color: C.white, border: "none" },
  };
  const sizes = { sm: { padding: "5px 14px", fontSize: 13 }, md: { padding: "8px 20px", fontSize: 14 }, lg: { padding: "11px 28px", fontSize: 15 } };
  return (
    <button type={type} onClick={onClick} disabled={disabled} style={{ ...styles[variant], ...sizes[size], borderRadius: 8, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.6 : 1, transition: "all 0.15s", ...extra }}>
      {children}
    </button>
  );
}

export function Input({ label, value, onChange, type = "text", placeholder, required, error, as = "input", rows = 3, options, name }) {
  const base = { width: "100%", padding: "9px 12px", border: `1px solid ${error ? C.red : C.slateXL}`, borderRadius: 8, fontSize: 14, background: C.white, color: C.navy, outline: "none", boxSizing: "border-box", fontFamily: "inherit" };
  const handleChange = (e) => onChange(e.target.value, e);
  return (
    <div style={{ marginBottom: 16 }}>
      {label && <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: C.navyLight, marginBottom: 5 }}>{label}{required && <span style={{ color: C.red }}> *</span>}</label>}
      {as === "textarea" ? <textarea style={{ ...base, minHeight: rows * 28, resize: "vertical" }} value={value} onChange={handleChange} placeholder={placeholder} rows={rows} name={name} /> :
        as === "select" ? <select style={base} value={value} onChange={handleChange} name={name}>{options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select> :
        <input style={base} type={type} value={value} onChange={handleChange} placeholder={placeholder} required={required} name={name} />}
      {error && <p style={{ color: C.red, fontSize: 12, marginTop: 4 }}>{error}</p>}
    </div>
  );
}

export function Card({ children, style }) {
  return <div style={{ background: C.white, border: `1px solid ${C.slateXL}`, borderRadius: 12, padding: "18px 20px", ...style }}>{children}</div>;
}

export function Modal({ title, children, onClose, width = 540 }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={{ background: C.white, borderRadius: 14, width: "100%", maxWidth: width, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px", borderBottom: `1px solid ${C.slateXL}` }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: C.navy }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: C.slate, lineHeight: 1 }}>✕</button>
        </div>
        <div style={{ padding: "20px 24px" }}>{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, subtitle, action }) {
  return (
    <div style={{ textAlign: "center", padding: "52px 20px", color: C.slate }}>
      <div style={{ fontSize: 48, marginBottom: 12 }}>{icon}</div>
      <h4 style={{ margin: "0 0 8px", color: C.navyLight, fontSize: 16, fontWeight: 600 }}>{title}</h4>
      <p style={{ margin: "0 0 20px", fontSize: 14, color: C.slateLight }}>{subtitle}</p>
      {action}
    </div>
  );
}

export function Spinner() {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 40 }}>
      <div style={{ width: 32, height: 32, border: `3px solid ${C.slateXL}`, borderTopColor: C.accent, borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export function Alert({ type = "info", children }) {
  const styles = {
    info: { bg: C.blueLight, color: C.blueDark },
    success: { bg: C.greenLight, color: C.greenDark },
    warning: { bg: C.amberLight, color: C.amberDark },
    error: { bg: C.redLight, color: C.redDark },
  };
  const s = styles[type];
  return <div style={{ background: s.bg, color: s.color, padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 14 }}>{children}</div>;
}

export function TechBadge({ tech }) {
  return <span style={{ background: C.accentLight, color: C.accentDark, padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 600 }}>{tech}</span>;
}

export function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
