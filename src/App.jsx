import { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { ThemeProvider } from "./contexts/ThemeContext";
import Login from "./pages/Auth/Login";
import Register from "./pages/Auth/Register";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Sales from "./pages/Sales";
import Settings from "./pages/Settings";
import Layout from "./components/Layout";
import Credits from "./pages/Credits";

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user")));

  useEffect(() => {
    // Check if user is authenticated (in a real app, this would check a token)
    const auth = localStorage.getItem("isAuthenticated");
    setIsAuthenticated(auth === "true");
  }, []);

  const getManilaTimeISO = () => {
    const now = new Date();
    // Manila is UTC+8
    const manilaOffset = 8 * 60 * 60 * 1000; // 8 hours in milliseconds
    const utcTime = now.getTime() + (now.getTimezoneOffset() * 60 * 1000);
    const manilaTime = new Date(utcTime + manilaOffset);
    return manilaTime.toISOString();
  };
  
  const getManilaTimeOnly = () => {
    const now = new Date();
    // Get Manila time and format as HH:MM:SS
    const manilaTimeString = now.toLocaleTimeString('en-US', { 
      timeZone: 'Asia/Manila', 
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    return manilaTimeString;
  };

  const now = getManilaTimeISO();
  const currentTime = getManilaTimeOnly();

  return (
    <ThemeProvider>
      <Router>
        <Routes>
          <Route
            path="/login"
            element={<Login setIsAuthenticated={setIsAuthenticated} setUser={setUser} />}
          />
          <Route path="/register" element={<Register />} />
          <Route
            path="/*"
            element={
              isAuthenticated ? (
                <Layout>
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/products" element={<Products user={user}/>} />
                    <Route path="/sales" element={<Sales />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="/credits" element={<Credits/>} />
                  </Routes>
                </Layout>
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;
