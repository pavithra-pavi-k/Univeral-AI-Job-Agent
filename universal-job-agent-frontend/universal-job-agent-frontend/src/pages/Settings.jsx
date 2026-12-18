
import React, { useState } from "react";
import { User, Lock, Settings as SettingsIcon, Save } from "lucide-react";

function Settings() {
  const storedUser = JSON.parse(localStorage.getItem("user") || "{}");

  const [fullName, setFullName] = useState(storedUser.fullName || "");
  const [email, setEmail] = useState(storedUser.email || "");
  const [message, setMessage] = useState("");

  const handleSave = () => {
    if (!fullName.trim() || !email.trim()) {
      setMessage("Please enter your name and email.");
      return;
    }

    const updatedUser = {
      ...storedUser,
      fullName: fullName.trim(),
      email: email.trim()
    };

    localStorage.setItem("user", JSON.stringify(updatedUser));
    setMessage("Profile information saved on this device.");
  };

  return (
    <div className="settings-page">
      <div className="settings-header">
        <SettingsIcon size={28} />
        <div>
          <h1>Settings</h1>
          <p>Manage your profile and account preferences.</p>
        </div>
      </div>

      <section className="settings-card">
        <h2><User size={20} /> Profile Information</h2>

        <label>Full Name</label>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Enter your full name"
        />

        <label>Email Address</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
        />

        <button onClick={handleSave}>
          <Save size={18} /> Save Changes
        </button>

        {message && <p className="settings-message">{message}</p>}
      </section>

      <section className="settings-card">
        <h2><Lock size={20} /> Security</h2>
        <p>Your account is protected using your login credentials.</p>
        <p>For security, password changes are not available here yet.</p>
      </section>
    </div>
  );
}

export default Settings;
