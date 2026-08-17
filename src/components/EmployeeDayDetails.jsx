import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import NeshanMap from "@neshan-maps-platform/react-openlayers";
import "@neshan-maps-platform/react-openlayers/dist/style.css";
import Feature from "@neshan-maps-platform/ol/Feature";
import Point from "@neshan-maps-platform/ol/geom/Point";
import VectorLayer from "@neshan-maps-platform/ol/layer/Vector";
import VectorSource from "@neshan-maps-platform/ol/source/Vector";
import Style from "@neshan-maps-platform/ol/style/Style";
import CircleStyle from "@neshan-maps-platform/ol/style/Circle";
import Fill from "@neshan-maps-platform/ol/style/Fill";
import Stroke from "@neshan-maps-platform/ol/style/Stroke";
import { fromLonLat } from "@neshan-maps-platform/ol/proj";
import "./EmployeeDailyDetails.css";
import API_BASE_URL from "../config/api";
import { formatDuration } from "../utils/formatDuration";

// ⚠️ کلید نقشه رو از همون env که برای بقیه‌ی نقشه‌های پروژه استفاده می‌کنی بردار
// (اگه کلید مخصوص OpenLayers جداست، اسم متغیر رو عوض کن)
const NESHAN_MAP_KEY = import.meta.env.VITE_NESHAN_MAPBOX_KEY;
const isMapEnabled = Boolean(NESHAN_MAP_KEY);

const formatTime = (d) =>
  d ? new Date(d).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }) : "—";

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString("fa-IR") : "—";

const toDatetimeLocal = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// یه مارکر دایره‌ای رنگی به نقشه اضافه می‌کنه و دوربین رو روی همون نقطه می‌ذاره
function addLocationMarker(map, longitude, latitude, color) {
  const point = new Feature({
    geometry: new Point(fromLonLat([longitude, latitude])),
  });
  point.setStyle(
    new Style({
      image: new CircleStyle({
        radius: 9,
        fill: new Fill({ color }),
        stroke: new Stroke({ color: "#ffffff", width: 2 }),
      }),
    })
  );

  const layer = new VectorLayer({
    source: new VectorSource({ features: [point] }),
  });
  map.addLayer(layer);

  const view = map.getView();
  view.setCenter(fromLonLat([longitude, latitude]));
  view.setZoom(16);
}

// یه باکس نقشه کوچیک برای نمایش یه موقعیت (ورود یا خروج)
function LocationMapBox({ title, latitude, longitude }) {
  const lat = latitude !== undefined && latitude !== null ? parseFloat(latitude) : null;
  const lng = longitude !== undefined && longitude !== null ? parseFloat(longitude) : null;
  const hasCoords = lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng);

  return (
    <div className="map-box">
      <h4>{title}</h4>
      {!isMapEnabled ? (
        <div className="no-coord">کلید نقشه تنظیم نشده</div>
      ) : !hasCoords ? (
        <div className="no-coord">مختصاتی برای این مورد ثبت نشده</div>
      ) : (
        <NeshanMap
          mapKey={NESHAN_MAP_KEY}
          defaultType="neshan"
          center={{ latitude: lat, longitude: lng }}
          style={{ height: "260px", width: "100%" }}
          zoom={16}
          traffic={false}
          poi={false}
          onInit={(map) => addLocationMarker(map, lng, lat, title.includes("ورود") ? "#28a745" : "#dc3545")}
        />
      )}
    </div>
  );
}

