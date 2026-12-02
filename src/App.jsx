import { useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import FlatSetup from "./pages/FlatSetup";
import Dashboard from "./pages/Dashboard";

export default function App() {
  const { user } = useAuth();

  if (!user) return <Login />;
  if (!user.flatId) return <FlatSetup />;
  return <Dashboard />;
}
