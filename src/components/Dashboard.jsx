import React, { useState, useEffect } from 'react';
import './Dashboard.css';
import API_BASE_URL from '../config/api';

// دریافت تاریخ شمسی فعلی
function getCurrentPersianDate() {
  return new Intl.DateTimeFormat('fa-IR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());
}

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [persianDate, setPersianDate] = useState('');

  useEffect(() => {
    const apiUrl = `${API_BASE_URL}/attendance/dashboard`;
    const token = localStorage.getItem('employer_token');

    if (!token) {
      setError('لطفاً وارد شوید');
      setLoading(false);
      return;
    }

    fetch(apiUrl, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    })
      .then(res => {
        if (!res.ok) throw new Error('دریافت اطلاعات از سرور ناموفق بود');
        return res.json();
      })
      .then(json => {
        setData(json);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });

    setPersianDate(getCurrentPersianDate());
  }, []);

  if (loading) return <div className="dashboard-loading">در حال بارگذاری...</div>;
  if (error) return <div className="dashboard-error">خطا: {error}</div>;

  const {
    total_branches = 0,
    total_employees = 0,
    today_checkins = 0,
    today_no_checkins = 0,
    is_holiday = false,
  } = data || {};

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>📊 داشبورد مدیریت</h1>
        <span className="persian-date">{persianDate}</span>
      </div>

      <div className="stats-grid">
        <div className="stat-card branches">
          <div className="stat-icon">🏢</div>
          <div className="stat-info">
            <span className="stat-value">{total_branches}</span>
            <span className="stat-label">شعب</span>
          </div>
        </div>

        <div className="stat-card employees">
          <div className="stat-icon">👥</div>
          <div className="stat-info">
            <span className="stat-value">{total_employees}</span>
            <span className="stat-label">کارمندان</span>
          </div>
        </div>

        <div className="stat-card checkins">
          <div className="stat-icon">✅</div>
          <div className="stat-info">
            <span className="stat-value">{today_checkins}</span>
            <span className="stat-label">ورود امروز</span>
          </div>
        </div>

        <div className="stat-card absent">
          <div className="stat-icon">❌</div>
          <div className="stat-info">
            <span className="stat-value">{today_no_checkins}</span>
            <span className="stat-label">غایبان امروز</span>
          </div>
        </div>
      </div>

      <div className={`holiday-status ${is_holiday ? 'holiday-true' : 'holiday-false'}`}>
        {is_holiday ? '📅 امروز تعطیل رسمی است' : '📅 امروز تعطیل نیست'}
      </div>
    </div>
  );
};

export default Dashboard;
