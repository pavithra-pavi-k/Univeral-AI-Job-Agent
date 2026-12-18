
import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft, Sparkles } from "lucide-react";
import api from "../services/api";
import "../App.css";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setMessage("");

      const response = await api.post(
        "/api/auth/forgot-password",
        { email: email.trim() }
      );

      setMessage(
        response.data.message || "If the account exists, password reset instructions will be sent."
      );
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Password recovery is not available yet. Please try again later."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-brand">
        <div className="auth-logo">
          <Sparkles size={25} />
        </div>
        <h1>JobAgent<span>.</span></h1>
      </div>

      <div className="auth-card">
        <div className="auth-heading">
          <h2>Forgot Password?</h2>
          <p>Enter your registered email address to reset your password.</p>
        </div>

        <form onSubmit={handleSubmit}>
          <label htmlFor="forgot-email">Email Address</label>

          <div className="auth-input">
            <Mail size={19} />
            <input
              id="forgot-email"
              type="email"
              placeholder="Enter your registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="auth-submit"
            disabled={loading}
          >
            {loading ? "Please wait..." : "Continue"}
          </button>
        </form>

        {message && <p className="settings-message">{message}</p>}

        <div className="auth-footer">
          <Link to="/login">
            <ArrowLeft size={16} /> Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
