import { useEffect, useState } from "react";
import "./DiscrepancyManager.css";
import API_BASE_URL from "../config/api";

/* =========================
   helpers
========================= */

const toLocalDateTime = (isoString) => {
  if (!isoString) return "";

  const date = new Date(isoString);
  const pad = (n) => n.toString().padStart(2, "0");

  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);

  return `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(
    local.getDate()
  )}T${pad(local.getHours())}:${pad(local.getMinutes())}`;
};

// فقط تاریخ (شمسی) - برای مقادیر "YYYY-MM-DD" یا ISO تاریخ‌محور
// دستی پارس می‌کنیم تا با new Date("YYYY-MM-DD") که UTC حساب میشه
// یک روز جابه‌جایی (به‌خاطر تایم‌زون) پیش نیاد
const formatDate = (dateStr) => {
  if (!dateStr) return "-";

  const datePart = String(dateStr).split("T")[0];
  const [y, m, d] = datePart.split("-").map(Number);

  if (!y || !m || !d) return dateStr;

  const date = new Date(y, m - 1, d);
  if (isNaN(date.getTime())) return dateStr;

  return date.toLocaleDateString("fa-IR");
};

// تاریخ + ساعت (شمسی) - برای مقادیر ISO کامل مثل چک‌این/چک‌اوت
const formatDateTime = (dateStr) => {
  if (!dateStr) return "-";

  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;

  return (
    date.toLocaleDateString("fa-IR") +
    " " +
    date.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })
  );
};

/* =========================
   components
========================= */

const StatusBadge = ({ isResolved }) => (
  <span className={`badge ${isResolved ? "resolved" : "unresolved"}`}>
    {isResolved ? "✅ حل شده" : "⚠️ حل نشده"}
  </span>
);

const AttendanceEditForm = ({
  editCheckIn,
  setEditCheckIn,
  editCheckOut,
  setEditCheckOut,
  onSave,
  onCancel,
  onDelete,
  loading,
}) => (
  <>
    <div className="info-row">
      <label className="info-label">ورود:</label>
      <input
        type="datetime-local"
        value={editCheckIn}
        onChange={(e) => setEditCheckIn(e.target.value)}
        className="edit-input"
      />
    </div>

    <div className="info-row">
      <label className="info-label">خروج:</label>
      <input
        type="datetime-local"
        value={editCheckOut}
        onChange={(e) => setEditCheckOut(e.target.value)}
        className="edit-input"
      />
    </div>

    <div className="modal-buttons">
      <button className="btn-save" onClick={onSave} disabled={loading}>
        {loading ? "در حال ذخیره..." : "ذخیره"}
      </button>

      <button className="btn-cancel" onClick={onCancel}>
        انصراف
      </button>

      <button className="btn-delete" onClick={onDelete} disabled={loading}>
        حذف
      </button>
    </div>
  </>
);

const ResolveForm = ({ note, setNote, onResolve, onCancel }) => (
  <div className="info-section resolve-section">
    <h4>حل مغایرت</h4>

    <textarea
      placeholder="توضیح حل مشکل..."
      value={note}
      onChange={(e) => setNote(e.target.value)}
    />

    <div className="modal-buttons">
      <button className="btn-resolve" onClick={onResolve}>
        تأیید حل
      </button>

      <button className="btn-cancel" onClick={onCancel}>
        انصراف
      </button>
    </div>
  </div>
);

/* =========================
   MAIN COMPONENT
========================= */

