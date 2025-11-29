import React, { useState } from "react";
import "./App.css";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);

  const handleLogin = (userData) => {
    // Remove rememberMe from user object before storing
    const { rememberMe, ...userToStore } = userData;
    setUser(userToStore);
    setIsLoggedIn(true);
    // Store login state in localStorage if remember me is checked
    if (rememberMe) {
      localStorage.setItem("ediGatewayUser", JSON.stringify(userToStore));
    }
  };

  const handleLogout = () => {
    setUser(null);
    setIsLoggedIn(false);
    localStorage.removeItem("ediGatewayUser");
  };

  // Check if user was previously logged in
  React.useEffect(() => {
    const savedUser = localStorage.getItem("ediGatewayUser");
    if (savedUser) {
      try {
        const userData = JSON.parse(savedUser);
        setUser(userData);
        setIsLoggedIn(true);
      } catch (e) {
        // Ignore parse errors
      }
    }
  }, []);

  return (
    <div className="App">
      {!isLoggedIn ? (
        <Login onLogin={handleLogin} />
      ) : (
        <Dashboard onLogout={handleLogout} user={user} />
      )}
    </div>
  );
}

export default App;
