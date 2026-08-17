import { useEffect, useState } from "react";
import "./AssignBranch.css";
import API_BASE_URL from "../config/api";
export default function AssignBranch() {
  const [employees, setEmployees] = useState([]);
  const [branches, setBranches] = useState([]);
  const [relations, setRelations] = useState([]);
  const [filteredRelations, setFilteredRelations] = useState([]);
  const [employeeId, setEmployeeId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterValue, setFilterValue] = useState("");
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });
  const token = localStorage.getItem("employer_token");

  useEffect(() => {
    if (!token) {
      setMessage({ type: "error", text: "توکن احراز هویت یافت نشد." });
      setLoading(false);
      return;
    }
    fetchInitialData();
  }, [token]);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [empRes, branchRes] = await Promise.all([
        fetch(`${API_BASE_URL}/employees/`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_BASE_URL}/branches`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (!empRes.ok || !branchRes.ok)
        throw new Error("خطا در دریافت اطلاعات اولیه");

      // ✅ FIX: بک‌اند (Go) ممکنه به جای آرایه خالی [] مقدار null برگردونه
      // (nil slice در Go موقع تبدیل به JSON میشه null). اگه مستقیم بذاریم
      // توی state، بعداً employees.length / employees.map کرش می‌کنه.
      const employeesData = (await empRes.json()) || [];
      const branchesData = (await branchRes.json()) || [];

      setEmployees(employeesData);
      setBranches(branchesData);
      await fetchAllRelations(employeesData);
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const fetchAllRelations = async (empList = employees) => {
    if (!empList || !empList.length) return;

    try {
      const promises = empList.map(async (emp) => {
        const res = await fetch(
          `${API_BASE_URL}/employee-branches/employee/${emp.id}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (!res.ok) return [];

        // ✅ FIX: همین‌جا هم ممکنه بک‌اند null برگردونه به جای []
        const branchesList = (await res.json()) || [];

        return branchesList.map((branch) => ({
          employee_id: emp.id,
          employee_name: `${emp.first_name} ${emp.last_name}`,
          branch_id: branch.id,
          branch_name: branch.name,
        }));
      });

      const allRelations = (await Promise.all(promises)).flat();
      setRelations(allRelations);
      setFilteredRelations(allRelations);
    } catch (err) {
      console.error("Error fetching relations:", err);
      setMessage({ type: "error", text: "خطا در دریافت لیست ارتباطات" });
    }
  };

  const closeAssignModal = () => {
    setIsAssignModalOpen(false);
    setEmployeeId("");
    setBranchId("");
  };

  const assign = async () => {
    if (!employeeId || !branchId) {
      setMessage({
        type: "error",
        text: "لطفاً هم کارمند و هم شعبه را انتخاب کنید",
      });
      return;
    }

    setSubmitting(true);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch(
        `${API_BASE_URL}/employee-branches`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            employee_id: parseInt(employeeId),
            branch_id: parseInt(branchId),
          }),
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "خطا در ثبت اختصاص");
      }

      setMessage({
        type: "success",
        text: "کارمند با موفقیت به شعبه اختصاص یافت",
      });

      closeAssignModal();
      await fetchAllRelations();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const deleteRelation = async (
    employeeId,
    branchId,
    employeeName,
    branchName
  ) => {
    if (
      !window.confirm(
        `آیا از حذف ارتباط "${employeeName}" با شعبه "${branchName}" مطمئن هستید؟`
      )
    )
      return;

    setDeletingId(`${employeeId}-${branchId}`);

    try {
      const res = await fetch(
        `${API_BASE_URL}/employee-branches/relation`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            employee_id: employeeId,
            branch_id: branchId,
          }),
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "خطا در حذف ارتباط");
      }

      setMessage({ type: "success", text: "ارتباط با موفقیت حذف شد" });
      await fetchAllRelations();
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setDeletingId(null);
    }
  };

  useEffect(() => {
    if (filterType === "all") {
      setFilteredRelations(relations);
    } else if (filterType === "employee" && filterValue) {
      setFilteredRelations(
        relations.filter(
          (relation) =>
            relation.employee_id === parseInt(filterValue)
        )
      );
    } else if (filterType === "branch" && filterValue) {
      setFilteredRelations(
        relations.filter(
          (relation) =>
            relation.branch_id === parseInt(filterValue)
        )
      );
    } else {
      setFilteredRelations(relations);
    }
  }, [filterType, filterValue, relations]);

  return (
    <div className="assign-branch" dir="rtl">
      <div className="assign-branch__card">
        <div className="assign-branch__header">
          <h2>مدیریت ارتباط کارمند و شعبه</h2>
          <button
            type="button"
            className="assign-branch__button assign-branch__button--compact"
            onClick={() => setIsAssignModalOpen(true)}
          >
            افزودن
          </button>
        </div>

        <div className="assign-branch__body">
          {loading ? (
            <div className="assign-branch__loader">
              <div className="spinner"></div>
              <p>در حال بارگذاری اطلاعات...</p>
            </div>
          ) : (
            <>
              {message.text && (
                <div
                  className={`assign-branch__message assign-branch__message--${message.type}`}
                >
                  {message.text}
                </div>
              )}

              <div className="assign-branch__section">
                <div className="page-card-header">
                  <h3>لیست ارتباطات</h3>
                </div>

                <div className="assign-branch__filters">
                  <div className="filter-group">
                    <label>فیلتر بر اساس:</label>
                    <select
                      value={filterType}
                      onChange={(e) => {
                        setFilterType(e.target.value);
                        setFilterValue("");
                      }}
                    >
                      <option value="all">همه ارتباطات</option>
                      <option value="employee">کارمند</option>
                      <option value="branch">شعبه</option>
                    </select>
                  </div>

                  {filterType !== "all" && (
                    <div className="filter-group">
                      <label>
                        {filterType === "employee"
                          ? "انتخاب کارمند:"
                          : "انتخاب شعبه:"}
                      </label>

                      <select
                        value={filterValue}
                        onChange={(e) => setFilterValue(e.target.value)}
                      >
                        <option value="">-- انتخاب --</option>

                        {filterType === "employee"
                          ? employees.map((emp) => (
                              <option key={emp.id} value={emp.id}>
                                {emp.first_name} {emp.last_name}
                              </option>
                            ))
                          : branches.map((branch) => (
                              <option key={branch.id} value={branch.id}>
                                {branch.name}
                              </option>
                            ))}
                      </select>
                    </div>
                  )}
                </div>

                {filteredRelations.length === 0 ? (
                  <div className="empty-state">
                    <p>هیچ ارتباطی یافت نشد</p>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="relations-table">
                      <thead>
                        <tr>
                          <th>ردیف</th>
                          <th>نام کارمند</th>
                          <th>شعبه</th>
                          <th>عملیات</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredRelations.map((relation, index) => {
                          const relationKey = `${relation.employee_id}-${relation.branch_id}`;
                          const isDeleting =
                            deletingId === relationKey;

                          return (
                            <tr key={relationKey}>
                              <td>{index + 1}</td>
                              <td>{relation.employee_name}</td>
                              <td>{relation.branch_name}</td>
                              <td>
                                <button
                                  className="delete-btn"
                                  onClick={() =>
                                    deleteRelation(
                                      relation.employee_id,
                                      relation.branch_id,
                                      relation.employee_name,
                                      relation.branch_name
                                    )
                                  }
                                  disabled={isDeleting}
                                >
                                  {isDeleting ? "..." : "حذف"}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {isAssignModalOpen && (
        <div
          className="app-modal-backdrop"
          onClick={closeAssignModal}
        >
          <div
            className="app-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="app-modal__header">
              <h3>اختصاص جدید</h3>
              <button onClick={closeAssignModal}>×</button>
            </div>

            <div className="assign-branch__form assign-branch__form--modal">
              <div className="assign-branch__field">
                <label>کارمند</label>
                <select
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                >
                  <option value="">-- انتخاب --</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="assign-branch__field">
                <label>شعبه</label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                >
                  <option value="">-- انتخاب --</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="app-modal__actions">
                <button onClick={closeAssignModal}>
                  انصراف
                </button>

                <button
                  onClick={assign}
                  disabled={
                    submitting || !employeeId || !branchId
                  }
                >
                  {submitting
                    ? "در حال اختصاص..."
                    : "اختصاص بده"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
