import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import keycloak from '../keycloak';

function Login() {
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        // Check if we came from logout
        const urlParams = new URLSearchParams(window.location.search);
        const logout = urlParams.get('logout');

        if (logout === 'true') {
            // Clear everything and show login page
            localStorage.clear();
            sessionStorage.clear();
            setLoading(false);
            // Remove the logout parameter from URL
            window.history.replaceState({}, document.title, '/login');
            return;
        }

        // Initialize Keycloak - THIS WILL SHOW THE LOGIN PAGE
        keycloak.init({
            onLoad: 'login-required',  // Changed from 'check-sso' to 'login-required'
            checkLoginIframe: false,
        })
            .then((authenticated) => {
                if (authenticated) {
                    const roles = keycloak.tokenParsed?.realm_access?.roles || [];
                    const userRole = roles.find(r =>
                        r === 'admin' || r === 'doctor' || r === 'pharmacist' || r === 'patient'
                    ) || 'patient';

                    const user = {
                        id: keycloak.subject,
                        email: keycloak.tokenParsed?.email || keycloak.tokenParsed?.preferred_username,
                        firstName: keycloak.tokenParsed?.given_name || '',
                        lastName: keycloak.tokenParsed?.family_name || '',
                        role: userRole,
                    };

                    localStorage.setItem('token', keycloak.token);
                    localStorage.setItem('user', JSON.stringify(user));

                    if (userRole === 'admin') {
                        navigate('/admin');
                    } else if (userRole === 'doctor') {
                        navigate('/doctor');
                    } else if (userRole === 'patient') {
                        navigate('/patient')

                    } else if (userRole === 'pharmacist') {
                        navigate('/pharmacist');
                    } else {
                        navigate('/dashboard');
                    }
                } else {
                    setLoading(false);
                }
            })
            .catch((error) => {
                console.error('Keycloak init error:', error);
                setLoading(false);
            });
    }, [navigate]);

    const handleKeycloakLogin = () => {
        keycloak.login();
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-lg">
                <div className="text-center">
                    <h2 className="text-3xl font-extrabold text-gray-900">
                        💊 Prescription App
                    </h2>
                    <p className="mt-2 text-sm text-gray-600">
                        Sign in to your account
                    </p>
                </div>

                <div className="mt-8">
                    <button
                        onClick={handleKeycloakLogin}
                        className="w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                    >
                        Sign in with Keycloak
                    </button>
                </div>

                <div className="mt-4 text-center text-sm">
                    <span className="text-gray-600">Don't have an account? </span>
                    <Link to="/register" className="font-medium text-blue-600 hover:text-blue-500">
                        Register here
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default Login;