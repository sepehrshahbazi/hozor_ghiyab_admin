import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import API_BASE_URL from "../config/api";
import { formatHoursDuration } from "../utils/formatDuration";

export default function EmployeeMonthlyReport() {
  const { employeeId, year, month } = useParams();
  const [data, setData] = useState(null);
  const token = localStorage.getItem("employer_token");

  useEffect(() => {
    fetch(`${API_BASE_URL}/attendance/employee/${employeeId}/monthly-summary?year=${year}&month=${month}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => res.json())
      .then(setData);
  }, [employeeId, year, month]);

  if (!data) return <div>در حال بارگذاری...</div>;

  return (
    <div>
      <h2>گزارش روزانه کارمند</h2>
      <table className="data-table">
        <thead><tr><th>تاریخ</th><th>وضعیت</th><th>ورود اول</th><th>خروج آخر</th><th>مدت کار</th><th>جزئیات کامل</th></tr></thead>
        <tbody>
          {data.daily_reports?.map(day => (
            <tr key={day.date}>
              <td>{day.date}</td>
              <td>{day.status}</td>
              <td>{day.first_check_in ? new Date(day.first_check_in).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }) : "—"}</td>
              <td>{day.last_check_out ? new Date(day.last_check_out).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }) : "—"}</td>
              <td>{formatHoursDuration(day.total_worked_hours)}</td>
              <td><Link to={`/employer/employee/${employeeId}/day/${day.date}`}>🔍 جزئیات</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