export default function EmployeeDayDetails() {
  const { id, date } = useParams();
  const token = localStorage.getItem("employer_token");

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewItem, setViewItem] = useState(null);
  const [editForm, setEditForm] = useState({
    check_in: "",
    check_out: "",
    report: "",
  });

  const cleanDate = date?.slice(0, 10);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch(
        `${API_BASE_URL}/attendance/employee/${id}/day-details?date=${cleanDate}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error("خطا در دریافت اطلاعات");
      const data = await res.json();
      setRecords(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id && cleanDate) fetchData();
  }, [id, cleanDate]);

  const handleDelete = async (recordId) => {
    if (!window.confirm("آیا مطمئنی حذف شود؟")) return;
    try {
      const res = await fetch(
        `${API_BASE_URL}/attendance/attendance/${recordId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) throw new Error("خطا در حذف");
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const openDetails = (item) => {
    setViewItem(item);
    setEditForm({
      check_in: toDatetimeLocal(item.check_in),
      check_out: toDatetimeLocal(item.check_out),
      report: item.report || "",
    });
  };

  const handleSave = async () => {
    if (!viewItem) return;
    try {
      const res = await fetch(
        `${API_BASE_URL}/attendance/attendance/${viewItem.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            check_in: new Date(editForm.check_in).toISOString(),
            check_out: editForm.check_out
              ? new Date(editForm.check_out).toISOString()
              : null,
            report: editForm.report,
          }),
        }
      );
      if (!res.ok) throw new Error("خطا در ذخیره تغییرات");
      setViewItem(null);
      fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <div className="day-loading">در حال بارگذاری...</div>;

  return (
    <div className="day-details-container">
      <div className="page-header">
        <Link to={`/employer/employee/${id}/month/2026/4`} className="back-link">
          ← بازگشت
        </Link>
        <h2>جزئیات روز {formatDate(cleanDate)}</h2>
      </div>

      {records.length === 0 ? (
        <div className="empty-state">هیچ رکوردی برای این روز وجود ندارد.</div>
      ) : (
        <div className="table-wrapper">
          <div className="table-scroll">
          <table className="day-table">
            <thead>
              <tr>
                <th>#</th>
                <th>شعبه</th>
                <th>ورود</th>
                <th>خروج</th>
                <th>کارکرد</th>
                <th>گزارش</th>
                <th>وضعیت</th>
                <th>عملیات</th>
              </tr>
            </thead>

            <tbody>
              {records.map((r, i) => {
                const isInside = r.is_inside === true;

                return (
                  <tr key={r.id} className={!isInside ? "out-of-branch-row" : ""}>
                    <td>{i + 1}</td>

                    <td>{r.branch_name || "—"}</td>

                    <td>{formatTime(r.check_in)}</td>
                    <td>{formatTime(r.check_out)}</td>

                    <td>{formatDuration(r.worked_seconds)}</td>

                    <td>{r.report || "—"}</td>

                    <td>
                      {!isInside ? (
                        <span className="warning-badge">⚠️ خارج از محدوده شعبه</span>
                      ) : (
                        <span className="normal-badge">✓ داخل شعبه</span>
                      )}
                    </td>

                    <td>
                      <div className="actions">
                        <button className="details-btn" onClick={() => openDetails(r)}>
                          📋 جزئیات
                        </button>
                        <button className="delete-btn" onClick={() => handleDelete(r.id)}>
                          حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {viewItem && (
        <div className="modal-overlay" onClick={() => setViewItem(null)}>
          <div className="modal map-modal" onClick={(e) => e.stopPropagation()}>
            <h3>📍 جزئیات کامل و ویرایش تردد</h3>

            <div className="details-info">
              <p><strong>شناسه:</strong> {viewItem.id}</p>
              <p><strong>ورود:</strong> {new Date(viewItem.check_in).toLocaleString("fa-IR")}</p>
              <p><strong>خروج:</strong> {viewItem.check_out ? new Date(viewItem.check_out).toLocaleString("fa-IR") : "—"}</p>
              <p><strong>کارکرد:</strong> {formatDuration(viewItem.worked_seconds)}</p>
              <p><strong>اضافه‌کاری:</strong> {formatDuration(viewItem.overtime_seconds)}</p>
              <p><strong>کسری:</strong> {formatDuration(viewItem.shortage_seconds)}</p>
              <p><strong>شعبه:</strong> {viewItem.branch_name || "—"}</p>
              <p><strong>گزارش:</strong> {viewItem.report || "—"}</p>
              <p><strong>وضعیت:</strong> {viewItem.is_inside ? "داخل شعبه" : "خارج از شعبه"}</p>
            </div>

            {/* 📍 موقعیت ورود و خروج روی نقشه */}
            <div className="maps-container">
              <LocationMapBox
                title="📍 مکان ورود"
                latitude={viewItem.check_in_lat}
                longitude={viewItem.check_in_long}
              />
              <LocationMapBox
                title="📍 مکان خروج"
                latitude={viewItem.check_out_lat}
                longitude={viewItem.check_out_long}
              />
            </div>

            <div className="edit-section">
              <h4>✏️ ویرایش</h4>

              <label>ورود</label>
              <input
                type="datetime-local"
                value={editForm.check_in}
                onChange={(e) =>
                  setEditForm({ ...editForm, check_in: e.target.value })
                }
              />

              <label>خروج</label>
              <input
                type="datetime-local"
                value={editForm.check_out}
                onChange={(e) =>
                  setEditForm({ ...editForm, check_out: e.target.value })
                }
              />

              <label>گزارش</label>
              <textarea
                value={editForm.report}
                onChange={(e) =>
                  setEditForm({ ...editForm, report: e.target.value })
                }
              />
            </div>

            <div className="modal-actions">
              <button className="save-btn" onClick={handleSave}>
                💾 ذخیره
              </button>
              <button className="cancel-btn" onClick={() => setViewItem(null)}>
                بستن
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
