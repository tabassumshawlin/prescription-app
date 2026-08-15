import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import keycloak from '../keycloak';

// ============ MEDICATION TAG WITH TOOLTIP ============

function MedicationTag({ med }) {
    const [details, setDetails] = useState(null);
    const [showTooltip, setShowTooltip] = useState(false);
    const [loadingDetails, setLoadingDetails] = useState(true);

    useEffect(() => {
        let cancelled = false;

        const fetchDetails = async () => {
            if (!med.name) {
                setLoadingDetails(false);
                return;
            }
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`http://localhost:8081/api/medications/verify?name=${encodeURIComponent(med.name)}`, {
                    headers: {
                        'Authorization': 'Bearer ' + token
                    }
                });
                const data = await response.json();
                if (!cancelled && data.exists) {
                    setDetails(data.medication);
                }
            } catch (error) {
                console.error('Error fetching medication details:', error);
            } finally {
                if (!cancelled) setLoadingDetails(false);
            }
        };
        fetchDetails();

        return () => { cancelled = true; };
    }, [med.name]);

    return (
        <div
            className="relative inline-block"
            onMouseEnter={() => setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}
        >
            <span className="inline-flex items-center gap-1 bg-blue-50 border border-blue-200 rounded-lg px-2 py-1 text-xs cursor-pointer hover:bg-blue-100 hover:border-blue-300 transition-colors">
                <span className="font-medium text-blue-700">{med.name}</span>
                <span className="text-gray-500">({med.dosage})</span>
                {loadingDetails && (
                    <span className="w-2.5 h-2.5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin"></span>
                )}
            </span>

            {showTooltip && details && (
                <div className="absolute z-50 bg-white shadow-xl rounded-lg p-3 w-64 -mt-1 ml-2 border border-gray-200">
                    <p className="text-sm font-bold text-gray-800">{details.brandName}</p>
                    {details.genericName && <p className="text-xs text-gray-600 mt-1"><span className="font-medium">Generic:</span> {details.genericName}</p>}
                    {details.manufacturer && <p className="text-xs text-gray-600"><span className="font-medium">Mfr:</span> {details.manufacturer}</p>}
                    {details.unitPrice && (
                        <p className="text-sm text-green-600 font-bold mt-1">💰 {details.unitPrice}</p>
                    )}
                    {details.strength && <p className="text-xs text-gray-600"><span className="font-medium">Strength:</span> {details.strength}</p>}
                    {details.medicineType && <p className="text-xs text-gray-600"><span className="font-medium">Type:</span> {details.medicineType}</p>}
                </div>
            )}
        </div>
    );
}

// ============ PATIENT DASHBOARD ============

