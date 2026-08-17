import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./EmployerLogin.css";
import API_BASE_URL from "../config/api";
import logo from "../assets/logo.jpg";

export default function EmployerLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_BASE_URL}/employer/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem("employer_token", data.token);
        navigate("/employer/dashboard");
      } else {
        setError("نام کاربری یا رمز عبور اشتباه است");
      }
    } catch {
      setError("خطا در ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="employer-login-container">
      <div className="employer-login-card">

        {/* HEADER (فقط لوگو + اسم اضافه شد) */}
        <div className="login-header">

          <div className="logo">

            <img
              src={logo}
              alt="logo"
              className="logo-icon-img"
            />

            <h1>تکسا</h1>

          </div>

          <p className="subtitle">ورود به بخش کارفرمایان</p>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="login-form">

          <div className="input-group">
            <label>نام کاربری</label>
            <div className="input-icon">
              <span className="icon">👤</span>
              <input
                type="text"
                placeholder="نام کاربری خود را وارد کنید"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
              />
            </div>
          </div>

          <div className="input-group">
            <label>رمز عبور</label>
            <div className="input-icon">
              <span className="icon">🔒</span>
              <input
                type="password"
                placeholder="رمز عبور خود را وارد کنید"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? (
              <span className="spinner"></span>
            ) : (
              "ورود به پنل"
            )}
          </button>

          {error && <div className="error-message">{error}</div>}

        </form>

        {/* FOOTER */}
        <div className="login-footer">
          <p>© ۱۴۰۴ - تکسا | سیستم حضور و غیاب</p>
        </div>

      </div>
    </div>
  );
}