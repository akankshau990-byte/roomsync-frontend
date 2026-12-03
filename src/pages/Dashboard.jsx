import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import {
  Home,
  LogOut,
  Trash2,
  CheckCircle2,
  Circle,
  Copy,
  Share2,
  Bell,
  FileDown,
  ShieldAlert,
  Pencil,
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import API from "../api/axios";
import { useAuth } from "../context/AuthContext";

const COLORS = ["#2563eb", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"];
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [flat, setFlat] = useState(null);
  const [dashboard, setDashboard] = useState({
    expenses: [],
    settlements: [],
    categoryStats: [],
    totalMonthlySpend: 0,
  });
  const [trackerData, setTrackerData] = useState({
    tracker: { cookAttendance: [], groceryItems: [] },
    cookSummary: {
      netCookPayable: 0,
      perMemberCookShare: 0,
      absentDays: 0,
      presentDays: 0,
    },
  });

  // Monthly Budget Guardrail (Default ₹17,000)
  const [monthlyBudget, setMonthlyBudget] = useState(() => {
    const saved = localStorage.getItem("roomsync_monthly_budget");
    return saved ? Number(saved) : 17000;
  });

  // Forms & Notifications
  const [expForm, setExpForm] = useState({
    title: "",
    amount: "",
    category: "Groceries",
  });
  const [groceryInput, setGroceryInput] = useState({ item: "", quantity: "" });
  const [selectedDate, setSelectedDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const [copied, setCopied] = useState(false);
  const [liveAlert, setLiveAlert] = useState("");

  const triggerNotification = (title, body) => {
    setLiveAlert(`${title}: ${body}`);
    setTimeout(() => setLiveAlert(""), 5000);

    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body });
    }
  };

  const fetchAllData = async () => {
    try {
      const [flatRes, expRes, trackRes] = await Promise.all([
        API.get("/flats/my-flat"),
        API.get("/expenses/dashboard"),
        API.get("/tracker"),
      ]);
      setFlat(flatRes.data);
      setDashboard(expRes.data);
      setTrackerData(trackRes.data);
    } catch (err) {
      console.error("Dashboard load error:", err);
    }
  };

  useEffect(() => {
    fetchAllData();

    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }

    const socket = io(SOCKET_URL);
    if (user?.flatId) {
      socket.emit("joinFlatRoom", user.flatId);
    }

    socket.on("expenseUpdated", () => {
      fetchAllData();
      triggerNotification(
        "RoomSync Expense Update",
        "Flat expenses or settlements were just updated!",
      );
    });

    socket.on("trackerUpdated", () => {
      fetchAllData();
      triggerNotification(
        "RoomSync Grocery / Cook Update",
        "Shared grocery checklist or cook attendance was updated!",
      );
    });

    return () => socket.disconnect();
  }, [user?.flatId]);

  // Budget & Daily Guardrail Calculations
  const nonSettlementExpenses = dashboard.expenses.filter(
    (exp) => exp.category !== "Settlement",
  );

  const actualMonthlySpend = nonSettlementExpenses.reduce(
    (sum, exp) => sum + (Number(exp.amount) || 0),
    0,
  );

  const todayDateStr = new Date().toDateString();
  const todaySpend = nonSettlementExpenses
    .filter((exp) => new Date(exp.date).toDateString() === todayDateStr)
    .reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);

  const remainingBudget = monthlyBudget - actualMonthlySpend;
  const budgetPercent =
    monthlyBudget > 0
      ? Math.min(Math.round((actualMonthlySpend / monthlyBudget) * 100), 100)
      : 0;

  const today = new Date();
  const totalDaysInMonth = new Date(
    today.getFullYear(),
    today.getMonth() + 1,
    0,
  ).getDate();
  const remainingDays = Math.max(totalDaysInMonth - today.getDate() + 1, 1);

  // Budget available at the start of today so adding today's expense doesn't shrink today's target mid-day
  const budgetAtStartOfDay = remainingBudget + todaySpend;
  const safeDailyLimit =
    budgetAtStartOfDay > 0 ? Math.floor(budgetAtStartOfDay / remainingDays) : 0;
  const todayRemaining = safeDailyLimit - todaySpend;

  const handleEditBudget = () => {
    const input = window.prompt(
      "Apna Monthly Budget Target enter karein (₹):",
      monthlyBudget,
    );
    if (input === null) return;
    const parsed = Number(input);
    if (!isNaN(parsed) && parsed > 0) {
      setMonthlyBudget(parsed);
      localStorage.setItem("roomsync_monthly_budget", String(parsed));
    }
  };

  // Handlers with Soft-Lock Daily Limit Check
  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!expForm.title || !expForm.amount) return;

    const newAmount = Number(expForm.amount);
    const projectedTodaySpend = todaySpend + newAmount;
    const projectedMonthlySpend = actualMonthlySpend + newAmount;

    if (projectedMonthlySpend > monthlyBudget) {
      const proceed = window.confirm(
        `🚨 Monthly Budget Alert!\nIs expense (₹${newAmount}) ke baad aapka total kharcha ₹${projectedMonthlySpend.toLocaleString()} ho jayega, jo ₹${monthlyBudget.toLocaleString()} budget se zyada hai (next month ke paise use honge).\n\nKya aap phir bhi add karna chahti hain?`,
      );
      if (!proceed) return;
    } else if (safeDailyLimit > 0 && projectedTodaySpend > safeDailyLimit) {
      const proceed = window.confirm(
        `⚠️ Daily Spend Limit Warning!\nAaj ka kharcha ₹${projectedTodaySpend.toLocaleString()} ho jayega, jo aaj ki Safe Daily Limit (₹${safeDailyLimit}/day) se ₹${projectedTodaySpend - safeDailyLimit} zyada hai.\n\nKya aap sach mein yeh expense add karna chahti hain?`,
      );
      if (!proceed) return;
    }

    await API.post("/expenses", expForm);
    setExpForm({ title: "", amount: "", category: "Groceries" });
    fetchAllData();
  };

  const handleSettle = async (toUserId, amount) => {
    await API.post("/expenses/settle", { toUserId, amount });
    fetchAllData();
  };

  const handleDeleteExpense = async (id) => {
    await API.delete(`/expenses/${id}`);
    fetchAllData();
  };

  const handleMarkCook = async (status) => {
    await API.post("/tracker/attendance", { date: selectedDate, status });
    fetchAllData();
  };

  const handleAddGrocery = async (e) => {
    e.preventDefault();
    if (!groceryInput.item) return;
    await API.post("/tracker/grocery", groceryInput);
    setGroceryInput({ item: "", quantity: "" });
    fetchAllData();
  };

  const handleToggleGrocery = async (itemId) => {
    await API.put(`/tracker/grocery/${itemId}`);
    fetchAllData();
  };

  const handleDeleteGrocery = async (itemId) => {
    await API.delete(`/tracker/grocery/${itemId}`);
    fetchAllData();
  };

  const copyInviteCode = () => {
    if (flat?.inviteCode) {
      navigator.clipboard.writeText(flat.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleUpdateUpi = async () => {
    const currentMember = flat?.members?.find(
      (m) => m._id?.toString() === user?._id?.toString(),
    );
    const currentUpi = currentMember?.upiId || user?.upiId || "";
    const newUpi = window.prompt(
      "Apni UPI ID enter karein (e.g. akanksha@okicici):",
      currentUpi,
    );
    if (newUpi === null) return;
    await API.put("/auth/upi", { upiId: newUpi });
    fetchAllData();
  };

  const handleWhatsAppShare = () => {
    const flatTitle = flat?.flatName || "Our Flat";
    const settlementsList = dashboard.settlements || [];

    let message = `🏠 *RoomSync Expense Summary — ${flatTitle}*\n`;
    message += `💰 *Actual Spend:* ₹${actualMonthlySpend.toLocaleString()} / ₹${monthlyBudget.toLocaleString()}\n`;
    message += `🛡️ *Today's Spend:* ₹${todaySpend.toLocaleString()} / ₹${safeDailyLimit.toLocaleString()} daily limit\n\n`;

    if (settlementsList.length === 0) {
      message += `✅ *All balances are settled! Zero pending dues.*`;
    } else {
      message += `📌 *Pending Settlements (Min Cash-Flow):*\n`;
      settlementsList.forEach((s, idx) => {
        const fromName = s.from?.name || s.fromName || "Roommate";
        const toName = s.to?.name || s.toName || "Roommate";
        const upi = s.to?.upiId || s.toUpiId;
        message += `${idx + 1}. *${fromName}* pays *${toName}*: ₹${s.amount}`;
        if (upi) message += ` (UPI: ${upi})`;
        message += `\n`;
      });
    }

    if (trackerData.cookSummary.netCookPayable > 0) {
      message += `\n👩‍🍳 *Cook Payable:* ₹${trackerData.cookSummary.netCookPayable} (₹${trackerData.cookSummary.perMemberCookShare}/person)`;
    }

    message += `\n\n🔗 Track live on RoomSync: https://roomsync-frontend-kappa.vercel.app`;

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank");
  };

  const handleShareGroceryWhatsApp = () => {
    const flatTitle = flat?.flatName || "Our Flat";
    const items = trackerData.tracker.groceryItems || [];
    const pendingItems = items.filter((g) => !g.isBought);

    let message = `🛒 *RoomSync Grocery List — ${flatTitle}*\n\n`;

    if (pendingItems.length === 0) {
      message += `✅ All grocery items are bought! Nothing pending.`;
    } else {
      pendingItems.forEach((g, idx) => {
        message += `${idx + 1}. *${g.item}*${g.quantity ? ` (${g.quantity})` : ""} — _added by ${g.addedBy}_\n`;
      });
    }

    message += `\n🔗 Update live list: https://roomsync-frontend-kappa.vercel.app`;

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, "_blank");
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    const flatTitle = flat?.flatName || "RoomSync Flat";
    const reportDate = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    // Header Banner
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 32, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text("RoomSync — Monthly Expense Statement", 14, 15);
    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Flat: ${flatTitle}  |  Generated: ${reportDate}  |  Members: ${flat?.members?.map((m) => m.name).join(", ") || "-"}`,
      14,
      24,
    );

    // Summary KPIs
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    doc.text("1. Financial, Budget & Cook Summary", 14, 42);

    autoTable(doc, {
      startY: 46,
      head: [["Metric", "Details"]],
      body: [
        [
          "Monthly Budget vs Actual Spend",
          `Rs. ${actualMonthlySpend.toLocaleString("en-IN")} spent out of Rs. ${monthlyBudget.toLocaleString("en-IN")} (${budgetPercent}%)`,
        ],
        [
          "Remaining Budget & Safe Daily Limit",
          `Rs. ${remainingBudget.toLocaleString("en-IN")} left (Safe limit: Rs. ${safeDailyLimit}/day for ${remainingDays} days)`,
        ],
        [
          "Pending Settlements",
          `${dashboard.settlements.length} Direct Transaction(s)`,
        ],
        [
          "Cook Net Payable",
          `Rs. ${trackerData.cookSummary.netCookPayable || 0} (Present: ${trackerData.cookSummary.presentDays || 0}d, Absent: ${trackerData.cookSummary.absentDays || 0}d)`,
        ],
      ],
      theme: "grid",
      headStyles: { fillColor: [37, 99, 235] },
    });

    // Simplified Settlements Table
    let nextY = doc.lastAutoTable.finalY + 10;
    doc.text("2. Simplified Settlements (Min Cash-Flow)", 14, nextY);

    const settlementRows =
      dashboard.settlements.length > 0
        ? dashboard.settlements.map((s, idx) => [
            idx + 1,
            s.from?.name || s.fromName || "Roommate",
            s.to?.name || s.toName || "Roommate",
            s.to?.upiId || s.toUpiId || "Not Set",
            `Rs. ${s.amount}`,
          ])
        : [["-", "All balances settled!", "-", "-", "Rs. 0"]];

    autoTable(doc, {
      startY: nextY + 4,
      head: [["#", "Payer", "Receiver", "Receiver UPI", "Amount"]],
      body: settlementRows,
      theme: "striped",
      headStyles: { fillColor: [16, 185, 129] },
    });

    // Expense Ledger Table
    nextY = doc.lastAutoTable.finalY + 10;
    doc.text("3. Itemized Flat Expenses", 14, nextY);

    const expenseRows =
      dashboard.expenses.length > 0
        ? dashboard.expenses.map((exp, idx) => [
            idx + 1,
            new Date(exp.date).toLocaleDateString("en-IN"),
            exp.title,
            exp.category,
            exp.paidBy?.name || "Member",
            `Rs. ${exp.amount}`,
          ])
        : [["-", "-", "No expenses recorded", "-", "-", "Rs. 0"]];

    autoTable(doc, {
      startY: nextY + 4,
      head: [["#", "Date", "Title", "Category", "Paid By", "Amount"]],
      body: expenseRows,
      theme: "grid",
      headStyles: { fillColor: [15, 23, 42] },
    });

    const cleanFileName = `${flatTitle.replace(/\s+/g, "_")}_Statement.pdf`;
    doc.save(cleanFileName);
  };

  const myMember = flat?.members?.find(
    (m) => m._id?.toString() === user?._id?.toString(),
  );

  const barColor =
    budgetPercent >= 90
      ? "#ef4444"
      : budgetPercent >= 75
        ? "#f59e0b"
        : "#10b981";

  return (
    <div>
      {/* Live Real-Time Toast Banner */}
      {liveAlert && (
        <div
          style={{
            position: "fixed",
            bottom: "20px",
            right: "20px",
            backgroundColor: "#0f172a",
            color: "#ffffff",
            padding: "12px 16px",
            borderRadius: "10px",
            boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            zIndex: 1000,
            fontSize: "13px",
            borderLeft: "4px solid #38bdf8",
          }}
        >
          <Bell size={16} color="#38bdf8" />
          <span>{liveAlert}</span>
        </div>
      )}

      {/* Top Navbar */}
      <nav className="navbar">
        <div className="nav-brand">
          <Home size={22} color="#38bdf8" />
          <div>
            <strong>{flat?.flatName || "RoomSync"}</strong>
            <div style={{ fontSize: "12px", color: "#94a3b8" }}>
              {flat?.members?.map((m) => m.name).join(" • ")}
            </div>
          </div>
          {flat?.inviteCode && (
            <button
              onClick={copyInviteCode}
              className="nav-badge"
              style={{ cursor: "pointer" }}
            >
              Code: {flat.inviteCode}{" "}
              <Copy size={12} style={{ marginLeft: 4 }} />
              {copied ? " Copied!" : ""}
            </button>
          )}
        </div>

        <div className="nav-actions">
          <span style={{ fontSize: "14px" }}>Hi, {user?.name}</span>
          <button
            onClick={handleUpdateUpi}
            className="nav-badge"
            style={{ cursor: "pointer" }}
            title="Update your UPI ID"
          >
            {myMember?.upiId ? `UPI: ${myMember.upiId}` : "+ Set UPI"}
          </button>
          <button onClick={logout} className="btn-logout">
            <LogOut size={15} /> Logout
          </button>
        </div>
      </nav>

      <div className="container">
        {/* KPI Strip */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">Actual Monthly Spend</div>
            <div className="kpi-value">
              ₹{actualMonthlySpend.toLocaleString()}
            </div>
          </div>
          <div className="kpi-card green">
            <div className="kpi-label">Pending Settlements</div>
            <div className="kpi-value">
              {dashboard.settlements.length} Transactions
            </div>
          </div>
          <div className="kpi-card amber">
            <div className="kpi-label">Cook Net Payable</div>
            <div className="kpi-value">
              ₹{trackerData.cookSummary.netCookPayable}
            </div>
          </div>
          <div className="kpi-card purple">
            <div className="kpi-label">Today&apos;s Spend / Limit</div>
            <div className="kpi-value">
              ₹{todaySpend} / ₹{safeDailyLimit}
            </div>
          </div>
        </div>

        {/* Smart Monthly Budget & Daily Self-Control Guardrail */}
        <div
          className="card"
          style={{
            marginBottom: "20px",
            borderLeft: `5px solid ${barColor}`,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
              marginBottom: "10px",
            }}
          >
            <div>
              <strong style={{ fontSize: "15px", color: "#0f172a" }}>
                🛡️ Monthly Budget Guardrail: ₹
                {actualMonthlySpend.toLocaleString()} / ₹
                {monthlyBudget.toLocaleString()} ({budgetPercent}%)
              </strong>
              <div style={{ fontSize: "13px", color: "#475569", marginTop: 3 }}>
                {remainingBudget >= 0 ? (
                  <>
                    Remaining:{" "}
                    <strong>₹{remainingBudget.toLocaleString()}</strong> for{" "}
                    <strong>{remainingDays} days</strong> •{" "}
                    <span
                      style={{
                        color: todayRemaining >= 0 ? "#059669" : "#dc2626",
                        fontWeight: 600,
                      }}
                    >
                      {todayRemaining >= 0
                        ? `Aaj ₹${todayRemaining} aur kharch kar sakti hain (Daily Limit: ₹${safeDailyLimit})`
                        : `Aaj ki daily limit ₹${Math.abs(todayRemaining)} cross ho gayi hai!`}
                    </span>
                  </>
                ) : (
                  <span style={{ color: "#dc2626", fontWeight: 600 }}>
                    Over-budget by ₹{Math.abs(remainingBudget).toLocaleString()}
                    ! Next month&apos;s funds are being used.
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={handleEditBudget}
              style={{
                backgroundColor: "#f1f5f9",
                color: "#0f172a",
                border: "1px solid #cbd5e1",
                borderRadius: "6px",
                padding: "6px 10px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <Pencil size={12} /> Set Budget (₹{monthlyBudget.toLocaleString()}
              )
            </button>
          </div>

          {/* Progress Bar */}
          <div
            style={{
              width: "100%",
              height: "10px",
              backgroundColor: "#e2e8f0",
              borderRadius: "999px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${budgetPercent}%`,
                height: "100%",
                backgroundColor: barColor,
                transition: "width 0.3s ease",
              }}
            />
          </div>

          {(budgetPercent >= 80 || todayRemaining < 0) && (
            <div
              style={{
                marginTop: "10px",
                padding: "8px 12px",
                backgroundColor: "#fef2f2",
                color: "#b91c1c",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <ShieldAlert size={15} />
              {todayRemaining < 0
                ? `Self-Control Alert: Aaj aap ₹${todaySpend} kharch kar chuki hain (Limit: ₹${safeDailyLimit}). Baaki din non-essential kharcha rokein!`
                : `Alert: ${budgetPercent}% of your ₹${monthlyBudget.toLocaleString()} monthly budget is used! Keep daily spend under ₹${safeDailyLimit}/day.`}
            </div>
          )}
        </div>

        {/* Main 2-Column Workspace */}
        <div className="main-grid">
          {/* LEFT COLUMN: Expenses + Analytics */}
          <div>
            {/* Add Expense Card */}
            <div className="card">
              <div className="card-title">
                Add Shared Flat Expense (Auto Equal Split)
              </div>
              <form onSubmit={handleAddExpense} className="inline-form">
                <input
                  className="input-field"
                  placeholder="Title (e.g., Milk, Wi-Fi, Rent)"
                  value={expForm.title}
                  onChange={(e) =>
                    setExpForm({ ...expForm, title: e.target.value })
                  }
                  required
                />
                <input
                  className="input-field"
                  type="number"
                  placeholder="Amount (₹)"
                  value={expForm.amount}
                  onChange={(e) =>
                    setExpForm({ ...expForm, amount: e.target.value })
                  }
                  required
                />
                <select
                  className="select-field"
                  value={expForm.category}
                  onChange={(e) =>
                    setExpForm({ ...expForm, category: e.target.value })
                  }
                >
                  <option value="Groceries">Groceries</option>
                  <option value="Rent">Rent</option>
                  <option value="Utilities">Utilities</option>
                  <option value="Cook/Maid">Cook/Maid</option>
                  <option value="Other">Other</option>
                </select>
                <button type="submit" className="btn-primary">
                  + Add
                </button>
              </form>

              {/* Expense Feed */}
              <div style={{ maxHeight: "320px", overflowY: "auto" }}>
                {dashboard.expenses.map((exp) => (
                  <div key={exp._id} className="list-item">
                    <div>
                      <strong>{exp.title}</strong>
                      <span className="tag">{exp.category}</span>
                      <div
                        style={{
                          fontSize: "12px",
                          color: "#64748b",
                          marginTop: "3px",
                        }}
                      >
                        Paid by <strong>{exp.paidBy?.name}</strong> •{" "}
                        {new Date(exp.date).toLocaleDateString()}
                      </div>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                      }}
                    >
                      <strong>₹{exp.amount}</strong>
                      <Trash2
                        size={16}
                        color="#ef4444"
                        style={{ cursor: "pointer" }}
                        onClick={() => handleDeleteExpense(exp._id)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Category Pie Chart */}
            {dashboard.categoryStats.length > 0 && (
              <div className="card">
                <div className="card-title">Monthly Spending Breakdown</div>
                <div style={{ width: "100%", height: 220 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={dashboard.categoryStats}
                        dataKey="totalSpent"
                        nameKey="_id"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label={(entry) => `${entry._id}: ₹${entry.totalSpent}`}
                      >
                        {dashboard.categoryStats.map((_, index) => (
                          <Cell
                            key={index}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Simplified Debts + Cook Tracker + Live Grocery */}
          <div>
            {/* Graph Debt Simplification Card */}
            <div className="card">
              <div
                className="card-title"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "8px",
                }}
              >
                <span>Simplified Settlements (Min Cash-Flow)</span>
                <div style={{ display: "flex", gap: "6px" }}>
                  <button
                    onClick={handleDownloadPDF}
                    style={{
                      backgroundColor: "#2563eb",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "6px",
                      padding: "6px 10px",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <FileDown size={13} /> Export PDF
                  </button>
                  <button
                    onClick={handleWhatsAppShare}
                    style={{
                      backgroundColor: "#16a34a",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "6px",
                      padding: "6px 10px",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <Share2 size={13} /> WhatsApp
                  </button>
                </div>
              </div>
              {dashboard.settlements.length === 0 ? (
                <p
                  style={{
                    color: "#10b981",
                    fontWeight: 600,
                    fontSize: "14px",
                  }}
                >
                  All balances are settled! Zero pending dues.
                </p>
              ) : (
                dashboard.settlements.map((s, idx) => (
                  <div key={idx} className="list-item">
                    <div style={{ fontSize: "14px" }}>
                      <strong>{s.from?.name || s.fromName}</strong> pays{" "}
                      <strong>{s.to?.name || s.toName}</strong>
                      <div
                        style={{
                          fontSize: "16px",
                          fontWeight: 700,
                          color: "#2563eb",
                        }}
                      >
                        ₹{s.amount}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "8px" }}>
                      {s.upiDeepLink && (
                        <a href={s.upiDeepLink} className="btn-upi">
                          Pay UPI
                        </a>
                      )}
                      <button
                        onClick={() =>
                          handleSettle(
                            s.to?._id || s.to?.id || s.toId,
                            s.amount,
                          )
                        }
                        className="btn-success"
                      >
                        Mark Paid
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Cook Attendance & Salary Auto-Calculator */}
            <div className="card">
              <div className="card-title">
                Cook Attendance & Salary Calculator
              </div>
              <div
                style={{
                  fontSize: "13px",
                  color: "#475569",
                  marginBottom: "10px",
                }}
              >
                Base Fee:{" "}
                <strong>₹{trackerData.cookSummary.monthlyBaseFee || 0}</strong>{" "}
                | Absent: <strong>{trackerData.cookSummary.absentDays}d</strong>{" "}
                | Present:{" "}
                <strong>{trackerData.cookSummary.presentDays}d</strong>
              </div>
              <input
                type="date"
                className="input-field"
                style={{ width: "100%" }}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
              <div className="status-pills">
                <button
                  onClick={() => handleMarkCook("Present")}
                  className="pill-btn present"
                >
                  Present
                </button>
                <button
                  onClick={() => handleMarkCook("Half-Day")}
                  className="pill-btn half"
                >
                  Half-Day
                </button>
                <button
                  onClick={() => handleMarkCook("Absent")}
                  className="pill-btn absent"
                >
                  Absent
                </button>
              </div>
            </div>

            {/* Real-Time Socket.io Grocery Board */}
            <div className="card">
              <div
                className="card-title"
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span>Live Shared Grocery Checklist</span>
                <button
                  onClick={handleShareGroceryWhatsApp}
                  style={{
                    backgroundColor: "#16a34a",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "6px 10px",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <Share2 size={13} /> Send List
                </button>
              </div>
              <form onSubmit={handleAddGrocery} className="inline-form">
                <input
                  className="input-field"
                  placeholder="Item (e.g., Amul Milk)"
                  value={groceryInput.item}
                  onChange={(e) =>
                    setGroceryInput({ ...groceryInput, item: e.target.value })
                  }
                  required
                />
                <input
                  className="input-field"
                  style={{ maxWidth: "100px" }}
                  placeholder="Qty (2L)"
                  value={groceryInput.quantity}
                  onChange={(e) =>
                    setGroceryInput({
                      ...groceryInput,
                      quantity: e.target.value,
                    })
                  }
                />
                <button type="submit" className="btn-primary">
                  Add
                </button>
              </form>

              {trackerData.tracker.groceryItems.map((g) => (
                <div key={g._id} className="list-item">
                  <div
                    onClick={() => handleToggleGrocery(g._id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      cursor: "pointer",
                    }}
                  >
                    {g.isBought ? (
                      <CheckCircle2 size={18} color="#10b981" />
                    ) : (
                      <Circle size={18} color="#94a3b8" />
                    )}
                    <span className={g.isBought ? "grocery-done" : ""}>
                      <strong>{g.item}</strong> ({g.quantity}) —{" "}
                      <small style={{ color: "#64748b" }}>by {g.addedBy}</small>
                    </span>
                  </div>
                  <Trash2
                    size={15}
                    color="#ef4444"
                    style={{ cursor: "pointer" }}
                    onClick={() => handleDeleteGrocery(g._id)}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
