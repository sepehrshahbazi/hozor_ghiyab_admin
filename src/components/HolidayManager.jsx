import { useCallback, useEffect, useState } from "react";
import moment from "moment-jalaali";
import "./HolidayManager.css";
import API_BASE_URL from "../config/api";

moment.loadPersian({
  dialect: "persian-modern",
  usePersianDigits: false
});

export default function HolidayManager() {
  const [holidays, setHolidays] = useState([]);

  const [newShamsiDate, setNewShamsiDate] = useState({
    year: "",
    month: "",
    day: ""
  });

  const [newTitle, setNewTitle] = useState("");

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [loading, setLoading] = useState(false);

  const [message, setMessage] = useState(null);

  const [availableYears, setAvailableYears] = useState([]);

  const [selectedYear, setSelectedYear] = useState(null);

  const token = localStorage.getItem("employer_token");

  const shamsiMonths = [
    "فروردین",
    "اردیبهشت",
    "خرداد",
    "تیر",
    "مرداد",
    "شهریور",
    "مهر",
    "آبان",
    "آذر",
    "دی",
    "بهمن",
    "اسفند"
  ];

  // INIT YEARS
  useEffect(() => {
    const savedYears =
      localStorage.getItem("holiday_years");

    const savedSelectedYear =
      localStorage.getItem(
        "selected_holiday_year"
      );

    if (savedYears) {
      const parsedYears =
        JSON.parse(savedYears);

      setAvailableYears(parsedYears);

      if (savedSelectedYear) {
        setSelectedYear(
          parseInt(savedSelectedYear)
        );
      } else {
        setSelectedYear(
          parsedYears[
            parsedYears.length - 1
          ]
        );
      }
    } else {
      const defaultYears = [1405];

      setAvailableYears(defaultYears);

      setSelectedYear(1405);

      localStorage.setItem(
        "holiday_years",
        JSON.stringify(defaultYears)
      );

      localStorage.setItem(
        "selected_holiday_year",
        "1405"
      );
    }
  }, []);

  // SAVE YEARS
  useEffect(() => {
    if (availableYears.length) {
      localStorage.setItem(
        "holiday_years",
        JSON.stringify(availableYears)
      );
    }
  }, [availableYears]);

  // SAVE SELECTED YEAR
  useEffect(() => {
    if (selectedYear) {
      localStorage.setItem(
        "selected_holiday_year",
        selectedYear
      );
    }
  }, [selectedYear]);

  const resetAddForm = () => {
    setNewShamsiDate({
      year: selectedYear || "",
      month: "",
      day: ""
    });

    setNewTitle("");
  };

  const closeAddModal = () => {
    setIsAddModalOpen(false);

    resetAddForm();
  };

  const openAddModal = () => {
    setNewShamsiDate({
      year: selectedYear,
      month: "",
      day: ""
    });

    setIsAddModalOpen(true);
  };

  const shamsiToGregorian = (
    year,
    month,
    day
  ) => {
    const m = moment(
      `${year}/${month}/${day}`,
      "jYYYY/jM/jD"
    );

    return m.isValid()
      ? m.format("YYYY-MM-DD")
      : null;
  };

  const gregorianToShamsi = (
    gregorianDate
  ) => {
    const m = moment(
      gregorianDate,
      "YYYY-MM-DD"
    );

    if (!m.isValid()) return null;

    return {
      year: m.jYear(),
      month: m.jMonth() + 1,
      day: m.jDate(),
      formatted: m.format(
        "jYYYY/jMM/jDD"
      ),
      monthName:
        shamsiMonths[m.jMonth()]
    };
  };

  const getDaysInShamsiMonth = (
    year,
    month
  ) => {
    if (month <= 6) return 31;

    if (month <= 11) return 30;

    const isLeap = moment(
      `${year}/1/1`,
      "jYYYY/jMM/jDD"
    ).isLeapYear();

    return isLeap ? 30 : 29;
  };

  const fetchHolidays = useCallback(
    async () => {
      if (!selectedYear) return;

      const url =
        `${API_BASE_URL}/holidays?year=${selectedYear}`;

      setLoading(true);

      try {
        const headers = {};

        if (token) {
          headers["Authorization"] =
            `Bearer ${token}`;
        }

        const res = await fetch(url, {
          headers
        });

        if (res.ok) {
          // ✅ FIX: بک‌اند (Go) ممکنه به جای آرایه خالی [] مقدار null
          // برگردونه (nil slice در Go موقع تبدیل به JSON میشه null).
          // قبلاً اینجا مستقیم data.map(...) صدا زده می‌شد که روی
          // null کرش می‌کرد.
          const data = (await res.json()) || [];

          const formatted = data.map(
            (holiday) => {
              const shamsi =
                gregorianToShamsi(
                  holiday.date
                );

              return {
                ...holiday,

                shamsiDate: shamsi
                  ? shamsi.formatted
                  : holiday.date,

                shamsiMonthName:
                  shamsi
                    ? shamsi.monthName
                    : ""
              };
            }
          );

          setHolidays(formatted);

          setMessage(null);
        } else {
          setMessage({
            type: "error",
            text:
              "خطا در دریافت تعطیلات"
          });
        }
      } catch (err) {
        console.error(err);

        setMessage({
          type: "error",
          text:
            "خطا در ارتباط با سرور"
        });
      } finally {
        setLoading(false);
      }
    },
    [selectedYear, token]
  );

  useEffect(() => {
    fetchHolidays();
  }, [selectedYear, fetchHolidays]);

  const addHoliday = async () => {
    if (!token) {
      setMessage({
        type: "error",
        text:
          "برای افزودن تعطیل باید وارد شوید"
      });

      return;
    }

    const yearNum = parseInt(
      newShamsiDate.year
    );

    const monthNum = parseInt(
      newShamsiDate.month
    );

    const dayNum = parseInt(
      newShamsiDate.day
    );

    if (
      Number.isNaN(yearNum) ||
      Number.isNaN(monthNum) ||
      Number.isNaN(dayNum)
    ) {
      setMessage({
        type: "error",
        text:
          "تاریخ را کامل انتخاب کنید"
      });

      return;
    }

    if (!newTitle.trim()) {
      setMessage({
        type: "error",
        text:
          "عنوان تعطیل را وارد کنید"
      });

      return;
    }

    const gregorianDate =
      shamsiToGregorian(
        yearNum,
        monthNum,
        dayNum
      );

    if (!gregorianDate) {
      setMessage({
        type: "error",
        text: "تاریخ نامعتبر است"
      });

      return;
    }

    setLoading(true);

    try {
      const res = await fetch(
        `${API_BASE_URL}/holidays`,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",

            Authorization:
              `Bearer ${token}`
          },

          body: JSON.stringify({
            date: gregorianDate,
            title: newTitle
          })
        }
      );

      if (res.ok) {
        setMessage({
          type: "success",
          text:
            "تعطیل با موفقیت اضافه شد"
        });

        closeAddModal();

        fetchHolidays();
      } else if (res.status === 409) {
        setMessage({
          type: "error",
          text:
            "این تعطیل قبلاً ثبت شده"
        });
      } else {
        setMessage({
          type: "error",
          text:
            "خطا در افزودن تعطیل"
        });
      }
    } catch (err) {
      console.error(err);

      setMessage({
        type: "error",
        text:
          "خطا در ارتباط با سرور"
      });
    } finally {
      setLoading(false);
    }
  };

  const deleteHoliday = async (
    gregorianDate
  ) => {
    if (!token) {
      setMessage({
        type: "error",
        text:
          "برای حذف تعطیل باید وارد شوید"
      });

      return;
    }

    if (
      !window.confirm(
        "آیا از حذف این تعطیل مطمئن هستید؟"
      )
    ) {
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(
        `${API_BASE_URL}/holidays?date=${gregorianDate}`,
        {
          method: "DELETE",

          headers: {
            Authorization:
              `Bearer ${token}`
          }
        }
      );

      if (res.ok) {
        setMessage({
          type: "success",
          text:
            "تعطیل با موفقیت حذف شد"
        });

        fetchHolidays();
      } else {
        setMessage({
          type: "error",
          text:
            "خطا در حذف تعطیل"
        });
      }
    } catch (err) {
      console.error(err);

      setMessage({
        type: "error",
        text:
          "خطا در ارتباط با سرور"
      });
    } finally {
      setLoading(false);
    }
  };

  const addNewYear = () => {
    const lastYear =
      availableYears[
        availableYears.length - 1
      ];

    const nextYear = lastYear + 1;

    const updatedYears = [
      ...availableYears,
      nextYear
    ];

    setAvailableYears(updatedYears);

    setSelectedYear(nextYear);
  };

  const daysInMonth =
    newShamsiDate.year &&
    newShamsiDate.month
      ? getDaysInShamsiMonth(
          parseInt(
            newShamsiDate.year
          ),
          parseInt(
            newShamsiDate.month
          )
        )
      : 31;

  return (
    <div className="holiday-manager">

      <div className="holiday-header">

        <div>
          <h2>مدیریت تعطیلات</h2>

          <p className="subtitle">
            افزودن و مدیریت تعطیلات
          </p>
        </div>

        <button
          className="btn-add"
          onClick={openAddModal}
        >
          افزودن تعطیل
        </button>

      </div>

      {message && (
        <div
          className={`message message-${message.type}`}
        >
          {message.text}

          <button
            className="message-close"
            onClick={() =>
              setMessage(null)
            }
          >
            ×
          </button>
        </div>
      )}

      <div className="years-selector">

        {availableYears.map((year) => (
          <button
            key={year}
            className={`year-box ${
              selectedYear === year
                ? "year-box--active"
                : ""
            }`}
            onClick={() =>
              setSelectedYear(year)
            }
          >
            {year}
          </button>
        ))}

        <button
          className="year-add-btn"
          onClick={addNewYear}
        >
          <span className="year-add-btn__icon">+</span>
          افزودن سال جدید
        </button>

      </div>

      {!selectedYear ? (
        <div className="empty-state">
          یک سال را انتخاب کنید
        </div>
      ) : loading ? (
        <div className="loading">
          در حال بارگذاری...
        </div>
      ) : (
        <div className="table-responsive">

          <table className="holidays-table">

            <thead>
              <tr>
                <th>ردیف</th>
                <th>تاریخ</th>
                <th>عنوان</th>
                <th>عملیات</th>
              </tr>
            </thead>

            <tbody>

              {holidays.length === 0 ? (
                <tr>
                  <td
                    colSpan="4"
                    className="empty-state"
                  >
                    تعطیلی ثبت نشده است
                  </td>
                </tr>
              ) : (
                holidays.map(
                  (holiday, index) => (
                    <tr
                      key={holiday.date}
                    >
                      <td>
                        {index + 1}
                      </td>

                      <td className="shamsi-date">
                        {
                          holiday.shamsiDate
                        }
                        {" "}
                        (
                        {
                          holiday.shamsiMonthName
                        }
                        )
                      </td>

                      <td>
                        {holiday.title ||
                          "—"}
                      </td>

                      <td>
                        <button
                          className="btn-delete"
                          onClick={() =>
                            deleteHoliday(
                              holiday.date
                            )
                          }
                        >
                          حذف
                        </button>
                      </td>
                    </tr>
                  )
                )
              )}

            </tbody>

          </table>

        </div>
      )}

      {isAddModalOpen && (
        <div
          className="app-modal-backdrop"
          onClick={closeAddModal}
        >

          <div
            className="app-modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <div className="app-modal__header">

              <h3>
                افزودن تعطیل جدید
              </h3>

              <button
                className="app-modal__close"
                onClick={closeAddModal}
              >
                ×
              </button>

            </div>

            <div className="add-holiday-form">

              <div className="form-row">

                <div className="form-group">
                  <label>سال</label>

                  <input
                    type="text"
                    value={
                      newShamsiDate.year
                    }
                    disabled
                  />
                </div>

                <div className="form-group">
                  <label>ماه</label>

                  <select
                    value={
                      newShamsiDate.month
                    }
                    onChange={(e) =>
                      setNewShamsiDate({
                        ...newShamsiDate,

                        month:
                          e.target.value,

                        day: ""
                      })
                    }
                  >
                    <option value="">
                      انتخاب
                    </option>

                    {shamsiMonths.map(
                      (
                        month,
                        index
                      ) => (
                        <option
                          key={index}
                          value={
                            index + 1
                          }
                        >
                          {month}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="form-group">
                  <label>روز</label>

                  <select
                    value={
                      newShamsiDate.day
                    }
                    onChange={(e) =>
                      setNewShamsiDate({
                        ...newShamsiDate,

                        day:
                          e.target.value
                      })
                    }
                  >
                    <option value="">
                      انتخاب
                    </option>

                    {[
                      ...Array(
                        daysInMonth
                      ).keys()
                    ].map((day) => (
                      <option
                        key={day + 1}
                        value={day + 1}
                      >
                        {day + 1}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>عنوان</label>

                  <input
                    type="text"
                    placeholder="مثال: عید نوروز"
                    value={newTitle}
                    onChange={(e) =>
                      setNewTitle(
                        e.target.value
                      )
                    }
                  />
                </div>

              </div>

              <div className="app-modal__actions">

                <button
                  className="btn-delete"
                  onClick={closeAddModal}
                >
                  انصراف
                </button>

                <button
                  className="btn-add"
                  onClick={addHoliday}
                >
                  افزودن
                </button>

              </div>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}
