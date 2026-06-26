import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button, Input, Alert, C } from "../components/UI";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "student", institution: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) { setError("All fields required"); return; }
    setLoading(true); setError("");
    try { await register(form); navigate("/dashboard"); }
    catch (err) { setError(err?.message || "Registration failed"); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: "100vh", background: `linear-gradient(135deg, ${C.navy} 0%, ${C.navyMid} 60%, #1e1b4b 100%)`, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 440 }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: C.accent, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", fontSize: 26 }}>🎓</div>
          <h1 style={{ color: C.white, fontSize: 24, fontWeight: 800, margin: 0 }}>Create Account</h1>
        </div>
        <div style={{ background: C.white, borderRadius: 16, padding: "28px 28px 24px", boxShadow: "0 24px 64px rgba(0,0,0,0.3)" }}>
          {error && <Alert type="error">{error}</Alert>}
          <form onSubmit={handleSubmit}>
            <Input label="Full Name" value={form.name} onChange={set("name")} placeholder="Your full name" required />
            <Input label="Email" value={form.email} onChange={set("email")} type="email" placeholder="you@institution.edu" required />
            <Input label="Password" value={form.password} onChange={set("password")} type="password" placeholder="Min 6 characters" required />
            <Input label="Role" value={form.role} onChange={set("role")} as="select" options={[{ value: "student", label: "Student" }, { value: "faculty_verifier", label: "Faculty Verifier" }, { value: "recruiter", label: "Recruiter" }]} />
            <Input label="Institution" value={form.institution} onChange={set("institution")} placeholder="Your university or organization" />
            <Button type="submit" disabled={loading} style={{ width: "100%" }} size="lg">{loading ? "Creating account..." : "Create Account"}</Button>
          </form>
          <p style={{ textAlign: "center", marginTop: 16, fontSize: 13, color: C.slate }}>
            Already have an account? <Link to="/login" style={{ color: C.accent, fontWeight: 600 }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