function PatientDashboard() {
    const [user, setUser] = useState(null);
    const [prescriptions, setPrescriptions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedPrescription, setSelectedPrescription] = useState(null);
    const [activeTab, setActiveTab] = useState('history');
    const [medSearch, setMedSearch] = useState('');
    const [medResult, setMedResult] = useState(null);
    const [recentSearches, setRecentSearches] = useState([]);
    const [searchingMed, setSearchingMed] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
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
            if (parsedUser.role !== 'patient') {
                navigate('/dashboard');
                return;
            }
            fetchPrescriptions(token, parsedUser.id || parsedUser.email);
            loadRecentSearches();
        } catch (e) {
            console.error('Error parsing user data:', e);
            navigate('/login');
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchPrescriptions = async (token, patientId) => {
        try {
            const response = await fetch(`http://localhost:8081/api/prescriptions/patient/${patientId}`, {
                headers: {
                    'Authorization': 'Bearer ' + token
                }
            });
            if (response.ok) {
                const data = await response.json();
                setPrescriptions(data);
                console.log('Fetched prescriptions:', data);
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

        setSearchingMed(true);
        const token = localStorage.getItem('token');

        try {
            const response = await fetch(`http://localhost:8081/api/medications/verify?name=${encodeURIComponent(medSearch.trim())}`, {
                headers: {
                    'Authorization': 'Bearer ' + token,
                    'Content-Type': 'application/json'
                }
            });

            console.log('Search response status:', response.status);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            console.log('Search result:', data);

            // Update state with the result
            setMedResult(data);

            // Save to recent searches
            const newSearch = {
                name: medSearch.trim(),
                found: data.exists || false,
                medication: data.medication || null,
                timestamp: new Date().toISOString()
            };

            const updatedSearches = [newSearch, ...recentSearches].slice(0, 10);
            setRecentSearches(updatedSearches);
            localStorage.setItem('recentSearches', JSON.stringify(updatedSearches));

            if (!data.exists) {
                alert('❌ Medication not found in database.');
            }

        } catch (error) {
            console.error('Search error:', error);
            alert('Error searching medication: ' + error.message);
        } finally {
            setSearchingMed(false);
        }
    };

    const loadRecentSearches = () => {
        const saved = localStorage.getItem('recentSearches');
        if (saved) {
            try {
                setRecentSearches(JSON.parse(saved));
            } catch (e) {
                setRecentSearches([]);
            }
        }
    };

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
            'CANCELLED': 'bg-red-100 text-red-800'
        };
        return colors[status] || 'bg-gray-100 text-gray-800';
    };

    const viewImage = (prescription) => {
        if (!prescription.imageData) {
            alert('No image available for this prescription.');
            return;
        }
        const win = window.open('', '_blank');
        if (!win) {
            alert('Please allow pop-ups to view the prescription image.');
            return;
        }
        win.document.write(`
            <html>
                <head><title>Prescription Image</title></head>
                <body style="margin:0;background:#111;display:flex;align-items:center;justify-content:center;min-height:100vh;">
                    <img src="data:image/jpeg;base64,${prescription.imageData}" style="max-width:100%;max-height:100vh;object-fit:contain;" />
                </body>
            </html>
        `);
        win.document.close();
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

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Navigation */}
            <nav className="bg-white shadow-md border-b border-gray-200 sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex items-center space-x-3">
                            <span className="text-2xl">💊</span>
                            <h1 className="text-xl font-bold text-gray-800">Patient Dashboard</h1>
                        </div>
                        <div className="flex items-center space-x-4">
                            <span className="text-sm text-gray-600 hidden sm:inline">
                                {user?.firstName} {user?.lastName}
                            </span>
                            <span className="px-2 py-1 rounded-full bg-green-100 text-green-800 text-xs font-medium">
                                {user?.role}
                            </span>
                            <Link to="/upload">
                                <button className="px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-xs font-medium transition-colors shadow-sm">
                                    + Upload
                                </button>
                            </Link>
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
                        Welcome, {user?.firstName}! 👋
                    </h2>
                    <p className="text-gray-500 mt-1">Manage your prescriptions and health records</p>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition-shadow">
                        <p className="text-2xl font-bold text-blue-600">{prescriptions.length}</p>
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
                        <p className="text-sm text-gray-500">Verified</p>
                    </div>
                    <div className="bg-white rounded-xl shadow p-4 text-center hover:shadow-md transition-shadow">
                        <p className="text-2xl font-bold text-blue-600">
                            {prescriptions.filter(p => p.status === 'DISPENSED').length}
                        </p>
                        <p className="text-sm text-gray-500">Dispensed</p>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-2 mb-6 border-b border-gray-200">
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${activeTab === 'history' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        📋 History ({prescriptions.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('search')}
                        className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${activeTab === 'search' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        🔍 Search Medications
                    </button>
                    <button
                        onClick={() => setActiveTab('profile')}
                        className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${activeTab === 'profile' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
                    >
                        👤 Profile
                    </button>
                </div>

                {/* ============ HISTORY TAB ============ */}
                {activeTab === 'history' && (
                    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                        {prescriptions.length === 0 ? (
                            <div className="text-center py-16 text-gray-500">
                                <div className="text-4xl mb-3">📭</div>
                                <p>No prescriptions found.</p>
                                <Link to="/upload" className="text-blue-600 hover:underline mt-1 inline-block font-medium">Upload your first prescription →</Link>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Disease</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Medications</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Image</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {prescriptions.map((prescription) => {
                                            let medications = [];
                                            try {
                                                medications = prescription.medications ? JSON.parse(prescription.medications) : [];
                                            } catch (e) {
                                                medications = [];
                                            }

                                            const hasImage = Boolean(prescription.imageData);

                                            return (
                                                <tr key={prescription.id} className="hover:bg-gray-50 transition-colors">
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                        {new Date(prescription.createdAt).toLocaleDateString()}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">
                                                        {prescription.diseaseName || 'Unknown'}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="flex flex-wrap gap-1">
                                                            {medications.map((med, idx) => (
                                                                <MedicationTag key={idx} med={med} />
                                                            ))}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(prescription.status)}`}>
                                                            {prescription.status}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        {hasImage ? (
                                                            <button
                                                                onClick={() => viewImage(prescription)}
                                                                className="text-blue-600 hover:text-blue-800 text-sm font-medium hover:underline inline-flex items-center gap-1"
                                                            >
                                                                🖼️ View
                                                            </button>
                                                        ) : (
                                                            <span className="text-gray-400 text-sm">No image</span>
                                                        )}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        <button
                                                            onClick={() => setSelectedPrescription(
                                                                selectedPrescription?.id === prescription.id ? null : prescription
                                                            )}
                                                            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                                                        >
                                                            {selectedPrescription?.id === prescription.id ? 'Hide' : 'Details'}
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
                )}

                {/* Selected Prescription Details */}
                {selectedPrescription && (
                    <div className="mt-6 bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
                        <div className="flex justify-between items-start mb-4">
                            <h3 className="text-lg font-bold text-gray-800">📋 Prescription Details</h3>
                            <button
                                onClick={() => setSelectedPrescription(null)}
                                className="text-gray-400 hover:text-gray-600 text-sm transition-colors"
                            >
                                ✕ Close
                            </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1 text-sm">
                                <p><span className="font-medium">ID:</span> {selectedPrescription.id}</p>
                                <p><span className="font-medium">Disease:</span> {selectedPrescription.diseaseName}</p>
                                <p><span className="font-medium">Diagnosis:</span> {selectedPrescription.diagnosis || 'N/A'}</p>
                                <p><span className="font-medium">Status:</span> {selectedPrescription.status}</p>
                                <p><span className="font-medium">Date:</span> {new Date(selectedPrescription.createdAt).toLocaleString()}</p>
                            </div>
                            <div className="text-sm">
                                <p className="font-medium mb-1">Medications:</p>
                                <ul className="list-disc list-inside ml-2 space-y-0.5">
                                    {(() => {
                                        let meds = [];
                                        try {
                                            meds = JSON.parse(selectedPrescription.medications || '[]');
                                        } catch (e) {
                                            meds = [];
                                        }
                                        return meds.map((med, idx) => (
                                            <li key={idx}>{med.name} - {med.dosage} ({med.frequency})</li>
                                        ));
                                    })()}
                                </ul>
                            </div>
                        </div>
                        {selectedPrescription.imageData ? (
                            <div className="mt-4">
                                <p className="font-medium text-sm mb-2">Prescription Image:</p>
                                <div className="relative inline-block">
                                    <img
                                        src={`data:image/jpeg;base64,${selectedPrescription.imageData}`}
                                        alt="Prescription"
                                        className="max-h-64 rounded-lg border border-gray-200 cursor-pointer hover:opacity-90 transition-opacity"
                                        onClick={() => viewImage(selectedPrescription)}
                                    />
                                    <button
                                        onClick={() => viewImage(selectedPrescription)}
                                        className="absolute bottom-2 right-2 bg-blue-600 hover:bg-blue-700 text-white text-xs px-2 py-1 rounded-lg shadow-md transition-colors"
                                    >
                                        🔍 Full Screen
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="mt-4 text-sm text-gray-400">No prescription image uploaded.</div>
                        )}
                    </div>
                )}

                {/* ============ SEARCH TAB ============ */}
                {activeTab === 'search' && (
                    <div className="bg-white rounded-2xl shadow-lg p-6">
                        <h3 className="text-lg font-semibold text-gray-800 mb-4">🔍 Verify Medication</h3>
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
                                disabled={searchingMed}
                                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium disabled:bg-gray-400 transition-colors inline-flex items-center gap-2"
                            >
                                {searchingMed && (
                                    <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                )}
                                {searchingMed ? 'Searching...' : 'Verify'}
                            </button>
                        </div>

                        {medResult && medResult.exists && (
                            <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                                <p className="font-semibold text-green-800 text-lg">✅ {medResult.medication.brandName}</p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2 text-sm">
                                    <p><span className="font-medium">Generic:</span> {medResult.medication.genericName || 'N/A'}</p>
                                    <p><span className="font-medium">Strength:</span> {medResult.medication.strength || 'N/A'}</p>
                                    <p><span className="font-medium">Manufacturer:</span> {medResult.medication.manufacturer || 'N/A'}</p>
                                    <p><span className="font-medium">Type:</span> {medResult.medication.type || 'N/A'}</p>
                                    <p><span className="font-medium">Dosage Form:</span> {medResult.medication.dosageForm || 'N/A'}</p>
                                    {medResult.medication.unitPrice && (
                                        <p className="text-green-600 font-bold col-span-2">
                                            💰 Price: {medResult.medication.unitPrice}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* ============ PROFILE TAB ============ */}
                {activeTab === 'profile' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-1">
                            <div className="bg-white rounded-2xl shadow-lg p-6">
                                <div className="text-center">
                                    <div className="w-24 h-24 rounded-full bg-blue-100 flex items-center justify-center mx-auto">
                                        <span className="text-4xl font-bold text-blue-600">
                                            {user?.firstName?.[0]}{user?.lastName?.[0]}
                                        </span>
                                    </div>
                                    <h3 className="mt-4 text-xl font-bold text-gray-800">
                                        {user?.firstName} {user?.lastName}
                                    </h3>
                                    <p className="text-gray-500 text-sm">{user?.email}</p>
                                    <p className="text-gray-500 text-sm">Role: {user?.role}</p>
                                    <p className="text-gray-500 text-sm">Total Prescriptions: {prescriptions.length}</p>
                                    <div className="mt-4 pt-4 border-t border-gray-200">
                                        <p className="text-sm text-gray-600">
                                            <span className="font-medium">Member since:</span> {new Date().toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="lg:col-span-2">
                            <div className="bg-white rounded-2xl shadow-lg p-6">
                                <h3 className="text-lg font-bold text-gray-800 mb-4">🔍 Recent Medication Searches</h3>
                                {recentSearches.length === 0 ? (
                                    <p className="text-gray-500">No recent searches. Start verifying medications!</p>
                                ) : (
                                    <div className="space-y-3">
                                        {recentSearches.map((search, idx) => (
                                            <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                                                <div>
                                                    <span className="font-medium text-gray-800">{search.name}</span>
                                                    <span className={`ml-2 px-2 py-0.5 rounded text-xs ${search.found ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                                        {search.found ? '✅ Found' : '❌ Not Found'}
                                                    </span>
                                                    {search.found && search.medication && search.medication.unitPrice && (
                                                        <span className="ml-2 text-xs text-green-600 font-medium">{search.medication.unitPrice}</span>
                                                    )}
                                                </div>
                                                <span className="text-xs text-gray-400">{new Date(search.timestamp).toLocaleDateString()}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default PatientDashboard;