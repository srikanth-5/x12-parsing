import React, { useState } from "react";
import "./Login.css";

const Login = ({ onLogin }) => {
  const [username, setUsername] = useState("admin@blueridge.com");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    // Simple authentication - in production, this would call an API
    if (username && password) {
      // Map username to user role and create user object
      let userRole = "Business User";
      let userName = username.split("@")[0].replace(/\./g, " ");
      userName = userName
        .split(" ")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
      let userId = Date.now();

      let userEmail = username.toLowerCase();

      // Check if admin email - assign EDI Admin role and match existing admin email
      if (
        username.toLowerCase() === "admin@edigateway.com" ||
        username.toLowerCase().includes("admin")
      ) {
        userRole = "EDI Admin";
        userName = "Srikanth"; // Default admin name
        userId = 1; // Match existing admin user ID
        userEmail = "srikanth@edigateway.com"; // Match existing admin email
      }

      const userObject = {
        id: userId,
        name: userName,
        email: userEmail,
        role: userRole,
        lastLogin: Date.now(),
        status: "Active",
        initials: userName
          .split(" ")
          .map((n) => n[0])
          .join("")
          .toUpperCase()
          .slice(0, 2),
        color:
          userRole === "EDI Admin"
            ? "indigo"
            : userRole === "Support / Ops"
            ? "orange"
            : "green",
        rememberMe: rememberMe,
      };

      onLogin(userObject);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600">
      <div className="bg-white rounded-lg shadow-2xl p-8 w-full max-w-md">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-indigo-100 rounded-full mb-3">
            <svg
              className="w-8 h-8 text-indigo-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              ></path>
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">EDI Gateway</h1>
          <p className="text-sm text-slate-600 mt-1">
            HIPAA-Compliant Transaction Hub
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
              required
            />
          </div>
          <div className="flex items-center">
            <input
              type="checkbox"
              id="remember"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 text-indigo-600 rounded"
            />
            <label htmlFor="remember" className="ml-2 text-sm text-slate-700">
              Remember me
            </label>
          </div>
          <button
            type="submit"
            className="w-full bg-indigo-600 text-white py-2.5 rounded-md hover:bg-indigo-700 transition-colors font-medium text-sm"
          >
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
