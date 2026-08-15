import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import keycloak from '../keycloak';

function DoctorDashboard() {
    const [user, setUser] = useState(null);
    const [prescriptions, setPrescriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [filter, setFilter] = useState('all');
    // Track verifying state PER prescription id instead of one shared boolean
    const [verifyingIds, setVerifyingIds] = useState(new Set());
    const navigate = useNavigate();

    useEffect(() => {
        const token = localStorage.getItem('token');
        const userData = localStorage.getItem('user');

        if (!token || !userData) {
            navigate('/login');
            return;
        }

        try {
            const parsedUser = JSON.parse(userData);
            setUser(parsedUser);
            if (parsedUser.role !== 'doctor') {
                navigate('/dashboard');
                return;
            }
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

    const handleVerifyPrescription = async (prescriptionId) => {
        const token = localStorage.getItem('token');

        // Mark only this prescription as verifying
        setVerifyingIds(prev => new Set(prev).add(prescriptionId));

        try {
            const response = await fetch(`http://localhost:8081/api/verify/${prescriptionId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': 'Bearer ' + token,
                    'Content-Type': 'application/json'
                }
            });
            const data = await response.json();
            if (data.success) {
                // Update just this prescription's status locally for an instant UI update,
                // then refresh from the server to stay in sync
                setPrescriptions(prev =>
                    prev.map(p => p.id === prescriptionId ? { ...p, status: 'VERIFIED' } : p)
                );
                await fetchPrescriptions(token);
                if (selectedPrescription?.id === prescriptionId) {
                    setSelectedPrescription(null);
                }
            } else {
                alert('❌ Failed to verify: ' + data.message);
            }
        } catch (error) {
            console.error('Error verifying prescription:', error);
            alert('❌ Error verifying prescription');
        } finally {
            // Clear verifying state for only this prescription
            setVerifyingIds(prev => {
                const next = new Set(prev);
                next.delete(prescriptionId);
                return next;
            });
        }
    };

    const handleLogout = () => {
        localStorage.clear();
        sessionStorage.clear();
        keycloak.logout({ redirectUri: 'http://localhost:3000/login' });
    };

    const getStatusBadge = (status) => {
        const colors = {
            'PENDING': 'bg-yellow-100 text-yellow-800',
            'VERIFIED': 'bg-green-100 text-green-800',
            'DISPENSED': 'bg-blue-100 text-blue-800',
            'COMPLETED': 'bg-purple-100 text-purple-800',
            'CANCELLED': 'bg-red-100 text-red-800'
        };
        return colors[status] || 'bg-gray-100 text-gray-800';
    };

    const getFilteredPrescriptions = () => {
        if (filter === 'all') return prescriptions;
        if (filter === 'pending') return prescriptions.filter(p => p.status === 'PENDING');
        if (filter === 'verified') return prescriptions.filter(p => p.status === 'VERIFIED');
        if (filter === 'dispensed') return prescriptions.filter(p => p.status === 'DISPENSED');
        return prescriptions;
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading prescriptions...</p>
                </div>
            </div>
        );
    }

    const filteredPrescriptions = getFilteredPrescriptions();

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Navigation */}
            <nav className="bg-white shadow-md border-b border-gray-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center space-x-3">
                            <span className="text-2xl">💊</span>
                            <h1 className="text-xl font-bold text-gray-800">Doctor Dashboard</h1>
                        </div>
                        <div className="flex items-center space-x-4">
                            <span className="text-sm text-gray-600">
                                Dr. {user?.firstName} {user?.lastName}
                            </span>
                            <span className="px-2 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-medium">
                                {user?.role}
                            </span>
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
                {/* Welcome & Stats */}
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">
                        Welcome, Dr. {user?.firstName}! 👨‍⚕️
                    </h2>
                    <p className="text-gray-500 mt-1">
                        Review and verify prescriptions
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white rounded-xl shadow p-4 text-center">
                        <p className="text-2xl font-bold text-gray-800">{prescriptions.length}</p>
                        <p className="text-sm text-gray-500">Total Prescriptions</p>
                    </div>
                    <div className="bg-white rounded-xl shadow p-4 text-center">
                        <p className="text-2xl font-bold text-yellow-600">
                            {prescriptions.filter(p => p.status === 'PENDING').length}
                        </p>
                        <p className="text-sm text-gray-500">Pending Review</p>
                    </div>
                    <div className="bg-white rounded-xl shadow p-4 text-center">
                        <p className="text-2xl font-bold text-green-600">
                            {prescriptions.filter(p => p.status === 'VERIFIED').length}
                        </p>
                        <p className="text-sm text-gray-500">Verified</p>
                    </div>
                    <div className="bg-white rounded-xl shadow p-4 text-center">
                        <p className="text-2xl font-bold text-blue-600">
                            {prescriptions.filter(p => p.status === 'DISPENSED').length}
                        </p>
                        <p className="text-sm text-gray-500">Dispensed</p>
                    </div>
                </div>

                {/* Filters */}
                <div className="flex gap-2 mb-6 flex-wrap">
                    <button
                        onClick={() => setFilter('all')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium ${filter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                    >
                        All ({prescriptions.length})
                    </button>
                    <button
                        onClick={() => setFilter('pending')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium ${filter === 'pending' ? 'bg-yellow-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                    >
                        Pending ({prescriptions.filter(p => p.status === 'PENDING').length})
                    </button>
                    <button
                        onClick={() => setFilter('verified')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium ${filter === 'verified' ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                    >
                        Verified ({prescriptions.filter(p => p.status === 'VERIFIED').length})
                    </button>
                    <button
                        onClick={() => setFilter('dispensed')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium ${filter === 'dispensed' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                    >
                        Dispensed ({prescriptions.filter(p => p.status === 'DISPENSED').length})
                    </button>
                </div>

                {/* Prescription List */}
                <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                    {filteredPrescriptions.length === 0 ? (
                        <div className="text-center py-12 text-gray-500">
                            No prescriptions found
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-200">
                            {filteredPrescriptions.map((prescription) => {
                                let medications = [];
                                try {
                                    medications = prescription.medications ? JSON.parse(prescription.medications) : [];
                                } catch (e) {
                                    medications = [];
                                }

                                const isVerifying = verifyingIds.has(prescription.id);

                                return (
                                    <div key={prescription.id} className="p-6 hover:bg-gray-50">
                                        <div className="flex justify-between items-start">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <h3 className="font-semibold text-gray-800">
                                                        {prescription.diseaseName || 'Unknown Disease'}
                                                    </h3>
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(prescription.status)}`}>
                                                        {prescription.status}
                                                    </span>
                                                    <span className="text-xs text-gray-400">
                                                        {new Date(prescription.createdAt).toLocaleDateString()}
                                                    </span>
                                                </div>

                                                <div className="text-sm text-gray-600">
                                                    <p><span className="font-medium">Patient ID:</span> {prescription.patientId || 'Unknown'}</p>
                                                    {medications.length > 0 && (
                                                        <div className="mt-2">
                                                            <p className="font-medium text-gray-700">Medications:</p>
                                                            <ul className="list-disc list-inside ml-2">
                                                                {medications.map((med, idx) => (
                                                                    <li key={idx}>
                                                                        {med.name} - {med.dosage} ({med.frequency})
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    )}
                                                    {prescription.diagnosis && (
                                                        <p className="mt-1"><span className="font-medium">Diagnosis Notes:</span> {prescription.diagnosis}</p>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex flex-col gap-2 ml-4">
                                                {prescription.status === 'PENDING' && (
                                                    <>
                                                        <button
                                                            onClick={() => handleVerifyPrescription(prescription.id)}
                                                            disabled={isVerifying}
                                                            className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm font-medium disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2"
                                                        >
                                                            {isVerifying && (
                                                                <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                                            )}
                                                            {isVerifying ? 'Verifying...' : '✅ Verify'}
                                                        </button>
                                                        <button
                                                            onClick={() => setSelectedPrescription(
                                                                selectedPrescription?.id === prescription.id ? null : prescription
                                                            )}
                                                            disabled={isVerifying}
                                                            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm disabled:bg-gray-400 disabled:cursor-not-allowed"
                                                        >
                                                            {selectedPrescription?.id === prescription.id ? 'Hide Details' : 'View Details'}
                                                        </button>
                                                    </>
                                                )}
                                                {prescription.status === 'VERIFIED' && (
                                                    <span className="text-sm text-green-600 font-medium">✅ Verified</span>
                                                )}
                                                {prescription.status === 'DISPENSED' && (
                                                    <span className="text-sm text-blue-600 font-medium">💊 Dispensed</span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Expanded Details */}
                                        {selectedPrescription?.id === prescription.id && (
                                            <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                                                <h4 className="font-semibold text-gray-700 mb-2">📋 Prescription Details</h4>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                                    <div>
                                                        <p><span className="font-medium">Prescription ID:</span> {prescription.id}</p>
                                                        <p><span className="font-medium">Patient ID:</span> {prescription.patientId}</p>
                                                        <p><span className="font-medium">Disease:</span> {prescription.diseaseName}</p>
                                                        <p><span className="font-medium">Status:</span> {prescription.status}</p>
                                                    </div>
                                                    <div>
                                                        <p><span className="font-medium">Created:</span> {new Date(prescription.createdAt).toLocaleString()}</p>
                                                        <p><span className="font-medium">Updated:</span> {new Date(prescription.updatedAt).toLocaleString()}</p>
                                                        {prescription.imageUrl && (
                                                            <p><span className="font-medium">Image:</span> <a href={prescription.imageUrl} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">View Image</a></p>
                                                        )}
                                                    </div>
                                                </div>
                                                {prescription.extractedText && (
                                                    <div className="mt-2">
                                                        <p className="font-medium text-gray-700">🤖 AI Extracted Text:</p>
                                                        <p className="text-xs text-gray-500 bg-white p-2 rounded border border-gray-200 max-h-32 overflow-y-auto">
                                                            {prescription.extractedText}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default DoctorDashboard;