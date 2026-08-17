import { useEffect, useState } from "react";
import "./EmployeeManager.css";
import API_BASE_URL from "../config/api";

const emptyEmployeeForm = {
  first_name: "",
  last_name: "",
  username: "",
  password: "",
};

export default function EmployeeManager() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState(
    emptyEmployeeForm
  );

  const [isAddModalOpen, setIsAddModalOpen] =
    useState(false);

  const [message, setMessage] = useState({
    text: "",
    type: "",
  });

  const token =
    localStorage.getItem("employer_token");

  const resetForm = () => {
    setForm(emptyEmployeeForm);
  };

  const closeAddModal = () => {
    setIsAddModalOpen(false);
    resetForm();
  };

  const fetchEmployees = async () => {
    setLoading(true);

    try {
      const res = await fetch(
        `${API_BASE_URL}/employees/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.ok) {
        // ✅ FIX: بک‌اند ممکنه به جای آرایه خالی، null برگردونه (nil slice در Go)
        // اگه اینجا فقط setEmployees(await res.json()) بذاریم و جواب null باشه،
        // بعداً employees.length یا employees.map کرش می‌کنه.
        const data = await res.json();
        setEmployees(data || []);
      } else {
        throw new Error(
          "خطا در دریافت لیست کارمندان"
        );
      }
    } catch (error) {
      setMessage({
        text: error.message,
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const addEmployee = async (e) => {
    e.preventDefault();

    setSubmitting(true);

    setMessage({
      text: "",
      type: "",
    });

    try {
      const res = await fetch(
        `${API_BASE_URL}/employees/`,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",

            Authorization:
              `Bearer ${token}`,
          },

          body: JSON.stringify({
            ...form,
            is_branch: false,
          }),
        }
      );

      if (res.ok) {
        setMessage({
          text:
            "کارمند با موفقیت اضافه شد",
          type: "success",
        });

        await fetchEmployees();

        closeAddModal();
      } else {
        const errorData =
          await res.json();

        throw new Error(
          errorData.message ||
            "خطا در افزودن کارمند"
        );
      }
    } catch (error) {
      setMessage({
        text: error.message,
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const deleteEmployee = async (
    id,
    fullName
  ) => {
    if (
      !window.confirm(
        `آیا از حذف کارمند "${fullName}" مطمئن هستید؟`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE_URL}/employees/${id}`,
        {
          method: "DELETE",

          headers: {
            Authorization:
              `Bearer ${token}`,
          },
        }
      );

      if (res.ok) {
        setMessage({
          text: "کارمند حذف شد",
          type: "success",
        });

        await fetchEmployees();
      } else {
        throw new Error(
          "خطا در حذف کارمند"
        );
      }
    } catch (error) {
      setMessage({
        text: error.message,
        type: "error",
      });
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  return (
    <div className="employee-manager">

      <div className="card">

        <div className="page-card-header">

          <h2 className="card-title">
            مدیریت کارمندان
          </h2>

          <button
            type="button"
            className="btn btn-primary btn-add-entity"
            onClick={() =>
              setIsAddModalOpen(true)
            }
          >
            افزودن
          </button>

        </div>

        {message.text && (
          <div
            className={`message ${message.type}`}
          >
            {message.type ===
            "success"
              ? "✅"
              : "❌"}{" "}
            {message.text}
          </div>
        )}

      </div>

      {isAddModalOpen && (
        <div
          className="app-modal-backdrop"
          onClick={closeAddModal}
        >

          <div
            className="app-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="employee-add-title"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <div className="app-modal__header">

              <h3 id="employee-add-title">
                افزودن کارمند جدید
              </h3>

              <button
                type="button"
                className="app-modal__close"
                onClick={closeAddModal}
                aria-label="بستن"
              >
                ×
              </button>

            </div>

            <form
              onSubmit={addEmployee}
              className="employee-form"
            >

              <div className="form-row">

                <div className="form-group">

                  <label>نام</label>

                  <input
                    type="text"
                    name="first_name"
                    placeholder="مثال: علی"
                    value={form.first_name}
                    onChange={
                      handleChange
                    }
                    required
                    autoFocus
                  />

                </div>

                <div className="form-group">

                  <label>
                    نام خانوادگی
                  </label>

                  <input
                    type="text"
                    name="last_name"
                    placeholder="مثال: رضایی"
                    value={form.last_name}
                    onChange={
                      handleChange
                    }
                    required
                  />

                </div>

                <div className="form-group">

                  <label>
                    نام کاربری
                  </label>

                  <input
                    type="text"
                    name="username"
                    placeholder="نام کاربری"
                    value={form.username}
                    onChange={
                      handleChange
                    }
                    required
                  />

                </div>

                <div className="form-group">

                  <label>
                    رمز عبور
                  </label>

                  <input
                    type="password"
                    name="password"
                    placeholder="رمز عبور"
                    value={form.password}
                    onChange={
                      handleChange
                    }
                    required
                  />

                </div>

              </div>

              <div className="app-modal__actions">

                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeAddModal}
                >
                  انصراف
                </button>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting
                    ? "در حال افزودن..."
                    : "افزودن کارمند"}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

      <div className="card">

        <h3 className="card-subtitle">
          لیست کارمندان
        </h3>

        {loading ? (
          <div className="loading-spinner">
            در حال بارگذاری...
          </div>
        ) : employees.length === 0 ? (
          <div className="empty-state">
            هیچ کارمندی ثبت نشده است
          </div>
        ) : (
          <div className="table-responsive">

            <table className="data-table">

              <thead>
                <tr>
                  <th>ID</th>
                  <th>
                    نام و نام خانوادگی
                  </th>
                  <th>
                    نام کاربری
                  </th>
                  <th>نوع</th>
                  <th>عملیات</th>
                </tr>
              </thead>

              <tbody>

                {employees.map((emp) => (
                  <tr key={emp.id}>

                    <td data-label="ID">
                      {emp.id}
                    </td>

                    <td data-label="نام و نام خانوادگی">
                      {emp.first_name}{" "}
                      {emp.last_name}
                    </td>

                    <td data-label="نام کاربری">
                      {emp.username}
                    </td>

                    <td data-label="نوع">
                      <span className="badge badge-employee">
                        کارمند عادی
                      </span>
                    </td>

                    <td data-label="عملیات">

                      <button
                        onClick={() =>
                          deleteEmployee(
                            emp.id,
                            `${emp.first_name} ${emp.last_name}`
                          )
                        }
                        className="btn-delete"
                      >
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
