import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './components/AppLayout';
import LoginPage from './pages/LoginPage';
import EmployeeDashboard from './pages/employee/EmployeeDashboard';
import SubmitAttendance from './pages/employee/SubmitAttendance';
import AttendanceHistory from './pages/employee/AttendanceHistory';
import AdminDashboard from './pages/admin/AdminDashboard';
import EmployeeList from './pages/admin/EmployeeList';
import AttendanceMonitor from './pages/admin/AttendanceMonitor';
import AttendanceDetail from './pages/admin/AttendanceDetail';
import WfhRequestReview from './pages/admin/WfhRequestReview';
import ProfilePage from './pages/ProfilePage';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Employee Routes */}
          <Route
            element={
              <ProtectedRoute allowedRoles={['EMPLOYEE']}>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/employee/dashboard" element={<EmployeeDashboard />} />
            <Route path="/employee/attendance/submit" element={<SubmitAttendance />} />
            <Route path="/employee/attendance/history" element={<AttendanceHistory />} />
            <Route path="/employee/profile" element={<ProfilePage />} />
          </Route>

          {/* Admin Routes */}
          <Route
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/employees" element={<EmployeeList />} />
            <Route path="/admin/attendances" element={<AttendanceMonitor />} />
            <Route path="/admin/attendances/:id" element={<AttendanceDetail />} />
            <Route path="/admin/wfh-requests" element={<WfhRequestReview />} />
            <Route path="/admin/profile" element={<ProfilePage />} />
          </Route>

          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
