import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import keycloak from '../keycloak';

function AdminDashboard() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('all');
    const [roleFilter, setRoleFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [approvingIds, setApprovingIds] = useState(new Set());
    const [deletingIds, setDeletingIds] = useState(new Set());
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
            const user = JSON.parse(userData);
            if (user.role !== 'admin') {
                navigate('/dashboard');
                return;
            }
        } catch (e) {
            console.error('Error parsing user data:', e);
            navigate('/login');
            return;
        }

        fetchUsers(token);
    }, []);

    const fetchUsers = async (token) => {
        setLoading(true);
        setError('');
        try {
            const response = await fetch('http://localhost:8081/api/auth/admin/users', {
                headers: {
                    'Authorization': 'Bearer ' + token,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                setUsers(data);
            } else {
                setError('Failed to fetch users');
            }
        } catch (error) {
            setError('Network error');
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (userId) => {
        const token = localStorage.getItem('token');
        setApprovingIds(prev => new Set(prev).add(userId));
        try {
            const response = await fetch(`http://localhost:8081/api/auth/admin/approve/${userId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': 'Bearer ' + token,
                    'Content-Type': 'application/json'
                }
            });
            const data = await response.json();
            if (data.success) {
                setUsers(prev => prev.map(u => u.id === userId ? { ...u, enabled: 'true' } : u));
                await fetchUsers(token);
            } else {
                alert('❌ Failed to approve: ' + data.message);
            }
        } catch (error) {
            console.error('Error approving user:', error);
            alert('❌ Error approving user');
        } finally {
            setApprovingIds(prev => {
                const next = new Set(prev);
                next.delete(userId);
                return next;
            });
        }
    };

    const handleDelete = async (userId, userLabel) => {
        if (!confirm(`Are you sure you want to delete ${userLabel || 'this user'}? This cannot be undone.`)) return;

        const token = localStorage.getItem('token');
        setDeletingIds(prev => new Set(prev).add(userId));
        try {
            const response = await fetch(`http://localhost:8081/api/auth/admin/delete/${userId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': 'Bearer ' + token
                }
            });
            const data = await response.json();
            if (data.success) {
                setUsers(prev => prev.filter(u => u.id !== userId));
                await fetchUsers(token);
            } else {
                alert('❌ Failed to delete: ' + data.message);
            }
        } catch (error) {
            console.error('Error deleting user:', error);
            alert('❌ Error deleting user');
        } finally {
            setDeletingIds(prev => {
                const next = new Set(prev);
                next.delete(userId);
                return next;
            });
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

    const getRoleBadge = (role) => {
        const colors = {
            'patient': 'bg-green-100 text-green-800',
            'doctor': 'bg-blue-100 text-blue-800',
            'pharmacist': 'bg-purple-100 text-purple-800',
            'admin': 'bg-red-100 text-red-800'
        };
        return colors[role] || 'bg-gray-100 text-gray-800';
    };

    const filteredUsers = useMemo(() => {
        let result = users;

        if (activeTab === 'pending') {
            result = result.filter(u => (u.role === 'doctor' || u.role === 'pharmacist') && u.enabled !== 'true');
        }

        if (roleFilter !== 'all') {
            result = result.filter(u => u.role === roleFilter);
        }

        if (search.trim()) {
            const q = search.trim().toLowerCase();
            result = result.filter(u => {
                const name = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
                const email = (u.email || u.username || '').toLowerCase();
                return name.includes(q) || email.includes(q);
            });
        }

        return result;
    }, [users, activeTab, roleFilter, search]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading users...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center bg-red-50 p-8 rounded-xl">
                    <p className="text-red-600 font-semibold">❌ {error}</p>
                    <button
                        onClick={() => {
                            const token = localStorage.getItem('token');
                            fetchUsers(token);
                        }}
                        className="mt-4 bg-blue-500 text-white px-4 py-2 rounded"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    const pendingCount = users.filter(u => (u.role === 'doctor' || u.role === 'pharmacist') && u.enabled !== 'true').length;

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 py-8">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold text-gray-900">👑 Admin Dashboard</h1>
                    <div className="flex gap-3">
                        {/* FIXED: Back to Dashboard button now goes to Patient Dashboard */}
                        <Link to="/patient">
                            <button className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm transition-colors">
                                ← Back to Dashboard
                            </button>
                        </Link>
                        <button
                            onClick={handleLogout}
                            disabled={loggingOut}
                            className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2"
                        >
                            {loggingOut && (
                                <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                            )}
                            {loggingOut ? 'Logging out...' : 'Logout'}
                        </button>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="bg-white rounded-xl shadow p-4 text-center">
                        <p className="text-2xl font-bold text-blue-600">{users.length}</p>
                        <p className="text-sm text-gray-500">Total Users</p>
                    </div>
                    <div className="bg-white rounded-xl shadow p-4 text-center">
                        <p className="text-2xl font-bold text-yellow-600">
                            {users.filter(u => u.role === 'doctor' || u.role === 'pharmacist').length}
                        </p>
                        <p className="text-sm text-gray-500">Doctors & Pharmacists</p>
                    </div>
                    <div className="bg-white rounded-xl shadow p-4 text-center">
                        <p className="text-2xl font-bold text-green-600">
                            {users.filter(u => u.enabled === 'true').length}
                        </p>
                        <p className="text-sm text-gray-500">Active Users</p>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-2 mb-4">
                    <button
                        onClick={() => setActiveTab('all')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                    >
                        All Users ({users.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('pending')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium ${activeTab === 'pending' ? 'bg-yellow-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
                    >
                        Pending ({pendingCount})
                    </button>
                </div>

                {/* Search + Role filter */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by name or email..."
                        className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <select
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                        className="border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                        <option value="all">All Roles</option>
                        <option value="patient">Patient</option>
                        <option value="doctor">Doctor</option>
                        <option value="pharmacist">Pharmacist</option>
                        <option value="admin">Admin</option>
                    </select>
                </div>

                {/* User List */}
                <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                    {filteredUsers.length === 0 ? (
                        <div className="text-center py-12 text-gray-500">
                            {search.trim()
                                ? 'No users match your search'
                                : activeTab === 'pending' ? 'No pending users' : 'No users found'}
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {filteredUsers.map((user) => {
                                        const isApproving = approvingIds.has(user.id);
                                        const isDeleting = deletingIds.has(user.id);
                                        const userLabel = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email || user.username;

                                        return (
                                            <tr key={user.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="font-medium text-gray-900">
                                                        {user.firstName || 'N/A'} {user.lastName || ''}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                    {user.email || user.username || 'N/A'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleBadge(user.role || 'patient')}`}>
                                                        {user.role || 'patient'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${user.enabled === 'true' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                                                        {user.enabled === 'true' ? 'Active' : 'Pending'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap space-x-2">
                                                    {(user.role === 'doctor' || user.role === 'pharmacist') && user.enabled !== 'true' && (
                                                        <button
                                                            onClick={() => handleApprove(user.id)}
                                                            disabled={isApproving || isDeleting}
                                                            className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-xs disabled:bg-gray-400 disabled:cursor-not-allowed inline-flex items-center gap-1"
                                                        >
                                                            {isApproving && (
                                                                <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                                            )}
                                                            {isApproving ? 'Approving...' : 'Approve'}
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => handleDelete(user.id, userLabel)}
                                                        disabled={isApproving || isDeleting}
                                                        className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-xs disabled:bg-gray-400 disabled:cursor-not-allowed inline-flex items-center gap-1"
                                                    >
                                                        {isDeleting && (
                                                            <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                                        )}
                                                        {isDeleting ? 'Deleting...' : 'Delete'}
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
            </div>
        </div>
    );
}

export default AdminDashboard;