import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./ReportsList.css";
import API_BASE_URL from "../config/api";

const persianMonths = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
];

const getDaysInPersianMonth = (year, month) => {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  const isLeap = [1, 5, 9, 13, 17, 22, 26, 30].includes(year % 33);
  return isLeap ? 30 : 29;
};

// محاسبه آمار حضور (بدون تغییر)
const calculateStats = (attendanceDays, year, month) => {
  const totalDays = getDaysInPersianMonth(year, month);
  if (!Array.isArray(attendanceDays)) {
    return {
      present_days: 0,
      absent_days: totalDays,
      attendance_rate: 0,
      out_of_branch_days: 0,
      total_days: totalDays,
    };
  }
  const presentDates = new Set();
  attendanceDays.forEach((d) => {
    if (d.date) {
      presentDates.add(new Date(d.date).getDate());
    }
  });
  return {
    present_days: presentDates.size,
    absent_days: totalDays - presentDates.size,
    attendance_rate: totalDays > 0 ? (presentDates.size / totalDays) * 100 : 0,
    out_of_branch_days: 0, // بعداً از API گرفته می‌شود
    total_days: totalDays,
  };
};

// فرمت ثانیه به ساعت و دقیقه
const formatTime = (seconds) => {
  const abs = Math.abs(seconds);
  const hours = Math.floor(abs / 3600);
  const minutes = Math.floor((abs % 3600) / 60);
  return `${hours} ساعت و ${minutes} دقیقه`;
};

// نمایش اضافه‌کار یا کسری (اختیاری)
const renderOvertime = (seconds) => {
  if (!seconds) return <span>0</span>;
  if (seconds > 0) {
    return <span className="overtime-text">اضافه‌کاری: {formatTime(seconds)}</span>;
  }
  return <span className="shortage-text">کسری کار: {formatTime(seconds)}</span>;
};

export default function ReportsList() {
  const [employees, setEmployees] = useState([]);
  const [availableYears, setAvailableYears] = useState([1405]);
  const [year, setYear] = useState(1405);
  const [month, setMonth] = useState(1);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const token = localStorage.getItem("employer_token");

  useEffect(() => {
    const savedYears = localStorage.getItem("holiday_years");
    if (savedYears) {
      const parsed = JSON.parse(savedYears);
      setAvailableYears(parsed);
      if (parsed.length) setYear(parsed[0]);
    }
  }, []);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/employees/`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          setEmployees((await res.json()) || []);
        } else {
          setError("خطا در دریافت لیست کارمندان");
        }
      } catch {
        setError("خطا در ارتباط با سرور");
      }
    };
    fetchEmployees();
  }, [token]);

  const loadReports = async () => {
    if (!employees.length) return;
    setLoading(true);
    setError(null);

    try {
      const result = await Promise.all(
        employees.map(async (emp) => {
          try {
            const res = await fetch(
              `${API_BASE_URL}/attendance/employee/${emp.id}/monthly-summary?year=${year}&month=${month}`,
              { headers: { Authorization: `Bearer ${token}` } }
            );
            if (!res.ok) throw new Error();
            const data = await res.json();

            // محاسبه آمار حضور از reports
            const stats = calculateStats(data.reports, year, month);

            // دریافت فیلدهای جدید از پاسخ API
            stats.out_of_branch_days = data.out_of_branch_days || 0;
            stats.overtime_or_shortage_month = data.overtime_or_shortage_month || 0; // (اختیاری)

            // فیلدهای جدید (ثانیه → ساعت)
            stats.regular_hours = (data.total_regular_seconds_month || 0) / 3600;
            stats.overtime_hours = (data.total_overtime_seconds_month || 0) / 3600;
            stats.holiday_hours = (data.total_holiday_seconds_month || 0) / 3600;
            // جمع وزنی از قبل محاسبه شده است (weighted_total_hours)
            stats.weighted_hours = data.weighted_total_hours || 0;

            return { ...emp, summary: stats };
          } catch {
            // در صورت خطا، فقط آمار حضور محاسبه شود
            return {
              ...emp,
              summary: calculateStats(null, year, month),
            };
          }
        })
      );
      setReports(result);
    } catch {
      setError("خطا در بارگذاری گزارشات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (employees.length) loadReports();
  }, [year, month, employees.length]);

  return (
    <div className="reports-container">
      <div className="reports-header">
        <h2>📊 گزارشات ماهانه کارمندان</h2>
        <p className="subtitle">مشاهده خلاصه حضور و غیاب</p>
      </div>

      <div className="filter-section">
        <select value={year} onChange={(e) => setYear(+e.target.value)}>
          {availableYears.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select value={month} onChange={(e) => setMonth(+e.target.value)}>
          {persianMonths.map((m, i) => (
            <option key={i} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
        <button onClick={loadReports} disabled={loading}>
          {loading ? "در حال بارگذاری..." : "جستجو"}
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="table-container">
        <table className="reports-table">
          <thead>
            <tr>
              <th>کارمند</th>
              <th>حضور</th>
              <th>غیبت</th>
              <th>درصد حضور</th>
              <th>ساعت عادی</th>
              <th>اضافه‌کار</th>
              <th>تعطیل‌کاری</th>
              <th>جمع وزنی</th>
              <th>جزئیات</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((emp) => (
              <tr key={emp.id}>
                <td className="employee-name">
                  {emp.first_name} {emp.last_name}
                </td>
                <td className="success-text">{emp.summary.present_days}</td>
                <td className="danger-text">{emp.summary.absent_days}</td>
                <td>
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${emp.summary.attendance_rate}%` }}
                    />
                    <span>{emp.summary.attendance_rate.toFixed(1)}%</span>
                  </div>
                </td>
                <td>{emp.summary.regular_hours.toFixed(1)}</td>
                <td className="overtime-text">{emp.summary.overtime_hours.toFixed(1)}</td>
                <td className="holiday-text">{emp.summary.holiday_hours.toFixed(1)}</td>
                <td className="weighted-text">
                  <strong>{emp.summary.weighted_hours.toFixed(1)}</strong>
                </td>
                <td>
                  <Link
                    to={`/employer/employee/${emp.id}/month/${year}/${month}`}
                    className="btn-details"
                  >
                    📅 جزئیات
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {reports.length > 0 && (
        <div className="summary-footer">
          <div>
            مجموع حضور: <strong>
              {reports.reduce((a, b) => a + b.summary.present_days, 0)}
            </strong>
          </div>
          <div>
            مجموع غیبت: <strong>
              {reports.reduce((a, b) => a + b.summary.absent_days, 0)}
            </strong>
          </div>
          <div>
            میانگین حضور: <strong>
              {(reports.reduce((a, b) => a + b.summary.attendance_rate, 0) / reports.length).toFixed(1)}%
            </strong>
          </div>
          <div>
            مجموع ساعت عادی: <strong>
              {reports.reduce((a, b) => a + b.summary.regular_hours, 0).toFixed(1)}
            </strong>
          </div>
          <div>
            مجموع اضافه‌کار: <strong>
              {reports.reduce((a, b) => a + b.summary.overtime_hours, 0).toFixed(1)}
            </strong>
          </div>
          <div>
            مجموع تعطیل‌کاری: <strong>
              {reports.reduce((a, b) => a + b.summary.holiday_hours, 0).toFixed(1)}
            </strong>
          </div>
          <div>
            جمع وزنی کل: <strong>
              {reports.reduce((a, b) => a + b.summary.weighted_hours, 0).toFixed(1)}
            </strong>
          </div>
        </div>
      )}
    </div>
  );
}