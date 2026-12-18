
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Sparkles,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight
} from "lucide-react";

import "../App.css";
import api from "../services/api";

function Login() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prevData) => ({
      ...prevData,
      [name]: value
    }));
  };

  // Handle login using Spring Boot backend
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.email.trim() || !formData.password) {
      alert("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/api/auth/login", {
        email: formData.email.trim(),
        password: formData.password
      });

      const data = response.data;

      // Verify JWT token returned by backend
      if (!data.token) {
        throw new Error("Authentication token was not received.");
      }

      // Store JWT token separately for Axios interceptor
      localStorage.setItem("token", data.token);

      // Store logged-in user details
      localStorage.setItem(
        "user",
        JSON.stringify({
          userId: data.userId,
          fullName: data.fullName,
          email: data.email,
          role: data.role
        })
      );

      alert("Login successful!");

      navigate("/dashboard");

    } catch (error) {
      console.error("Login error:", error);

      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Unable to connect to backend. Please check your server.";

      alert(errorMessage);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">

      {/* Brand */}
      <div className="auth-brand">
        <div className="auth-logo">
          <Sparkles size={25} />
        </div>

        <h1>
          JobAgent<span>.</span>
        </h1>
      </div>

      {/* Login Card */}
      <div className="auth-card">

        <div className="auth-heading">
          <h2>Welcome Back!</h2>
          <p>Sign in to continue your career journey.</p>
        </div>

        <form onSubmit={handleSubmit}>

          {/* Email */}
          <label htmlFor="login-email">
            Email Address
          </label>

          <div className="auth-input">
            <Mail size={19} />

            <input
              id="login-email"
              type="email"
              name="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
              autoComplete="email"
              required
            />
          </div>

          {/* Password */}
          <label htmlFor="login-password">
            Password
          </label>

          <div className="auth-input">
            <Lock size={19} />

            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>

          {/* Login Options */}
          <div className="auth-options">

            <label className="remember-label">
              <input type="checkbox" />
              Remember me
            </label>

            <Link to="/forgot-password">
  Forgot password?
</Link>

          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? "Signing In..." : "Sign In"}

            {!loading && <ArrowRight size={18} />}
          </button>

        </form>

        {/* Register Link */}
        <div className="auth-footer">
          Don't have an account?

          <Link to="/register">
            {" "}Create Account
          </Link>
        </div>

      </div>

      {/* Footer */}
      <p className="auth-bottom">
        © 2026 Universal AI Job Agent. All rights reserved.
      </p>

    </div>
  );
}

export default Login;
