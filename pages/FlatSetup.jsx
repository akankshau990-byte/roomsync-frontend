import { useState } from "react";
import API from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { PlusCircle, KeyRound, LogOut } from "lucide-react";

export default function FlatSetup() {
  const { user, saveUser, logout } = useAuth();
  const [flatForm, setFlatForm] = useState({
    flatName: "",
    monthlyRent: "",
    cookMonthlyFee: "",
  });
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCreateFlat = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await API.post("/flats/create", flatForm);
      saveUser({ ...user, flatId: data._id });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create flat");
    } finally {
      setLoading(false);
    }
  };

  const handleJoinFlat = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await API.post("/flats/join", { inviteCode });
      saveUser({ ...user, flatId: data._id });
    } catch (err) {
      setError(err.response?.data?.message || "Invalid invite code");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.wrapper}>
      <div style={styles.header}>
        <h2>Welcome, {user?.name}! Setup Your Room Workspace</h2>
        <button onClick={logout} style={styles.logoutBtn}>
          <LogOut size={16} /> Logout
        </button>
      </div>

      {error && <div style={styles.error}>{error}</div>}

      <div style={styles.grid}>
        {/* Option A: Create New Flat */}
        <div style={styles.card}>
          <div style={styles.cardHead}>
            <PlusCircle size={22} color="#2563eb" />
            <h3>Create a New PG / Flat</h3>
          </div>
          <p style={styles.desc}>
            Start a new room workspace and get a 6-digit code to invite
            roommates.
          </p>
          <form onSubmit={handleCreateFlat} style={styles.form}>
            <input
              type="text"
              placeholder="Flat / PG Name (e.g., Room 304, Alpha-1)"
              required
              value={flatForm.flatName}
              onChange={(e) =>
                setFlatForm({ ...flatForm, flatName: e.target.value })
              }
              style={styles.input}
            />
            <input
              type="number"
              placeholder="Total Monthly Rent (₹)"
              value={flatForm.monthlyRent}
              onChange={(e) =>
                setFlatForm({ ...flatForm, monthlyRent: e.target.value })
              }
              style={styles.input}
            />
            <input
              type="number"
              placeholder="Cook Monthly Salary (₹)"
              value={flatForm.cookMonthlyFee}
              onChange={(e) =>
                setFlatForm({ ...flatForm, cookMonthlyFee: e.target.value })
              }
              style={styles.input}
            />
            <button type="submit" disabled={loading} style={styles.primaryBtn}>
              Create Workspace
            </button>
          </form>
        </div>

        {/* Option B: Join via Invite Code */}
        <div style={styles.card}>
          <div style={styles.cardHead}>
            <KeyRound size={22} color="#10b981" />
            <h3>Join Existing Flat</h3>
          </div>
          <p style={styles.desc}>
            Enter the 6-character invite code shared by your roommate.
          </p>
          <form onSubmit={handleJoinFlat} style={styles.form}>
            <input
              type="text"
              placeholder="Enter 6-Digit Code (e.g., DEMO26)"
              required
              maxLength={8}
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              style={{
                ...styles.input,
                textTransform: "uppercase",
                letterSpacing: "2px",
                fontWeight: 700,
              }}
            />
            <button type="submit" disabled={loading} style={styles.greenBtn}>
              Join Flat
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

const styles = {
  wrapper: {
    minHeight: "100vh",
    background: "#f1f5f9",
    padding: "40px 20px",
    fontFamily: "system-ui, -apple-system, sans-serif",
  },
  header: {
    maxWidth: "860px",
    margin: "0 auto 24px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logoutBtn: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    padding: "8px 14px",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    background: "#fff",
    cursor: "pointer",
  },
  error: {
    maxWidth: "860px",
    margin: "0 auto 16px",
    background: "#fee2e2",
    color: "#b91c1c",
    padding: "12px",
    borderRadius: "8px",
  },
  grid: {
    maxWidth: "860px",
    margin: "0 auto",
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: "24px",
  },
  card: {
    background: "#fff",
    padding: "28px",
    borderRadius: "14px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.06)",
  },
  cardHead: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "8px",
  },
  desc: { fontSize: "13px", color: "#64748b", marginBottom: "18px" },
  form: { display: "flex", flexDirection: "column", gap: "12px" },
  input: {
    padding: "12px",
    borderRadius: "8px",
    border: "1px solid #cbd5e1",
    fontSize: "14px",
  },
  primaryBtn: {
    padding: "12px",
    borderRadius: "8px",
    border: "none",
    background: "#2563eb",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  greenBtn: {
    padding: "12px",
    borderRadius: "8px",
    border: "none",
    background: "#10b981",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
};
