import { createContext, useState, useContext } from "react";
import API from "../api/axios";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("roomsync_user");
    return saved ? JSON.parse(saved) : null;
  });

  const saveUser = (userData) => {
    localStorage.setItem("roomsync_user", JSON.stringify(userData));
    setUser(userData);
  };

  const login = async (email, password) => {
    const { data } = await API.post("/auth/login", { email, password });
    saveUser(data);
    return data;
  };

  const register = async (formData) => {
    const { data } = await API.post("/auth/register", formData);
    saveUser(data);
    return data;
  };

  const demoLogin = async () => {
    const { data } = await API.post("/auth/demo");
    saveUser(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem("roomsync_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, saveUser, login, register, demoLogin, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
