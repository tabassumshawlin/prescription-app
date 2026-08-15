import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import keycloak from '../keycloak';

function PharmacistDashboard() {
    const [user, setUser] = useState(null);
    const [prescriptions, setPrescriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [filter, setFilter] = useState('all');
    const [dispensingIds, setDispensingIds] = useState(new Set());
    const [loggingOut, setLoggingOut] = useState(false);
    const [showAddMedication, setShowAddMedication] = useState(false);
    const [medicationForm, setMedicationForm] = useState({
        brandName: '',
        genericName: '',
        strength: '',
        manufacturer: '',
        medicineType: 'allopathic',
        dosageForm: '',
        unitPrice: '',
        packageContainer: ''
    });
    const [submitting, setSubmitting] = useState(false);
    const [flaggingIds, setFlaggingIds] = useState(new Set());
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
            if (parsedUser.role !== 'pharmacist') {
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



    const handleDispensePrescription = async (prescriptionId) => {
        const token = localStorage.getItem('token');
        setDispensingIds(prev => new Set(prev).add(prescriptionId));

        try {
            console.log('💊 Dispensing prescription:', prescriptionId);

            const response = await fetch(`http://localhost:8081/api/prescriptions/${prescriptionId}/status`, {
                method: 'PUT',  // Changed from PATCH to PUT
                headers: {
                    'Authorization': 'Bearer ' + token,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ status: 'DISPENSED' })
            });

            const data = await response.json();
            console.log('📝 Dispense response:', data);

            if (data.success) {
                // Optimistic update
                setPrescriptions(prev =>
                    prev.map(p => p.id === prescriptionId ? { ...p, status: 'DISPENSED' } : p)
                );
                await fetchPrescriptions(token);
                if (selectedPrescription?.id === prescriptionId) {
                    setSelectedPrescription(null);
                }
                alert('✅ Prescription dispensed successfully!');
            } else {
                alert('❌ Failed to dispense: ' + data.message);
            }
        } catch (error) {
            console.error('Error dispensing prescription:', error);
            alert('❌ Error dispensing prescription: ' + error.message);
        } finally {
            setDispensingIds(prev => {
                const next = new Set(prev);
                next.delete(prescriptionId);
                return next;
            });
        }
    };

    const handleAddMedication = async (e) => {
        e.preventDefault();
        setSubmitting(true);

        const token = localStorage.getItem('token');
        try {
            const response = await fetch('http://localhost:8081/api/medications', {
                method: 'POST',
                headers: {
                    'Authorization': 'Bearer ' + token,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(medicationForm)
            });

            if (response.ok) {
                alert('✅ Medication added successfully!');
                setShowAddMedication(false);
                setMedicationForm({
                    brandName: '',
                    genericName: '',
                    strength: '',
                    manufacturer: '',
                    medicineType: 'allopathic',
                    dosageForm: '',
                    unitPrice: '',
                    packageContainer: ''
                });
                fetchPrescriptions(token);
            } else {
                alert('❌ Failed to add medication');
            }
        } catch (error) {
            console.error('Error adding medication:', error);
            alert('❌ Error adding medication');
        } finally {
            setSubmitting(false);
        }
    };

    const handleWrongDetection = async (prescriptionId, medName) => {
        if (!confirm(`Mark "${medName}" as wrong detection? This will flag the prescription for review.`)) return;

        const token = localStorage.getItem('token');
        setFlaggingIds(prev => new Set(prev).add(prescriptionId));

        try {
            const response = await fetch(`http://localhost:8081/api/prescriptions/${prescriptionId}/flag-wrong`, {
                method: 'PUT',
                headers: {
                    'Authorization': 'Bearer ' + token,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    medicationName: medName,
                    flaggedBy: user?.email || 'pharmacist'
                })
            });

            const data = await response.json();
            if (data.success) {
                alert(`⚠️ "${medName}" marked as wrong detection. Prescription flagged for review.`);
                // Update local state
                setPrescriptions(prev =>
                    prev.map(p => p.id === prescriptionId ? { ...p, status: 'FLAGGED' } : p)
                );
                await fetchPrescriptions(token);
                if (selectedPrescription?.id === prescriptionId) {
                    setSelectedPrescription(null);
                }
            } else {
                alert('❌ Failed to flag: ' + data.message);
            }
        } catch (error) {
            console.error('Error flagging wrong detection:', error);
            alert('❌ Error flagging wrong detection');
        } finally {
            setFlaggingIds(prev => {
                const next = new Set(prev);
                next.delete(prescriptionId);
                return next;
            });
        }
    };
    // ==================== IMAGE VIEW FUNCTION (FIXED) ====================

    const handleViewImage = (prescription) => {
        // Check if imageData exists
        if (!prescription.imageData) {
            alert('No image available for this prescription.');
            return;
        }

        try {
            // Create a new window
            const win = window.open('', '_blank');
            if (!win) {
                alert('Please allow pop-ups to view the prescription image.');
                return;
            }

            // Write the image to the new window
            win.document.write(`
            <!DOCTYPE html>
            <html>
                <head>
                    <title>Prescription Image</title>
                    <style>
                        body {
                            margin: 0;
                            background: #f0f0f0;
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            min-height: 100vh;
                            font-family: Arial, sans-serif;
                        }
                        .container {
                            background: white;
                            padding: 20px;
                            border-radius: 8px;
                            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                            max-width: 90%;
                            max-height: 90vh;
                        }
                        img {
                            max-width: 100%;
                            max-height: 80vh;
                            object-fit: contain;
                            display: block;
                            margin: 0 auto;
                        }
                        .info {
                            margin-top: 10px;
                            text-align: center;
                            color: #666;
                            font-size: 12px;
                        }
                        .close-btn {
                            position: fixed;
                            top: 20px;
                            right: 20px;
                            background: red;
                            color: white;
                            border: none;
                            padding: 10px 20px;
                            border-radius: 5px;
                            cursor: pointer;
                            font-size: 14px;
                        }
                        .close-btn:hover {
                            background: darkred;
                        }
                    </style>
                </head>
                <body>
                    <button class="close-btn" onclick="window.close()">✕ Close</button>
                    <div class="container">
                        <img src="data:image/jpeg;base64,${prescription.imageData}" alt="Prescription Image" />
                        <div class="info">
                            Prescription ID: ${prescription.id} | ${new Date(prescription.createdAt).toLocaleDateString()}
                        </div>
                    </div>
                </body>
            </html>
        `);
            win.document.close();
        } catch (error) {
            console.error('Error displaying image:', error);
            alert('Error displaying image. Please try again.');
        }
    };;

    const handleLogout = () => {
        if (loggingOut) return;
        setLoggingOut(true);

        localStorage.clear();
        sessionStorage.clear();

        setTimeout(() => {
            keycloak.logout({ redirectUri: 'http://localhost:3000/login' });
        }, 0);
    };

    const getStatusBadge = (status) => {
        const colors = {
            'PENDING': 'bg-yellow-100 text-yellow-800',
            'VERIFIED': 'bg-green-100 text-green-800',
            'DISPENSED': 'bg-blue-100 text-blue-800',
            'COMPLETED': 'bg-purple-100 text-purple-800',
            'CANCELLED': 'bg-red-100 text-red-800',
            'FLAGGED': 'bg-red-100 text-red-800'
        };
        return colors[status] || 'bg-gray-100 text-gray-800';
    };

    const getFilteredPrescriptions = () => {
        if (filter === 'all') return prescriptions;
        if (filter === 'pending') return prescriptions.filter(p => p.status === 'PENDING');
        if (filter === 'verified') return prescriptions.filter(p => p.status === 'VERIFIED');
        if (filter === 'dispensed') return prescriptions.filter(p => p.status === 'DISPENSED');
        if (filter === 'flagged') return prescriptions.filter(p => p.status === 'FLAGGED');
        return prescriptions;
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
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
            <nav className="bg-white shadow-md border-b border-gray-200 sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center space-x-3">
                            <span className="text-2xl">💊</span>
                            <h1 className="text-xl font-bold text-gray-800">Pharmacist Dashboard</h1>
                        </div>
                        <div className="flex items-center space-x-4">
                            <span className="text-sm text-gray-600 hidden sm:inline">
                                Pharmacist {user?.firstName} {user?.lastName}
                            </span>
                            <span className="px-2 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-medium">
                                {user?.role}
                            </span>
                            <button
                                onClick={handleLogout}
                                disabled={loggingOut}
                                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2"
                            >
                                {loggingOut && (
                                    <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                )}
                                {loggingOut ? 'Logging out...' : 'Logout'}
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-800">
                        Welcome, Pharmacist {user?.firstName}! 💊
                    </h2>
                    <p className="text-gray-500 mt-1">
                        Manage and dispense prescriptions
                    </p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
                    <div className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition-shadow">
                        <p className="text-2xl font-bold text-gray-800">{prescriptions.length}</p>
                        <p className="text-sm text-gray-500">Total</p>
                    </div>
                    <div className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition-shadow">
                        <p className="text-2xl font-bold text-yellow-600">
                            {prescriptions.filter(p => p.status === 'PENDING').length}
                        </p>
                        <p className="text-sm text-gray-500">Pending</p>
                    </div>
                    <div className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition-shadow">
                        <p className="text-2xl font-bold text-green-600">
                            {prescriptions.filter(p => p.status === 'VERIFIED').length}
                        </p>
                        <p className="text-sm text-gray-500">To Dispense</p>
                    </div>
                    <div className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition-shadow">
                        <p className="text-2xl font-bold text-blue-600">
                            {prescriptions.filter(p => p.status === 'DISPENSED').length}
                        </p>
                        <p className="text-sm text-gray-500">Dispensed</p>
                    </div>
                    <div className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition-shadow">
                        <p className="text-2xl font-bold text-red-600">
                            {prescriptions.filter(p => p.status === 'FLAGGED').length}
                        </p>
                        <p className="text-sm text-gray-500">Flagged</p>
                    </div>
                </div>

                {/* Filters */}
                <div className="flex gap-2 mb-6 flex-wrap">
                    <button
                        onClick={() => setFilter('all')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                    >
                        All ({prescriptions.length})
                    </button>
                    <button
                        onClick={() => setFilter('pending')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === 'pending' ? 'bg-yellow-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                    >
                        Pending ({prescriptions.filter(p => p.status === 'PENDING').length})
                    </button>
                    <button
                        onClick={() => setFilter('verified')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === 'verified' ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                    >
                        To Dispense ({prescriptions.filter(p => p.status === 'VERIFIED').length})
                    </button>
                    <button
                        onClick={() => setFilter('dispensed')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === 'dispensed' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                    >
                        Dispensed ({prescriptions.filter(p => p.status === 'DISPENSED').length})
                    </button>
                    <button
                        onClick={() => setFilter('flagged')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === 'flagged' ? 'bg-red-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                    >
                        Flagged ({prescriptions.filter(p => p.status === 'FLAGGED').length})
                    </button>
                </div>

                {/* Add Medication Button */}
                <div className="mb-6">
                    <button
                        onClick={() => setShowAddMedication(true)}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
                    >
                        ➕ Add Missing Medication
                    </button>
                </div>

                {/* Add Medication Modal */}
                {showAddMedication && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                        <div className="bg-white rounded-2xl shadow-xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-xl font-bold text-gray-800">➕ Add Medication</h3>
                                <button
                                    onClick={() => setShowAddMedication(false)}
                                    className="text-gray-400 hover:text-gray-600 transition-colors"
                                >
                                    ✕
                                </button>
                            </div>
                            <form onSubmit={handleAddMedication}>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Brand Name *</label>
                                        <input
                                            type="text"
                                            required
                                            value={medicationForm.brandName}
                                            onChange={(e) => setMedicationForm({ ...medicationForm, brandName: e.target.value })}
                                            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Generic Name</label>
                                        <input
                                            type="text"
                                            value={medicationForm.genericName}
                                            onChange={(e) => setMedicationForm({ ...medicationForm, genericName: e.target.value })}
                                            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Strength</label>
                                            <input
                                                type="text"
                                                value={medicationForm.strength}
                                                onChange={(e) => setMedicationForm({ ...medicationForm, strength: e.target.value })}
                                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Dosage Form</label>
                                            <input
                                                type="text"
                                                value={medicationForm.dosageForm}
                                                onChange={(e) => setMedicationForm({ ...medicationForm, dosageForm: e.target.value })}
                                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Manufacturer</label>
                                        <input
                                            type="text"
                                            value={medicationForm.manufacturer}
                                            onChange={(e) => setMedicationForm({ ...medicationForm, manufacturer: e.target.value })}
                                            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Type</label>
                                            <select
                                                value={medicationForm.medicineType}
                                                onChange={(e) => setMedicationForm({ ...medicationForm, medicineType: e.target.value })}
                                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                            >
                                                <option value="allopathic">Allopathic</option>
                                                <option value="herbal">Herbal</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700">Price</label>
                                            <input
                                                type="text"
                                                value={medicationForm.unitPrice}
                                                onChange={(e) => setMedicationForm({ ...medicationForm, unitPrice: e.target.value })}
                                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700">Package Container</label>
                                        <input
                                            type="text"
                                            value={medicationForm.packageContainer}
                                            onChange={(e) => setMedicationForm({ ...medicationForm, packageContainer: e.target.value })}
                                            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                                        />
                                    </div>
                                </div>
                                <div className="mt-6 flex gap-3">
                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-lg font-medium disabled:bg-gray-400 inline-flex items-center justify-center gap-2 transition-colors"
                                    >
                                        {submitting && (
                                            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                        )}
                                        {submitting ? 'Adding...' : 'Add Medication'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowAddMedication(false)}
                                        className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2 rounded-lg font-medium transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {/* Prescription List */}
                <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                    {filteredPrescriptions.length === 0 ? (
                        <div className="text-center py-16 text-gray-500">
                            <div className="text-4xl mb-3">📭</div>
                            <p>{filter === 'flagged' ? 'No flagged prescriptions' : 'No prescriptions found'}</p>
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

                                const isDispensing = dispensingIds.has(prescription.id);
                                const isFlagging = flaggingIds.has(prescription.id);
                                const canDispense = prescription.status === 'VERIFIED';
                                const hasImage = Boolean(prescription.imageData);
                                const isFlagged = prescription.status === 'FLAGGED';

                                return (
                                    <div key={prescription.id} className="p-6 hover:bg-gray-50 transition-colors">
                                        <div className="flex justify-between items-start">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-2 flex-wrap">
                                                    <h3 className="font-semibold text-gray-800">
                                                        {prescription.diseaseName || 'Unknown Disease'}
                                                    </h3>
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(prescription.status)}`}>
                                                        {prescription.status}
                                                    </span>
                                                    <span className="text-xs text-gray-400">
                                                        {new Date(prescription.createdAt).toLocaleDateString()}
                                                    </span>
                                                    {hasImage && (
                                                        <div className="mt-3">
                                                            <p className="font-medium text-gray-700 mb-2">🖼️ Prescription Image:</p>
                                                            <div className="relative">
                                                                <img
                                                                    src={`data:image/jpeg;base64,${prescription.imageData}`}
                                                                    alt="Prescription"
                                                                    className="max-h-48 rounded-lg border border-gray-200 cursor-pointer hover:opacity-90 transition-opacity"
                                                                    onClick={() => handleViewImage(prescription)}
                                                                    onError={(e) => {
                                                                        e.target.onerror = null;
                                                                        e.target.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiB2aWV3Qm94PSIwIDAgMTAwIDEwMCI+PHJlY3Qgd2lkdGg9IjEwMCIgaGVpZ2h0PSIxMDAiIGZpbGw9IiNmMGYwZjAiLz48dGV4dCB4PSI1MCIgeT0iNTUiIGZvbnQtc2l6ZT0iMTQiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiM5OTkiPkVycm9yPC90ZXh0Pjwvc3ZnPg==';
                                                                        e.target.alt = 'Image failed to load';
                                                                    }}
                                                                />
                                                                <button
                                                                    onClick={() => handleViewImage(prescription)}
                                                                    className="absolute bottom-2 right-2 bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1.5 rounded-lg shadow-md transition-colors"
                                                                >
                                                                    🔍 View Full Image
                                                                </button>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="text-sm text-gray-600">
                                                    <p><span className="font-medium">Patient:</span> {prescription.patientName || prescription.patientId || 'Unknown'}</p>
                                                    {medications.length > 0 && (
                                                        <div className="mt-2">
                                                            <p className="font-medium text-gray-700">Medications:</p>
                                                            <ul className="list-disc list-inside ml-2 space-y-1">
                                                                {medications.map((med, idx) => (
                                                                    <li key={idx} className="flex items-center gap-2 flex-wrap">
                                                                        <span>{med.name} - {med.dosage} ({med.frequency})</span>
                                                                        {!isFlagged && prescription.status === 'VERIFIED' && (
                                                                            <button
                                                                                onClick={() => handleWrongDetection(prescription.id, med.name)}
                                                                                disabled={isFlagging}
                                                                                className="text-xs text-red-500 hover:text-red-700 hover:underline disabled:text-gray-400 disabled:cursor-not-allowed inline-flex items-center gap-1"
                                                                            >
                                                                                {isFlagging && (
                                                                                    <span className="w-2 h-2 border-2 border-red-500 border-t-transparent rounded-full animate-spin"></span>
                                                                                )}
                                                                                {isFlagging ? 'Flagging...' : 'Wrong Detection?'}
                                                                            </button>
                                                                        )}
                                                                        {isFlagged && (
                                                                            <span className="text-xs text-red-600 font-medium">⚠️ Flagged</span>
                                                                        )}
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    )}
                                                    {prescription.diagnosis && (
                                                        <p className="mt-1 text-xs text-gray-500"><span className="font-medium">Notes:</span> {prescription.diagnosis}</p>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex flex-col gap-2 ml-4 min-w-[110px]">
                                                {canDispense && !isFlagged && (
                                                    <button
                                                        onClick={() => handleDispensePrescription(prescription.id)}
                                                        disabled={isDispensing}
                                                        className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium disabled:bg-gray-400 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 transition-colors"
                                                    >
                                                        {isDispensing && (
                                                            <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                                        )}
                                                        {isDispensing ? 'Dispensing...' : '💊 Dispense'}
                                                    </button>
                                                )}
                                                {prescription.status === 'DISPENSED' && (
                                                    <span className="text-sm text-blue-600 font-medium text-center">✅ Dispensed</span>
                                                )}
                                                {prescription.status === 'PENDING' && (
                                                    <span className="text-sm text-yellow-600 font-medium text-center">⏳ Pending</span>
                                                )}
                                                {isFlagged && (
                                                    <span className="text-sm text-red-600 font-medium text-center">⚠️ Flagged</span>
                                                )}
                                                <button
                                                    onClick={() => setSelectedPrescription(
                                                        selectedPrescription?.id === prescription.id ? null : prescription
                                                    )}
                                                    className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg text-sm transition-colors"
                                                >
                                                    {selectedPrescription?.id === prescription.id ? 'Hide' : 'Details'}
                                                </button>
                                            </div>
                                        </div>

                                        {/* Expanded Details */}
                                        {selectedPrescription?.id === prescription.id && (
                                            <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                                                <h4 className="font-semibold text-gray-700 mb-2">📋 Prescription Details</h4>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                                    <div className="space-y-1">
                                                        <p><span className="font-medium">ID:</span> {prescription.id}</p>
                                                        <p><span className="font-medium">Patient:</span> {prescription.patientName || prescription.patientId}</p>
                                                        <p><span className="font-medium">Disease:</span> {prescription.diseaseName}</p>
                                                        <p><span className="font-medium">Status:</span> {prescription.status}</p>
                                                        {isFlagged && (
                                                            <p className="text-red-600 font-medium">⚠️ Flagged for review</p>
                                                        )}
                                                    </div>
                                                    <div className="space-y-1">
                                                        <p><span className="font-medium">Created:</span> {new Date(prescription.createdAt).toLocaleString()}</p>
                                                        <p><span className="font-medium">Updated:</span> {new Date(prescription.updatedAt).toLocaleString()}</p>
                                                        {hasImage ? (
                                                            <button
                                                                onClick={() => handleViewImage(prescription)}
                                                                className="text-blue-500 hover:underline text-sm font-medium"
                                                            >
                                                                🖼️ View Prescription Image
                                                            </button>
                                                        ) : (
                                                            <p className="text-gray-400">No image attached</p>
                                                        )}
                                                    </div>
                                                </div>
                                                {hasImage && (
                                                    <div className="mt-3">
                                                        <img
                                                            src={`data:image/jpeg;base64,${prescription.imageData}`}
                                                            alt="Prescription"
                                                            className="max-h-48 rounded-lg border border-gray-200 cursor-pointer hover:opacity-90 transition-opacity"
                                                            onClick={() => handleViewImage(prescription)}
                                                        />
                                                    </div>
                                                )}
                                                {prescription.extractedText && (
                                                    <div className="mt-3">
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

export default PharmacistDashboard;