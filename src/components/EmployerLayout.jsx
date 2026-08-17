import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import logo from "../assets/logo.jpg"; // مسیر رو با توجه به محل فایلت تنظیم کن
import "./EmployerLayout.css";

export default function EmployerLayout() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const logout = () => {
    localStorage.removeItem("employer_token");
    navigate("/employer/login");
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="employer-layout">

      {/* MOBILE HEADER */}
      <div className="mobile-header">
        <button className="hamburger" onClick={toggleSidebar}>
          <span className="hamburger-line"></span>
          <span className="hamburger-line"></span>
          <span className="hamburger-line"></span>
        </button>

        <span className="mobile-logo">تکسا</span>
      </div>

      {/* OVERLAY */}
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={closeSidebar}></div>
      )}

      {/* SIDEBAR */}
      <aside className={`sidebar ${sidebarOpen ? "sidebar--open" : ""}`}>

        {/* HEADER WITH LOGO */}
        <div className="sidebar-header">

          <div className="sidebar-brand">
            <img
              src={logo}
              alt="logo"
              className="sidebar-logo"
            />

            <div className="brand-text">
              <h2>تکسا</h2>
              <span>پنل کارفرما</span>
            </div>
          </div>

          <button className="sidebar-close" onClick={closeSidebar}>
            ✕
          </button>

        </div>

        {/* NAVIGATION */}
        <nav className="sidebar-nav">

          <NavLink
            to="/employer/dashboard"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
            onClick={closeSidebar}
          >
            <span className="nav-icon">📊</span>
            <span>داشبورد</span>
          </NavLink>

          <NavLink
            to="/employer/branches"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
            onClick={closeSidebar}
          >
            <span className="nav-icon">🏢</span>
            <span>شعبات</span>
          </NavLink>

          <NavLink
            to="/employer/employees"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
            onClick={closeSidebar}
          >
            <span className="nav-icon">👥</span>
            <span>کارمندان</span>
          </NavLink>

          <NavLink
            to="/employer/assign-branch"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
            onClick={closeSidebar}
          >
            <span className="nav-icon">🔗</span>
            <span>انتساب به شعبه</span>
          </NavLink>

          <NavLink
            to="/employer/reports"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
            onClick={closeSidebar}
          >
            <span className="nav-icon">📊</span>
            <span>گزارشات</span>
          </NavLink>

          <NavLink
            to="/employer/holidays"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
            onClick={closeSidebar}
          >
            <span className="nav-icon">📅</span>
            <span>تعطیلات</span>
          </NavLink>

          <NavLink
            to="/employer/discrepancy"
            className={({ isActive }) =>
              isActive ? "nav-link active" : "nav-link"
            }
            onClick={closeSidebar}
          >
            <span className="nav-icon">⚠️</span>
            <span>مغایرت‌ها</span>
          </NavLink>

          {/* LOGOUT */}
          <button onClick={logout} className="logout-btn">
            <span className="nav-icon">🚪</span>
            <span>خروج</span>
          </button>

        </nav>
      </aside>

      {/* MAIN */}
      <main className="main-content">
        <div className="content-container">
          <Outlet />
        </div>
      </main>

    </div>
  );
}
