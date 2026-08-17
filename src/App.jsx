import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import EmployerLogin from "./components/EmployerLogin";
import EmployerLayout from "./components/EmployerLayout";
import BranchManager from "./components/BranchManager";
import EmployeeManager from "./components/EmployeeManager";
import AssignBranch from "./components/AssignBranch";
import ReportsList from "./components/ReportsList";
import EmployeeMonthlyReport from "./components/EmployeeMonthlyReport";
import EmployeeDayDetails from "./components/EmployeeDayDetails";
import HolidayManager from "./components/HolidayManager";
import DiscrepancyManager from "./components/DiscrepancyManager";
import EmployeeMonthDetails from "./components/EmployeeMonthDetails";
import Dashboard from "./components/Dashboard";

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem("employer_token");
  return token ? children : <Navigate to="/employer/login" />;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/employer/login" element={<EmployerLogin />} />
        <Route
          path="/employer"
          element={
            <PrivateRoute>
              <EmployerLayout />
            </PrivateRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="branches" element={<BranchManager />} />
          <Route path="employees" element={<EmployeeManager />} />
          <Route path="assign-branch" element={<AssignBranch />} />
          <Route path="reports" element={<ReportsList />} />
          <Route path="holidays" element={<HolidayManager />} />
          <Route path="discrepancy" element={<DiscrepancyManager />} />

          {/* مسیرهای Employee */}
          <Route path="employee/:id/month/:year/:month" element={<EmployeeMonthDetails />} />
          <Route path="employee/:id/day-details/:date" element={<EmployeeDayDetails />} />
          <Route path="employee/:id/monthly-report/:year/:month" element={<EmployeeMonthlyReport />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;