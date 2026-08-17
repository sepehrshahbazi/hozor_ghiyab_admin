import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import "./EmployeeMonthDetails.css";
import API_BASE_URL from "../config/api";
import { formatDuration } from "../utils/formatDuration";

const persianMonths = [
  "فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور",
  "مهر","آبان","آذر","دی","بهمن","اسفند"
];

const weekDays = ["یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنج‌شنبه","جمعه","شنبه"];

const formatTime = (dateStr) =>
  dateStr
    ? new Date(dateStr).toLocaleTimeString("fa-IR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const getWeekDay = (dateStr) =>
  dateStr ? weekDays[new Date(dateStr).getDay()] : "";

const formatJalaliDate = (dateStr) =>
  dateStr
    ? new Date(dateStr).toLocaleDateString("fa-IR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      })
    : "—";

export default function EmployeeMonthDetails() {
  const { id, year, month } = useParams();

  const [attendance, setAttendance] = useState([]);
  const [employee, setEmployee] = useState(null);
  const [monthSummary, setMonthSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("employer_token");

  const fetchData = async () => {
    try {
      setLoading(true);

      const empRes = await fetch(`${API_BASE_URL}/employees/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (empRes.ok) setEmployee(await empRes.json());

      const res = await fetch(
        `${API_BASE_URL}/attendance/employee/${id}/monthly-summary?year=${year}&month=${month}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.ok) {
        const data = await res.json();
        setAttendance(data.reports || []);
        setMonthSummary({
          totalWorkedSeconds: data.total_worked_seconds_month || 0,
          monthDiff: data.overtime_or_shortage_month || 0,
        });
      } else {
        setAttendance([]);
        setMonthSummary({ totalWorkedSeconds: 0, monthDiff: 0 });
      }
    } catch (err) {
      console.error(err);
      setAttendance([]);
      setMonthSummary({ totalWorkedSeconds: 0, monthDiff: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id, year, month]);

  if (loading) {
    return <div className="month-loading">در حال بارگذاری...</div>;
  }

  return (
    <div className="month-details-container">
      <div className="month-header">
        <Link to="/employer/reports" className="back-link">
          ← بازگشت به گزارشات
        </Link>
        <div className="employee-title">
          <h2>
            {employee
              ? `${employee.first_name} ${employee.last_name}`
              : `کارمند ${id}`}
          </h2>
          <div className="month-badge">
            {persianMonths[month - 1]} {year}
          </div>
        </div>
      </div>

      {monthSummary && (
        <div className="month-summary">
          <div className="summary-card blue">
            <div>کل کارکرد ماه</div>
            <strong>{formatDuration(monthSummary.totalWorkedSeconds)}</strong>
          </div>
          <div
            className={`summary-card ${
              monthSummary.monthDiff >= 0 ? "green" : "red"
            }`}
          >
            <div>
              {monthSummary.monthDiff >= 0 ? "اضافه‌کاری ماه" : "کسری کار ماه"}
            </div>
            <strong>{formatDuration(Math.abs(monthSummary.monthDiff))}</strong>
          </div>
        </div>
      )}

      {attendance.length === 0 ? (
        <div className="empty-state">هیچ رکوردی برای این ماه وجود ندارد.</div>
      ) : (
        <div className="table-wrapper">
          <table className="details-table">
            <thead>
              <tr>
                <th>#</th>
                <th>تاریخ</th>
                <th>روز</th>
                <th>ورود</th>
                <th>خروج</th>
                <th>کارکرد</th>
                <th>اضافه‌کاری</th>
                <th>کسری</th>
                <th>ورود خارج از شعبه</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((item, idx) => {
                const isOutside = item.outside_branch === true;
                const rowClass = isOutside ? "row-outside" : "";

                return (
                  <tr key={idx} className={rowClass}>
                    <td>{idx + 1}</td>
                    <td>{formatJalaliDate(item.date)}</td>
                    <td>{getWeekDay(item.date)}</td>
                    <td>{formatTime(item.first_check_in)}</td>
                    <td>{formatTime(item.last_check_out)}</td>
                    <td>{formatDuration(item.total_worked_seconds)}</td>
                    <td style={{ color: "#2ecc71" }}>
                      {formatDuration(item.total_overtime_seconds)}
                    </td>
                    <td style={{ color: "#e74c3c" }}>
                      {formatDuration(item.total_shortage_seconds)}
                    </td>
                    <td>
                      {isOutside ? (
                        <span className="badge-outside">⚠️ خارج از محدوده</span>
                      ) : (
                        <span className="badge-inside">✅ داخل محدوده</span>
                      )}
                    </td>
                    <td>
                      <Link
                        className="details-btn"
                        to={`/employer/employee/${id}/day-details/${item.date?.slice(0, 10)}`}
                      >
                        مشاهده
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