export default function DiscrepancyManager() {
  const [reports, setReports] = useState([]);
  const [selected, setSelected] = useState(null);
  const [resolveNote, setResolveNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("unresolved");

  const [editMode, setEditMode] = useState(false);
  const [editCheckIn, setEditCheckIn] = useState("");
  const [editCheckOut, setEditCheckOut] = useState("");
  const [editLoading, setEditLoading] = useState(false);

  const token = localStorage.getItem("employer_token");

  const BASE_URL = `${API_BASE_URL}/admin/discrepancy`;
  const ATTENDANCE_BASE =
    `${API_BASE_URL}/attendance/attendance`;

  /* =========================
     fetch reports
  ========================= */

  const fetchReports = async () => {
    setLoading(true);
    try {
      const url =
        filter === "unresolved"
          ? `${BASE_URL}/reports/unresolved`
          : `${BASE_URL}/reports/all`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      setReports(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [filter]);

  /* =========================
     resolve report
  ========================= */

  const resolveReport = async (id) => {
    if (!resolveNote.trim()) {
      alert("توضیح لازم است");
      return;
    }

    try {
      const res = await fetch(`${BASE_URL}/reports/${id}/resolve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ note: resolveNote }),
      });

      if (res.ok) {
        alert("حل شد");
        setSelected(null);
        setResolveNote("");
        fetchReports();
      }
    } catch (e) {
      alert("خطا");
    }
  };

  /* =========================
     attendance update
  ========================= */

  const handleUpdateAttendance = async (id) => {
    setEditLoading(true);

    try {
      const res = await fetch(`${ATTENDANCE_BASE}/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          check_in: new Date(editCheckIn).toISOString(),
          check_out: editCheckOut
            ? new Date(editCheckOut).toISOString()
            : "",
          report: selected?.description || "",
          lat: 0,
          long: 0,
        }),
      });

      if (res.ok) {
        alert("آپدیت شد");
        setSelected(null);
        fetchReports();
      }
    } catch (e) {
      alert("خطا");
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteAttendance = async (id) => {
    if (!window.confirm("حذف؟")) return;

    try {
      await fetch(`${ATTENDANCE_BASE}/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      setSelected(null);
      fetchReports();
    } catch (e) {
      alert("خطا");
    }
  };

  /* =========================
     open modal
  ========================= */

  const openModal = (report) => {
    setSelected(report);
    setEditMode(false);

    if (report.attendance_id) {
      setEditCheckIn(toLocalDateTime(report.check_in));
      setEditCheckOut(toLocalDateTime(report.check_out));
    }
  };

  /* =========================
     UI
  ========================= */

  return (
    <div className="discrepancy-container">
      <div className="discrepancy-header">
        <h2>گزارشات مغایرت</h2>

        <div className="filter-buttons">
          <button
            className={filter === "unresolved" ? "active" : ""}
            onClick={() => setFilter("unresolved")}
          >
            حل نشده
          </button>

          <button
            className={filter === "all" ? "active" : ""}
            onClick={() => setFilter("all")}
          >
            همه
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading">در حال بارگذاری...</div>
      ) : (
        <div className="table-responsive">
          <table className="discrepancy-table">
            <thead>
              <tr>
                <th>#</th>
                <th>کارمند</th>
                <th>تاریخ</th>
                <th>وضعیت</th>
                <th>عملیات</th>
              </tr>
            </thead>

            <tbody>
              {reports.map((r, i) => (
                <tr key={r.id}>
                  <td>{i + 1}</td>
                  <td>{r.employee_name}</td>
                  <td>{formatDate(r.attendance_date)}</td>
                  <td>
                    <StatusBadge isResolved={r.is_resolved} />
                  </td>
                  <td>
                    <button className="btn-view" onClick={() => openModal(r)}>
                      مشاهده
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ================= MODAL ================= */}

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>جزئیات</h3>
              <button className="close-btn" onClick={() => setSelected(null)}>
                ✖
              </button>
            </div>

            <div className="modal-body">
              <div className="info-section">
                <h4>کارمند</h4>
                <div className="info-row">
                  <span>{selected.employee_name}</span>
                </div>
              </div>

              <div className="info-section">
                <h4>تردد</h4>

                {selected.attendance_id ? (
                  editMode ? (
                    <AttendanceEditForm
                      editCheckIn={editCheckIn}
                      setEditCheckIn={setEditCheckIn}
                      editCheckOut={editCheckOut}
                      setEditCheckOut={setEditCheckOut}
                      onSave={() =>
                        handleUpdateAttendance(selected.attendance_id)
                      }
                      onCancel={() => setEditMode(false)}
                      onDelete={() =>
                        handleDeleteAttendance(selected.attendance_id)
                      }
                      loading={editLoading}
                    />
                  ) : (
                    <>
                      <div>{formatDateTime(selected.check_in)}</div>
                      <div>{formatDateTime(selected.check_out)}</div>

                      <button
                        className="btn-edit-attendance"
                        onClick={() => setEditMode(true)}
                      >
                        ویرایش
                      </button>
                    </>
                  )
                ) : (
                  <div>بدون تردد</div>
                )}
              </div>

              <div className="info-section">
                <h4>توضیح مشکل</h4>
                <div className="description-box">
                  {selected.description}
                </div>
              </div>

              {!selected.is_resolved && (
                <ResolveForm
                  note={resolveNote}
                  setNote={setResolveNote}
                  onResolve={() => resolveReport(selected.id)}
                  onCancel={() => setSelected(null)}
                />
              )}

              {selected.is_resolved && (
                <div className="resolved-info">
                  <h4>توضیح حل مشکل</h4>
                  <div className="description-box">
                    {selected.resolution_note}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
