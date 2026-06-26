import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Button, Input, Alert, C } from "../components/UI";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e?.preventDefault();

    if (!email || !password) {
      setError("Email and password required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: `linear-gradient(135deg, ${C.navy} 0%, ${C.navyMid} 60%, #1e1b4b 100%)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
    >
      <div style={{ width: "100%", maxWidth: 440 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: C.accent,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 16px",
              fontSize: 26,
            }}
          >
            🎓
          </div>

          <h1
            style={{
              color: C.white,
              fontSize: 26,
              fontWeight: 800,
              margin: "0 0 6px",
            }}
          >
            SPVS
          </h1>

          <p
            style={{
              color: C.slateLight,
              fontSize: 14,
              margin: 0,
            }}
          >
            Student Portfolio Verification System
          </p>
        </div>

        <div
          style={{
            background: C.white,
            borderRadius: 16,
            padding: "28px 28px 24px",
            boxShadow: "0 24px 64px rgba(0,0,0,0.3)",
          }}
        >
          <h2
            style={{
              margin: "0 0 20px",
              fontSize: 19,
              fontWeight: 700,
            }}
          >
            Sign In
          </h2>

          {error && <Alert type="error">{error}</Alert>}

          <form onSubmit={handleLogin}>
            <Input
              label="Email Address"
              value={email}
              onChange={setEmail}
              type="email"
              placeholder="you@institution.edu"
              required
            />

            <Input
              label="Password"
              value={password}
              onChange={setPassword}
              type="password"
              placeholder="Your password"
              required
            />

            <Button
              type="submit"
              disabled={loading}
              style={{ width: "100%" }}
              size="lg"
            >
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          <p
            style={{
              textAlign: "center",
              marginTop: 16,
              fontSize: 13,
              color: C.slate,
            }}
          >
            Don't have an account?{" "}
            <Link
              to="/register"
              style={{
                color: C.accent,
                fontWeight: 600,
              }}
            >
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}