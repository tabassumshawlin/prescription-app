import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import PatientDashboard from './pages/PatientDashboard';
import DoctorDashboard from './pages/DoctorDashboard';
import PharmacistDashboard from './pages/PharmacistDashboard';
import AdminDashboard from './pages/AdminDashboard';
import UploadPrescription from './pages/UploadPrescription';

const ProtectedRoute = ({ children, allowedRoles }) => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    if (!token) {
        return <Navigate to="/login" />;
    }

    // If no roles specified, just check authentication
    if (!allowedRoles) {
        return children;
    }

    // Check if user has any of the allowed roles
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        // Redirect to appropriate dashboard based on role
        if (user.role === 'admin') return <Navigate to="/admin" />;
        if (user.role === 'doctor') return <Navigate to="/doctor" />;
        if (user.role === 'pharmacist') return <Navigate to="/pharmacist" />;
        return <Navigate to="/patient" />;
    }

    return children;
};

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Dashboard redirects to role-specific */}
                <Route path="/dashboard" element={
                    <ProtectedRoute>
                        <Dashboard />
                    </ProtectedRoute>
                } />
                <Route path="/" element={
                    <ProtectedRoute>
                        <Dashboard />
                    </ProtectedRoute>
                } />

                {/* Role-specific dashboards */}
                <Route path="/patient" element={
                    <ProtectedRoute allowedRoles={['patient', 'admin']}>
                        <PatientDashboard />
                    </ProtectedRoute>
                } />
                <Route path="/doctor" element={
                    <ProtectedRoute allowedRoles={['doctor', 'admin']}>
                        <DoctorDashboard />
                    </ProtectedRoute>
                } />
                <Route path="/pharmacist" element={
                    <ProtectedRoute allowedRoles={['pharmacist', 'admin']}>
                        <PharmacistDashboard />
                    </ProtectedRoute>
                } />
                <Route path="/admin" element={
                    <ProtectedRoute allowedRoles={['admin']}>
                        <AdminDashboard />
                    </ProtectedRoute>
                } />

                <Route path="/upload" element={
                    <ProtectedRoute>
                        <UploadPrescription />
                    </ProtectedRoute>
                } />
            </Routes>
        </BrowserRouter>
    );
}

export default App;