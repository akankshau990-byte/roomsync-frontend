import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Home, Sparkles, ArrowRight } from "lucide-react";

export default function Login() {
  const { login, register, demoLogin } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    upiId: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isRegister) {
        await register(formData);
      } else {
        await login(formData.email, formData.password);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setError("");
    setLoading(true);
    try {
      await demoLogin();
    } catch (err) {
      setError(err.response?.data?.message || "Demo login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.wrapper}>
      <div style={styles.card}>
        <div style={styles.brand}>
          <div style={styles.logoBox}>
            <Home size={24} color="#fff" />
          </div>
          <div>
            <h1 style={styles.title}>RoomSync</h1>
            <p style={styles.subtitle}>
              Smart PG & Flatmate Expense, Cook & Chore Hub
            </p>
          </div>
        </div>

        {/* 1-Click Recruiter Demo Banner */}
        <button onClick={handleDemo} disabled={loading} style={styles.demoBtn}>
          <Sparkles size={18} />
          <span>
            {loading
              ? "Loading Workspace..."
              : "Try 1-Click Live Demo (Pre-filled PG Data)"}
          </span>
          <ArrowRight size={16} />
        </button>

        <div style={styles.divider}>
          <span>OR CONTINUE WITH EMAIL</span>
        </div>

        {error && <div style={styles.errorBox}>{error}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          {isRegister && (
            <>
              <input
                type="text"
                placeholder="Full Name (e.g., Akanksha)"
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                style={styles.input}
              />
              <input
                type="text"
                placeholder="UPI ID for instant settlements (optional, e.g. name@okaxis)"
                value={formData.upiId}
                onChange={(e) =>
                  setFormData({ ...formData, upiId: e.target.value })
                }
                style={styles.input}
              />
            </>
          )}

          <input
            type="email"
            placeholder="Email Address"
            required
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
            style={styles.input}
          />
          <input
            type="password"
            placeholder="Password"
            required
            value={formData.password}
            onChange={(e) =>
              setFormData({ ...formData, password: e.target.value })
            }
            style={styles.input}
          />

          <button type="submit" disabled={loading} style={styles.submitBtn}>
            {isRegister ? "Create Account" : "Sign In"}
          </button>
        </form>

        <p style={styles.toggleText}>
          {isRegister ? "Already have an account?" : "New to RoomSync?"}{" "}
          <span onClick={() => setIsRegister(!isRegister)} style={styles.link}>
            {isRegister ? "Sign In" : "Register here"}
          </span>
        </p>
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
    padding: "20px",
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: "430px",
    background: "#ffffff",
    borderRadius: "16px",
    padding: "32px",
    boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    marginBottom: "22px",
  },
  logoBox: {
    width: "46px",
    height: "46px",
    borderRadius: "12px",
    background: "#2563eb",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { margin: 0, fontSize: "24px", color: "#0f172a", fontWeight: 700 },
  subtitle: { margin: "2px 0 0", fontSize: "13px", color: "#64748b" },
  demoBtn: {
    width: "100%",
    padding: "13px 16px",
    borderRadius: "10px",
    border: "none",
    background: "linear-gradient(90deg, #10b981, #059669)",
    color: "#fff",
    fontWeight: 600,
    fontSize: "14px",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
  },
  divider: {
    textAlign: "center",
    margin: "18px 0",
    fontSize: "11px",
    color: "#94a3b8",
    letterSpacing: "1px",
    fontWeight: 600,
  },
  errorBox: {
    background: "#fee2e2",
    color: "#b91c1c",
    padding: "10px 12px",
    borderRadius: "8px",
    fontSize: "13px",
    marginBottom: "14px",
  },
  form: { display: "flex", flexDirection: "column", gap: "12px" },
  input: {
    padding: "12px 14px",
    borderRadius: "9px",
    border: "1px solid #cbd5e1",
    fontSize: "14px",
    outline: "none",
  },
  submitBtn: {
    padding: "12px",
    borderRadius: "9px",
    border: "none",
    background: "#2563eb",
    color: "#fff",
    fontWeight: 600,
    fontSize: "15px",
    cursor: "pointer",
    marginTop: "4px",
  },
  toggleText: {
    textAlign: "center",
    fontSize: "13px",
    color: "#475569",
    marginTop: "18px",
  },
  link: { color: "#2563eb", fontWeight: 600, cursor: "pointer" },
};
