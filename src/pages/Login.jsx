import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import SuspendedUserModal from '../components/ui/SuspendedUserModal.jsx';
import SuccessModal from '../components/ui/SuccessModal.jsx';

const Login = () => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuspendedModal, setShowSuspendedModal] = useState(false);
  const [suspendedMessage, setSuspendedMessage] = useState('');
  const [showPwdChangedModal, setShowPwdChangedModal] = useState(false);
  const [pwdChangedMessage, setPwdChangedMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false); // toggle visibility
  // Local consecutive failed-attempts tracking
  const ATTEMPT_LIMIT = 5;
  const [attempts, setAttempts] = useState(0);
  const navigate = useNavigate();
  const { login } = useAuth();
  const location = useLocation();
  const passwordInputRef = useRef(null);

  // Ensure light theme is the default on login page (Header not mounted yet)
  useEffect(() => {
    let storedTheme = localStorage.getItem('theme');
    if (!storedTheme) {
      localStorage.setItem('theme', 'light');
      storedTheme = 'light';
    }
    // Apply class only if explicitly dark
    const isDark = storedTheme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
  }, []);

  // Check for account suspended message on component mount
  useEffect(() => {
    const accountSuspended = sessionStorage.getItem('accountSuspended');
    if (accountSuspended === 'true') {
      const storedMsg = sessionStorage.getItem('accountSuspendedMessage');
      setSuspendedMessage(storedMsg || 'Your account has been suspended while you were logged in. Please contact the administrator for assistance.');
      setShowSuspendedModal(true);
    }
    // Initialize attempts counter from session storage
    const storedAttempts = parseInt(sessionStorage.getItem('loginAttempts') || '0', 10);
    if (!Number.isNaN(storedAttempts)) {
      setAttempts(storedAttempts);
    }

    // Check for password changed flow indicator
    const pwdChanged = sessionStorage.getItem('pwdChanged');
    if (pwdChanged === 'true') {
      const storedUser = sessionStorage.getItem('pwdChangedUsername') || '';
      setFormData(prev => ({ ...prev, username: storedUser }));
      setPwdChangedMessage('Your password was changed successfully. Please sign in again with your username and the new password.');
      setShowPwdChangedModal(true);
      // Focus password for convenience
      setTimeout(() => {
        passwordInputRef.current?.focus();
      }, 0);
    }
  }, []);

  const handleClosePwdChangedModal = () => {
    setShowPwdChangedModal(false);
    setPwdChangedMessage('');
    sessionStorage.removeItem('pwdChanged');
    sessionStorage.removeItem('pwdChangedUsername');
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleCloseSuspendedModal = () => {
    setShowSuspendedModal(false);
    setSuspendedMessage('');
    // Clear suspension indicators only when user acknowledges
    sessionStorage.removeItem('accountSuspended');
    sessionStorage.removeItem('accountSuspendedMessage');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(formData.username, formData.password);
      
      // If login was initiated with a force change hint, send user to change-password
      const params = new URLSearchParams(location.search);
      const forceChange = params.get('forceChange');
      if (forceChange === 'true') {
        navigate('/change-password');
      } else {
        // Navigation will happen automatically due to AuthContext state change
        navigate('/dashboard');
      }
      // Reset attempts on success
      setAttempts(0);
      sessionStorage.removeItem('loginAttempts');
    } catch (err) {
      // Check if the error is due to account suspension
      if (err.response?.status === 403 && err.response?.data?.status === 'suspended') {
        setSuspendedMessage(err.response.data.message || 'Your account has been suspended. Please contact the administrator for assistance.');
        setShowSuspendedModal(true);
        // Clear local attempts since account is suspended
        setAttempts(0);
        sessionStorage.removeItem('loginAttempts');
      } else {
        // Increment local attempts and persist
        const next = attempts + 1;
        setAttempts(next);
        sessionStorage.setItem('loginAttempts', String(next));

        const remaining = Math.max(ATTEMPT_LIMIT - next, 0);
        const baseMsg = (
          err.response?.data?.detail ||
          err.response?.data?.message ||
          // DRF ObtainAuthToken typically returns non_field_errors on invalid creds
          (Array.isArray(err.response?.data?.non_field_errors) ? err.response.data.non_field_errors[0] : undefined) ||
          // Field-specific errors (less common here)
          (Array.isArray(err.response?.data?.username) ? err.response.data.username[0] : undefined) ||
          (Array.isArray(err.response?.data?.password) ? err.response.data.password[0] : undefined) ||
          'Login failed. Please check your credentials.'
        );
        if (remaining > 0) {
          setError(`${baseMsg} (${remaining} attempt${remaining === 1 ? '' : 's'} remaining)`);
        } else {
          // Reached limit locally: show suspend modal hint
          setSuspendedMessage('Too many failed attempts. Your account may be suspended. Please contact the administrator or try again later.');
          setShowSuspendedModal(true);
          setError('');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-screen bg-gradient-to-br from-neutral-50 via-primary-50 to-secondary-100 dark:from-neutral-900 dark:via-neutral-800 dark:to-neutral-900 flex items-center justify-center p-2 sm:p-4 md:p-6 lg:p-8 fixed inset-0 overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-200/30 dark:bg-primary-600/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-secondary-200/30 dark:bg-secondary-600/20 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-accent-200/20 dark:bg-accent-600/10 rounded-full blur-3xl"></div>
      </div>

      <div className="w-full max-w-sm sm:max-w-md md:max-w-lg mx-auto relative z-10 flex flex-col justify-center h-full max-h-screen py-2">
        {/* Header Section */}
        <div className="text-center mb-4 sm:mb-5 flex-shrink-0">
          {/* Logo Container */}
          <div className="mx-auto mb-3 sm:mb-4 relative">
            <div className="w-14 h-14 sm:w-18 sm:h-18 md:w-22 md:h-22 mx-auto bg-primary-600 dark:bg-neutral-800 rounded-xl sm:rounded-2xl shadow-xl flex items-center justify-center border border-neutral-100 dark:border-neutral-700 backdrop-blur-sm p-2">
              <img 
                src={`${import.meta.env.BASE_URL}logo.png`} 
                alt="Apex School System Logo" 
                className="w-full h-full object-contain"
              />
            </div>
            {/* Decorative ring */}
            <div className="absolute inset-0 w-14 h-14 sm:w-18 sm:h-18 md:w-22 md:h-22 mx-auto rounded-xl sm:rounded-2xl border-2 border-secondary-200/50 dark:border-secondary-400/50 animate-pulse"></div>
          </div>
          
          {/* Title */}
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-primary-900 dark:text-neutral-100 mb-1 sm:mb-2">
            Welcome Back
          </h1>
          <p className="text-sm sm:text-base text-primary-700 dark:text-neutral-300 font-medium">
            Sign in to Apex School
          </p>
          <p className="text-xs sm:text-sm text-primary-600 dark:text-neutral-400 mt-1">
            Enter your credentials to access the dashboard
          </p>
        </div>

        {/* Login Form Card */}
        <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl rounded-xl sm:rounded-2xl shadow-2xl border border-white/20 dark:border-gray-700/20 p-4 sm:p-6 md:p-7 flex-shrink-0">
          <form className="space-y-4 sm:space-y-5" onSubmit={handleSubmit}>
            {/* Input Fields Container */}
            <div className="space-y-4">
              {/* Username Input */}
              <div className="group">
                <label htmlFor="username" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 text-left transition-colors group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400">
                  Username
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400 dark:text-gray-500 group-focus-within:text-blue-500 dark:group-focus-within:text-blue-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    required
                    className="w-full pl-12 pr-4 py-3 sm:py-3.5 border-2 border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 bg-white/80 dark:bg-gray-700/80 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 focus:ring-4 focus:ring-blue-500/20 dark:focus:ring-blue-400/20 transition-all duration-200 text-sm sm:text-base font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:border-gray-300 dark:hover:border-gray-500"
                    placeholder="Enter your username"
                    value={formData.username}
                    onChange={handleChange}
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="group">
                <label htmlFor="password" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2 text-left transition-colors group-focus-within:text-blue-600 dark:group-focus-within:text-blue-400">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400 dark:text-gray-500 group-focus-within:text-blue-500 dark:group-focus-within:text-blue-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    ref={passwordInputRef}
                    className="w-full pl-12 pr-12 py-3 sm:py-3.5 border-2 border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 bg-white/80 dark:bg-gray-700/80 focus:outline-none focus:border-blue-500 dark:focus:border-blue-400 focus:ring-4 focus:ring-blue-500/20 dark:focus:ring-blue-400/20 transition-all duration-200 text-sm sm:text-base font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:border-gray-300 dark:hover:border-gray-500"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    disabled={loading}
                  />
                  {/* Password toggle */}
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    className="bg-transparent dark:bg-transparent absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 focus:outline-none"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.956 9.956 0 012.223-3.592M6.228 6.228A9.956 9.956 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411M15 12a3 3 0 00-3-3m0 0a2.99 2.99 0 012.132.868M12 9a2.99 2.99 0 00-2.132.868M3 3l18 18" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50/80 dark:bg-red-900/80 backdrop-blur-sm border-2 border-red-200 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl text-sm font-medium animate-in slide-in-from-top-2 duration-300">
                <div className="flex items-center">
                  <svg className="h-5 w-5 text-red-500 dark:text-red-400 mr-3 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  {error}
                </div>
              </div>
            )}

            {/* Attempts counter */}
            {attempts > 0 && attempts < ATTEMPT_LIMIT && (
              <div className="text-xs text-neutral-600 dark:text-neutral-300 text-center -mt-2">
                Attempts remaining: {ATTEMPT_LIMIT - attempts}
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full relative overflow-hidden bg-gradient-to-r from-primary-600 to-secondary-500 hover:from-primary-700 hover:to-secondary-600 dark:from-primary-500 dark:to-secondary-400 dark:hover:from-primary-600 dark:hover:to-secondary-500 text-white font-bold py-3 sm:py-3.5 px-5 sm:px-6 rounded-xl shadow-lg hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-primary-500/50 dark:focus:ring-secondary-400/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] text-sm sm:text-base group"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative flex items-center justify-center">
                  {loading ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign in to Dashboard
                      <svg className="ml-2 h-5 w-5 transition-transform duration-200 group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                    </>
                  )}
                </div>
              </button>
            </div>

            {/* Forgot Password Link */}
            <div className="text-center pt-3">
              <Link
                to="/forgot-password"
                className="text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-200 font-medium text-sm transition-colors duration-200"
              >
                Forgot your password?
              </Link>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="text-center mt-4 sm:mt-5 flex-shrink-0">
          <div className="flex items-center justify-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            <span className="font-medium">Secure & encrypted management system</span>
          </div>
          <p className="text-xs sm:text-sm text-gray-400 dark:text-gray-500 mt-2">
            Protected by enterprise-grade security
          </p>
        </div>
      </div>

      {/* Suspended User Modal */}
      <SuspendedUserModal
        isOpen={showSuspendedModal}
        onClose={handleCloseSuspendedModal}
        message={suspendedMessage}
      />

      {/* Password Changed Modal */}
      <SuccessModal
        isOpen={showPwdChangedModal}
        onClose={handleClosePwdChangedModal}
        message={pwdChangedMessage}
        title="Password changed"
        type="info"
        autoClose={false}
      />
    </div>
  );
};

export default Login;
