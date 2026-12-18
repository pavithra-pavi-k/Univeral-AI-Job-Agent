
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Sparkles,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight
} from "lucide-react";

import "../App.css";
import api from "../services/api";

function Register() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: ""
  });

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prevData) => ({
      ...prevData,
      [name]: value
    }));
  };

  // Handle registration using Spring Boot backend
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.fullName.trim()) {
      alert("Please enter your full name.");
      return;
    }

    if (!formData.email.trim()) {
      alert("Please enter your email address.");
      return;
    }

    if (formData.password.length < 8) {
      alert("Password must contain at least 8 characters.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/api/auth/register", {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password
      });

      const data = response.data;

      alert(data.message || "Account created successfully! Please sign in.");

      navigate("/login");

    } catch (error) {
      console.error("Registration error:", error);

      const errorMessage =
        error.response?.data?.message ||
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

      {/* Registration Card */}
      <div className="auth-card register-card">

        <div className="auth-heading">
          <h2>Create Your Account</h2>
          <p>Start your journey towards your dream career.</p>
        </div>

        <form onSubmit={handleSubmit}>

          {/* Full Name */}
          <label htmlFor="register-fullname">
            Full Name
          </label>

          <div className="auth-input">
            <User size={19} />

            <input
              id="register-fullname"
              type="text"
              name="fullName"
              placeholder="Enter your full name"
              value={formData.fullName}
              onChange={handleChange}
              autoComplete="name"
              required
            />
          </div>

          {/* Email */}
          <label htmlFor="register-email">
            Email Address
          </label>

          <div className="auth-input">
            <Mail size={19} />

            <input
              id="register-email"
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
          <label htmlFor="register-password">
            Password
          </label>

          <div className="auth-input">
            <Lock size={19} />

            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              name="password"
              placeholder="Create a password (minimum 8 characters)"
              value={formData.password}
              onChange={handleChange}
              minLength={8}
              autoComplete="new-password"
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

          {/* Confirm Password */}
          <label htmlFor="register-confirm-password">
            Confirm Password
          </label>

          <div className="auth-input">
            <Lock size={19} />

            <input
              id="register-confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              name="confirmPassword"
              placeholder="Confirm your password"
              value={formData.confirmPassword}
              onChange={handleChange}
              autoComplete="new-password"
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() =>
                setShowConfirmPassword((prev) => !prev)
              }
              aria-label={
                showConfirmPassword
                  ? "Hide confirm password"
                  : "Show confirm password"
              }
            >
              {showConfirmPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? "Creating Account..." : "Create Account"}

            {!loading && <ArrowRight size={18} />}
          </button>

        </form>

        {/* Login Link */}
        <div className="auth-footer">
          Already have an account?

          <Link to="/login">
            {" "}Sign In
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

export default Register;
