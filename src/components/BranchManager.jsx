import { useEffect, useRef, useState } from "react";
import "@neshan-maps-platform/mapbox-gl/dist/NeshanMapboxGl.css";
import nmp_mapboxgl from "@neshan-maps-platform/mapbox-gl";
import "./BranchManager.css";
import API_BASE_URL from "../config/api";

const emptyBranchForm = {
  name: "",
  min_lat: "",
  max_lat: "",
  min_long: "",
  max_long: "",
};

const SELECTED_SRC = "selected-rect-src";
const emptyFC = { type: "FeatureCollection", features: [] };

// یه Feature مستطیلی (Polygon) از روی min/max lat/long می‌سازه
function rectFeature(min_lat, max_lat, min_long, max_long, name) {
  if ([min_lat, max_lat, min_long, max_long].some((v) => Number.isNaN(v))) return null;
  return {
    type: "Feature",
    properties: { name },
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [min_long, min_lat],
          [max_long, min_lat],
          [max_long, max_lat],
          [min_long, max_lat],
          [min_long, min_lat],
        ],
      ],
    },
  };
}

export default function BranchManager() {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [form, setForm] = useState(emptyBranchForm);
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState(null);
  const selectedPointRef = useRef(null);
  const mapContainer = useRef(null);
  const map = useRef(null);
  const firstPointMarkerRef = useRef(null);
  const token = localStorage.getItem("employer_token");
  const MAP_KEY = import.meta.env.VITE_NESHAN_MAPBOX_KEY;

  // --- مودال جدا برای «نمایش روی نقشه» (فقط مشاهده، بدون فرم) ---
  const [viewingBranch, setViewingBranch] = useState(null);
  const [viewMapError, setViewMapError] = useState(null);
  const viewMapContainer = useRef(null);
  const viewMap = useRef(null);

  const fetchBranches = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/branches`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      // ✅ FIX: بک‌اند (Go) ممکنه به جای آرایه خالی [] مقدار null برگردونه
      // (nil slice در Go موقع تبدیل به JSON میشه null). اگه مستقیم بذاریم
      // توی state، بعداً branches.length / branches.map کرش می‌کنه.
      if (res.ok) setBranches((await res.json()) || []);
    } catch (error) {
      console.error("خطا در دریافت شعبات", error);
    } finally {
      setLoading(false);
    }
  };

  const removeFirstPointMarker = () => {
    if (firstPointMarkerRef.current) {
      firstPointMarkerRef.current.remove();
      firstPointMarkerRef.current = null;
    }
  };

  const resetForm = () => {
    setForm(emptyBranchForm);
    selectedPointRef.current = null;
    setSelectedPoint(null);
    setEditingId(null);
    removeFirstPointMarker();
  };

  // فقط محدوده‌ی انتخاب‌شده رو پاک می‌کنه، بدون دست زدن به نام شعبه
  const clearSelection = () => {
    selectedPointRef.current = null;
    setSelectedPoint(null);
    removeFirstPointMarker();
    setForm((prev) => ({ ...prev, min_lat: "", max_lat: "", min_long: "", max_long: "" }));
  };

  const closeFormModal = () => {
    setIsFormModalOpen(false);
    resetForm();
  };

  const openCreateModal = () => {
    resetForm();
    setIsFormModalOpen(true);
  };

  const startEdit = (branch) => {
    setEditingId(branch.id);
    setForm({
      name: branch.name,
      min_lat: branch.min_lat.toString(),
      max_lat: branch.max_lat.toString(),
      min_long: branch.min_long.toString(),
      max_long: branch.max_long.toString(),
    });
    setSelectedPoint(null);
    setIsFormModalOpen(true);
  };

  const addBranch = async (e) => {
    e.preventDefault();
    if (!form.name || !form.min_lat || !form.max_lat || !form.min_long || !form.max_long) {
      alert("لطفاً تمام فیلدها را پر کنید یا محدوده را روی نقشه انتخاب کنید");
      return;
    }
    setSubmitting(true);
    try {
      await fetch(`${API_BASE_URL}/branches`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: form.name,
          min_lat: parseFloat(form.min_lat),
          max_lat: parseFloat(form.max_lat),
          min_long: parseFloat(form.min_long),
          max_long: parseFloat(form.max_long),
        }),
      });
      await fetchBranches();
      closeFormModal();
    } catch (error) {
      console.error("خطا در افزودن شعبه", error);
    } finally {
      setSubmitting(false);
    }
  };

  const updateBranch = async (e) => {
    e.preventDefault();
    if (!form.name || !form.min_lat || !form.max_lat || !form.min_long || !form.max_long) {
      alert("لطفاً تمام فیلدها را پر کنید");
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/branches/${editingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: form.name,
          min_lat: parseFloat(form.min_lat),
          max_lat: parseFloat(form.max_lat),
          min_long: parseFloat(form.min_long),
          max_long: parseFloat(form.max_long),
        }),
      });

      if (response.ok) {
        await fetchBranches();
        closeFormModal();
        alert("شعبه با موفقیت ویرایش شد");
      } else {
        alert("خطا در ویرایش شعبه");
      }
    } catch (error) {
      console.error("خطا در ویرایش شعبه", error);
      alert("خطا در ویرایش شعبه");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteBranch = async (id) => {
    if (!window.confirm("آیا از حذف این شعبه مطمئن هستید؟")) return;
    try {
      await fetch(`${API_BASE_URL}/branches/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      await fetchBranches();
    } catch (error) {
      console.error("خطا در حذف شعبه", error);
    }
  };

  const handleMapClick = (e) => {
    const { lng, lat } = e.lngLat;

    if (!selectedPointRef.current) {
      // کلیک اول: یه مارکر می‌ذاریم و منتظر نقطه دوم می‌مونیم
      const nextPoint = { lng, lat };
      selectedPointRef.current = nextPoint;
      setSelectedPoint(nextPoint);

      removeFirstPointMarker();
      if (map.current) {
        firstPointMarkerRef.current = new nmp_mapboxgl.Marker({ color: "#2f6fed" })
          .setLngLat([lng, lat])
          .addTo(map.current);
      }
      return;
    }

    // کلیک دوم: مستطیل نهایی محاسبه و توی فرم ست میشه
    const min_lat = Math.min(selectedPointRef.current.lat, lat);
    const max_lat = Math.max(selectedPointRef.current.lat, lat);
    const min_long = Math.min(selectedPointRef.current.lng, lng);
    const max_long = Math.max(selectedPointRef.current.lng, lng);

    setForm((prev) => ({
      ...prev,
      min_lat: min_lat.toFixed(6),
      max_lat: max_lat.toFixed(6),
      min_long: min_long.toFixed(6),
      max_long: max_long.toFixed(6),
    }));

    selectedPointRef.current = null;
    setSelectedPoint(null);
    removeFirstPointMarker();
  };

  // ساخت نقشه (با SDK رسمی نشان) + سورس/لایه‌ی مستطیل انتخاب‌شده
  useEffect(() => {
    if (!isFormModalOpen || !mapContainer.current) return;

    if (!MAP_KEY) {
      setMapError("کلید نقشه تنظیم نشده (VITE_NESHAN_MAPBOX_KEY خالیه)");
      return;
    }
    setMapError(null);

    map.current = new nmp_mapboxgl.Map({
      mapType: nmp_mapboxgl.Map.mapTypes.neshanVector,
      container: mapContainer.current,
      mapKey: MAP_KEY,
      center: [51.338097, 35.699739],
      zoom: 12,
      poi: false,
      traffic: false,
    });

    map.current.on("error", (e) => {
      console.error("خطای نقشه:", e);
      setMapError("خطا در لود نقشه — کنسول مرورگر را چک کنید");
    });

    map.current.on("load", () => {
      map.current.addSource(SELECTED_SRC, { type: "geojson", data: emptyFC });
      map.current.addLayer({
        id: "selected-rect-fill",
        type: "fill",
        source: SELECTED_SRC,
        paint: { "fill-color": "#2f6fed", "fill-opacity": 0.22 },
      });
      map.current.addLayer({
        id: "selected-rect-outline",
        type: "line",
        source: SELECTED_SRC,
        paint: { "line-color": "#2f6fed", "line-width": 2.5 },
      });

      map.current.on("click", handleMapClick);
      setMapLoaded(true);
    });

    return () => {
      if (map.current) {
        map.current.off("click", handleMapClick);
        removeFirstPointMarker();
        map.current.remove();
        map.current = null;
      }
      setMapLoaded(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFormModalOpen, MAP_KEY]);

  // هر بار لت/لانگ فرم عوض بشه (چه با کلیک روی مپ، چه تایپ دستی)، مستطیل آبی آپدیت میشه
  useEffect(() => {
    if (!mapLoaded || !map.current) return;
    const src = map.current.getSource(SELECTED_SRC);
    if (!src) return;

    const { min_lat, max_lat, min_long, max_long, name } = form;
    if (min_lat && max_lat && min_long && max_long) {
      const feature = rectFeature(
        parseFloat(min_lat),
        parseFloat(max_lat),
        parseFloat(min_long),
        parseFloat(max_long),
        name || "شعبه جدید"
      );
      src.setData(feature ? { type: "FeatureCollection", features: [feature] } : emptyFC);

      // موقع باز شدن مودال ویرایش، نقشه رو خودکار روی محدوده‌ی شعبه فوکوس کن
      if (editingId) {
        map.current.fitBounds(
          [
            [parseFloat(min_long), parseFloat(min_lat)],
            [parseFloat(max_long), parseFloat(max_lat)],
          ],
          { padding: 60, duration: 0 }
        );
      }
    } else {
      src.setData(emptyFC);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapLoaded, form.min_lat, form.max_lat, form.min_long, form.max_long, form.name]);

  useEffect(() => {
    fetchBranches();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const openViewModal = (branch) => setViewingBranch(branch);
  const closeViewModal = () => setViewingBranch(null);

  // نقشه‌ی فقط-نمایشی برای یه شعبه‌ی خاص (بدون قاطی شدن با بقیه شعبات)
  useEffect(() => {
    if (!viewingBranch || !viewMapContainer.current) return;

    if (!MAP_KEY) {
      setViewMapError("کلید نقشه تنظیم نشده (VITE_NESHAN_MAPBOX_KEY خالیه)");
      return;
    }
    setViewMapError(null);

    const min_lat = parseFloat(viewingBranch.min_lat);
    const max_lat = parseFloat(viewingBranch.max_lat);
    const min_long = parseFloat(viewingBranch.min_long);
    const max_long = parseFloat(viewingBranch.max_long);
    const centerLng = (min_long + max_long) / 2;
    const centerLat = (min_lat + max_lat) / 2;

    viewMap.current = new nmp_mapboxgl.Map({
      mapType: nmp_mapboxgl.Map.mapTypes.neshanVector,
      container: viewMapContainer.current,
      mapKey: MAP_KEY,
      center: [centerLng, centerLat],
      zoom: 13,
      poi: false,
      traffic: false,
    });

    viewMap.current.on("error", (e) => {
      console.error("خطای نقشه:", e);
      setViewMapError("خطا در لود نقشه — کنسول مرورگر را چک کنید");
    });

    viewMap.current.on("load", () => {
      const feature = rectFeature(min_lat, max_lat, min_long, max_long, viewingBranch.name);
      viewMap.current.addSource("view-rect-src", {
        type: "geojson",
        data: { type: "FeatureCollection", features: feature ? [feature] : [] },
      });
      viewMap.current.addLayer({
        id: "view-rect-fill",
        type: "fill",
        source: "view-rect-src",
        paint: { "fill-color": "#2f6fed", "fill-opacity": 0.25 },
      });
      viewMap.current.addLayer({
        id: "view-rect-outline",
        type: "line",
        source: "view-rect-src",
        paint: { "line-color": "#2f6fed", "line-width": 2.5 },
      });

      new nmp_mapboxgl.Marker({ color: "#2f6fed" }).setLngLat([centerLng, centerLat]).addTo(viewMap.current);

      if (!Number.isNaN(min_lat) && !Number.isNaN(max_lat) && !Number.isNaN(min_long) && !Number.isNaN(max_long)) {
        viewMap.current.fitBounds(
          [
            [min_long, min_lat],
            [max_long, max_lat],
          ],
          { padding: 60, duration: 0 }
        );
      }
    });

    return () => {
      if (viewMap.current) {
        viewMap.current.remove();
        viewMap.current = null;
      }
    };
  }, [viewingBranch, MAP_KEY]);

  return (
    <div className="branch-manager">
      <div className="card">
        <div className="page-card-header">
          <h2 className="card-title">مدیریت شعبات</h2>
          <button type="button" className="btn btn-primary btn-add-entity" onClick={openCreateModal}>
            افزودن
          </button>
        </div>
      </div>

      {isFormModalOpen && (
        <div className="app-modal-backdrop" onClick={closeFormModal}>
          <div
            className="app-modal app-modal--wide"
            role="dialog"
            aria-modal="true"
            aria-labelledby="branch-form-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="app-modal__header">
              <h3 id="branch-form-title">{editingId ? "ویرایش شعبه" : "افزودن شعبه جدید"}</h3>
              <button type="button" className="app-modal__close" onClick={closeFormModal} aria-label="بستن">
                ×
              </button>
            </div>

            <div className="branch-form-layout">
              <form onSubmit={editingId ? updateBranch : addBranch} className="branch-form">
                <div className="form-group">
                  <label>نام شعبه</label>
                  <input
                    type="text"
                    name="name"
                    placeholder="مثال: شعبه مرکزی"
                    value={form.name}
                    onChange={handleChange}
                    required
                    autoFocus
                  />
                </div>

                <div className="coordinates-row">
                  <div className="form-group">
                    <label>عرض حداقل (min_lat)</label>
                    <input type="number" step="any" name="min_lat" value={form.min_lat} onChange={handleChange} placeholder="مثال: 35.0" />
                  </div>
                  <div className="form-group">
                    <label>عرض حداکثر (max_lat)</label>
                    <input type="number" step="any" name="max_lat" value={form.max_lat} onChange={handleChange} placeholder="مثال: 36.0" />
                  </div>
                  <div className="form-group">
                    <label>طول حداقل (min_long)</label>
                    <input type="number" step="any" name="min_long" value={form.min_long} onChange={handleChange} placeholder="مثال: 51.0" />
                  </div>
                  <div className="form-group">
                    <label>طول حداکثر (max_long)</label>
                    <input type="number" step="any" name="max_long" value={form.max_long} onChange={handleChange} placeholder="مثال: 52.0" />
                  </div>
                </div>

                <div className="app-modal__actions">
                  <button type="button" onClick={closeFormModal} className="btn btn-secondary">
                    انصراف
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? (editingId ? "در حال ویرایش..." : "در حال افزودن...") : editingId ? "اعمال تغییرات" : "افزودن شعبه"}
                  </button>
                </div>
              </form>

              <div className="map-container">
                <label>محدوده شعبه را روی نقشه مشخص کنید (دو کلیک)</label>
                {mapError && (
                  <div className="map-hint" style={{ color: "#dc2626" }}>
                    {mapError}
                  </div>
                )}
                <div ref={mapContainer} style={{ height: "400px", width: "100%", borderRadius: "16px" }} />

                {selectedPoint && (
                  <div className="map-hint">نقطه اول انتخاب شد. روی نقطه دوم (گوشه مقابل مستطیل) کلیک کنید.</div>
                )}
                {form.min_lat && form.max_lat && (
                  <div className="map-hint success">
                    محدوده انتخاب شد: عرض {form.min_lat} تا {form.max_lat}، طول {form.min_long} تا {form.max_long}
                    <button type="button" className="btn-link" onClick={clearSelection}>
                      پاک کردن محدوده
                    </button>
                  </div>
                )}
                <p className="map-hint">برای تعیین محدوده، دو گوشه مقابل مستطیل را روی نقشه کلیک کنید.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewingBranch && (
        <div className="app-modal-backdrop" onClick={closeViewModal}>
          <div
            className="app-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="branch-view-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="app-modal__header">
              <h3 id="branch-view-title">موقعیت «{viewingBranch.name}»</h3>
              <button type="button" className="app-modal__close" onClick={closeViewModal} aria-label="بستن">
                ×
              </button>
            </div>
            <div className="map-container">
              {viewMapError && (
                <div className="map-hint" style={{ color: "#dc2626" }}>
                  {viewMapError}
                </div>
              )}
              <div ref={viewMapContainer} style={{ height: "400px", width: "100%", borderRadius: "16px" }} />
              <p className="map-hint">
                عرض: {viewingBranch.min_lat} تا {viewingBranch.max_lat}، طول: {viewingBranch.min_long} تا {viewingBranch.max_long}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h3 className="card-subtitle">لیست شعبات</h3>
        {loading ? (
          <div className="loading-spinner">در حال بارگذاری...</div>
        ) : branches.length === 0 ? (
          <div className="empty-state">هیچ شعبه‌ای ثبت نشده است</div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>نام شعبه</th>
                  <th>محدوده جغرافیایی</th>
                  <th>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {branches.map((branch) => (
                  <tr key={branch.id} className={editingId === branch.id ? "editing-row" : ""}>
                    <td>{branch.id}</td>
                    <td className="branch-name">{branch.name}</td>
                    <td className="coordinate">
                      <span>
                        عرض: {branch.min_lat} تا {branch.max_lat}
                      </span>
                      <span>
                        طول: {branch.min_long} تا {branch.max_long}
                      </span>
                    </td>
                    <td className="actions">
                      <button onClick={() => openViewModal(branch)} className="btn-view" title="نمایش روی نقشه">
                        نمایش روی نقشه
                      </button>
                      <button onClick={() => startEdit(branch)} className="btn-edit" title="ویرایش">
                        ویرایش
                      </button>
                      <button onClick={() => deleteBranch(branch.id)} className="btn-delete" title="حذف">
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
