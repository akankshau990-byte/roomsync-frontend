# 🏠 RoomSync — Smart PG & Flatmate Expense, Debt Simplification & Chores Manager

**RoomSync** is a full-stack, real-time collaborative web application built with the **MERN Stack** and **Socket.io** to solve everyday shared-living challenges for students and working professionals in PGs and rented flats.

🔗 **Live Demo:** [https://roomsync-frontend-kappa.vercel.app](https://roomsync-frontend-kappa.vercel.app)  
⚡ **1-Click Guest Demo:** Click **"Try Live Demo (No Signup)"** on the login screen to test a pre-seeded 4-roommate workspace immediately.

---

## ✨ Key Features

- **📉 Greedy Min-Cash-Flow Debt Simplification:** Reduces complex $N \times (N-1)/2$ pairwise roommate debts into the minimum possible direct transactions using a greedy creditor-debtor matching algorithm.
- **📲 Dynamic UPI Deep-Linking & One-Click Settle:** Generates instant `upi://pay` deep links with pre-filled receiver UPI ID and settlement amount, plus a navbar **Set UPI** updater.
- **⚡ Real-Time Multi-User Sync (Socket.io):** Instant WebSocket room broadcasting (`joinFlatRoom`) for shared grocery checklists, expense updates, and live browser push notifications across all flatmates' devices.
- **👩‍🍳 Automated Cook Attendance & Pro-Rata Salary Calculator:** Tracks daily cook status (`Present`, `Half-Day`, `Absent`), auto-deducts absent days from the monthly base fee, and calculates each roommate's exact share.
- **📊 Category Spending Analytics:** Interactive monthly spending breakdown powered by MongoDB aggregation pipelines and **Recharts**.
- **💬 One-Click WhatsApp Summaries:** Formats and shares pending Min-Cash-Flow settlements and unbought grocery lists directly to flat WhatsApp groups.
- **🔐 Secure Authentication & Workspace Invites:** JWT-based authentication, `bcryptjs` password hashing, and 6-character flat invite codes.

---

## 🛠️ Tech Stack

| Layer          | Technologies                                                                 |
| :------------- | :--------------------------------------------------------------------------- |
| **Frontend**   | React 18 (Vite), Axios, Socket.io-client, Recharts, Lucide React, Custom CSS |
| **Backend**    | Node.js, Express.js, Socket.io, JSON Web Tokens (JWT), Bcrypt.js             |
| **Database**   | MongoDB Atlas, Mongoose ODM (Aggregation Pipelines)                          |
| **Deployment** | Vercel (Frontend), Render (Backend), GitHub CI/CD                            |

---

## 🧠 How Debt Simplification Works

Instead of every roommate paying multiple people separately:

1. Net balance is computed for every flatmate: $\text{Net Balance} = \text{Total Paid} - \text{Total Share Owed}$.
2. Members are partitioned into **Debtors** ($\text{balance} < 0$) and **Creditors** ($\text{balance} > 0$), sorted in descending order.
3. A greedy two-pointer approach matches the largest debtor with the largest creditor until all balances converge to zero, minimizing total transactions.

---

## 🚀 Local Setup & Installation

### 1. Clone Repositories

```bash
git clone [https://github.com/akankshabbu6-ops/roomsync-backend.git](https://github.com/akankshabbu6-ops/roomsync-backend.git)
git clone [https://github.com/akankshabbu6-ops/roomsync-frontend.git](https://github.com/akankshabbu6-ops/roomsync-frontend.git)
```
