import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import keycloak from '../keycloak';

function Dashboard() {
    const [user, setUser] = useState(null);
    const [prescriptions, setPrescriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [medSearch, setMedSearch] = useState('');
    const [medResult, setMedResult] = useState(null);
    const navigate = useNavigate();

    useEffect(() => {
        // Check if user is logged in via Keycloak
        const token = localStorage.getItem('token');
        const userData = localStorage.getItem('user');

        if (!token || !userData) {
            navigate('/login');
            return;
        }

        try {
            const parsedUser = JSON.parse(userData);
            setUser(parsedUser);
            fetchPrescriptions(token);
        } catch (e) {
            console.error('Error parsing user data:', e);
            navigate('/login');
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchPrescriptions = async (token) => {
        try {
            const response = await fetch('http://localhost:8081/api/prescriptions', {
                headers: {
                    'Authorization': 'Bearer ' + token
                }
            });
            if (response.ok) {
                const data = await response.json();
                setPrescriptions(data);
            }
        } catch (error) {
            console.error('Error fetching prescriptions:', error);
        }
    };

    const verifyMedication = async () => {
        if (!medSearch.trim()) {
            alert('Please enter a medication name');
            return;
        }

        const token = localStorage.getItem('token');
        try {
            const response = await fetch(`http://localhost:8081/api/medications/verify?name=${encodeURIComponent(medSearch.trim())}`, {
                headers: {
                    'Authorization': 'Bearer ' + token
                }
            });
            const data = await response.json();
            setMedResult(data);
        } catch (error) {
            console.error('Search error:', error);
            alert('Error searching medication');
        }
    };

    const handleLogout = () => {
        localStorage.clear();
        sessionStorage.clear();
        keycloak.logout({ redirectUri: 'http://localhost:3000/login' });
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading...</p>
                </div>
            </div>
        );
    }

    const getRoleBadge = (role) => {
        const colors = {
            'patient': 'bg-green-100 text-green-800',
            'doctor': 'bg-blue-100 text-blue-800',
            'pharmacist': 'bg-purple-100 text-purple-800',
            'admin': 'bg-red-100 text-red-800'
        };
        return colors[role] || 'bg-gray-100 text-gray-800';
    };

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Navigation */}
            <nav className="bg-white shadow-md border-b border-gray-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center space-x-3">
                            <span className="text-2xl">💊</span>
                            <h1 className="text-xl font-bold text-gray-800">Prescription App</h1>
                        </div>
                        <div className="flex items-center space-x-4">
                            <span className="text-sm text-gray-600">
                                {user?.firstName || user?.email} {user?.lastName || ''}
                            </span>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleBadge(user?.role)}`}>
                                {user?.role || 'Unknown'}
                            </span>
                            {user?.role === 'admin' && (
                                <Link to="/admin">
                                    <button className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded-lg text-xs font-medium">
                                        Admin Panel
                                    </button>
                                </Link>
                            )}
                            <button
                                onClick={handleLogout}
                                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium"
                            >
                                Logout
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Welcome Card */}
                <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
                    <h2 className="text-2xl font-bold text-gray-800">
                        Welcome back, {user?.firstName || 'User'}! 👋
                    </h2>
                    <p className="text-gray-500 mt-1">
                        {user?.email} • {user?.role}
                    </p>
                </div>

                {/* Medication Search */}
                <div className="bg-white rounded-2xl shadow-lg p-6 mb-8">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">💊 Verify Medication</h3>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={medSearch}
                            onChange={(e) => setMedSearch(e.target.value)}
                            placeholder="Enter medication name..."
                            className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            onKeyDown={(e) => e.key === 'Enter' && verifyMedication()}
                        />
                        <button
                            onClick={verifyMedication}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium"
                        >
                            Verify
                        </button>
                    </div>

                    {medResult && (
                        <div className={`mt-4 p-4 rounded-lg ${medResult.exists ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                            {medResult.exists ? (
                                <div>
                                    <p className="font-semibold text-green-800">✅ {medResult.medication.brandName}</p>
                                    <div className="text-sm text-gray-600 mt-1 space-y-1">
                                        <p><span className="font-medium">Type:</span> {medResult.medication.medicineType || 'N/A'}</p>
                                        <p><span className="font-medium">Generic:</span> {medResult.medication.genericName || 'N/A'}</p>
                                        <p><span className="font-medium">Strength:</span> {medResult.medication.strength || 'N/A'}</p>
                                        <p><span className="font-medium">Manufacturer:</span> {medResult.medication.manufacturer || 'N/A'}</p>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-red-700">{medResult.message}</p>
                            )}
                        </div>
                    )}
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white rounded-2xl shadow-lg p-6">
                        <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-4">
                            <span className="text-2xl">📸</span>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-800">Upload Prescription</h3>
                        <p className="text-gray-500 text-sm mt-1">Upload a prescription image</p>
                        <Link to="/upload">
                            <button className="mt-4 w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm font-medium">
                                Upload Now
                            </button>
                        </Link>
                    </div>

                    <div className="bg-white rounded-2xl shadow-lg p-6">
                        <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mb-4">
                            <span className="text-2xl">📋</span>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-800">History</h3>
                        <p className="text-gray-500 text-sm mt-1">
                            {prescriptions.length} prescriptions
                        </p>
                        <button className="mt-4 w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg text-sm font-medium">
                            View History
                        </button>
                    </div>

                    <div className="bg-white rounded-2xl shadow-lg p-6">
                        <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mb-4">
                            <span className="text-2xl">👤</span>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-800">Profile</h3>
                        <p className="text-gray-500 text-sm mt-1">Manage your account</p>
                        <button className="mt-4 w-full bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-lg text-sm font-medium">
                            View Profile
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Dashboard;