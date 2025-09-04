import { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useChangePassword } from '../hooks/useAuthQueries';
import MainLayout from '../components/layout/MainLayout.jsx';
import { useAuth } from '../hooks/useAuth';

/**
 * ChangePassword page for authenticated users (accessed from settings dropdown)
 */
const ChangePassword = () => {
  const navigate = useNavigate();
  const changePasswordMutation = useChangePassword();
  const { logout } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    old_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [overlayLoading, setOverlayLoading] = useState(false);
  const [overlayMessage, setOverlayMessage] = useState('Updating password...');
  const getUsername = () => {
    try {
      const storedUser = localStorage.getItem('user');
      if (!storedUser) return '';
      const parsed = JSON.parse(storedUser);
      return parsed?.username || parsed?.user?.username || '';
    } catch {
      return '';
    }
  };

  // Password policy (mirror typical Django validators + custom hints)
  const passwordChecks = useMemo(() => {
    const pw = formData.new_password;
    return [
      { id: 'length', label: 'At least 8 characters', pass: pw.length >= 8 },
      { id: 'upper', label: 'Contains uppercase letter', pass: /[A-Z]/.test(pw) },
      { id: 'lower', label: 'Contains lowercase letter', pass: /[a-z]/.test(pw) },
      { id: 'digit', label: 'Contains a number', pass: /\d/.test(pw) },
      { id: 'symbol', label: 'Contains a symbol (!@#$%^&*)', pass: /[!@#$%^&*(),.?":{}|<>_+\-=]/.test(pw) },
      { id: 'different', label: 'Different from current password', pass: formData.old_password && pw && pw !== formData.old_password }
    ];
  }, [formData.new_password, formData.old_password]);

  const strength = useMemo(() => {
    const passed = passwordChecks.filter(c => c.pass).length;
    if (!formData.new_password) return { label: 'Enter a password', color: 'text-gray-400' };
    if (passed <= 2) return { label: 'Weak', color: 'text-red-500' };
    if (passed <= 4) return { label: 'Fair', color: 'text-yellow-500' };
    if (passed === passwordChecks.length) return { label: 'Strong', color: 'text-green-600' };
    return { label: 'Good', color: 'text-blue-600' };
  }, [passwordChecks, formData.new_password]);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }, []);

  const validate = () => {
    if (!formData.old_password || !formData.new_password || !formData.confirm_password) {
      return 'All fields are required';
    }
  // Enforce minimal subset; backend will enforce further if stricter
  if (formData.new_password.length < 8) return 'New password must be at least 8 characters';
    if (formData.new_password !== formData.confirm_password) {
      return 'New passwords do not match';
    }
    if (formData.old_password === formData.new_password) {
      return 'New password must be different from old password';
    }
    return null;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    // Show page overlay while processing
    setOverlayMessage('Updating password...');
    setOverlayLoading(true);

    changePasswordMutation.mutate(
      {
        old_password: formData.old_password,
        new_password: formData.new_password,
        confirm_password: formData.confirm_password,
      },
      {
        onSuccess: async () => {
          // Optional local reset
          setFormData({ old_password: '', new_password: '', confirm_password: '' });

          // Prepare login page modal context
          const username = getUsername();
          sessionStorage.setItem('pwdChanged', 'true');
          if (username) sessionStorage.setItem('pwdChangedUsername', username);

          // Use rotated token to perform a clean logout server-side
          try {
            setOverlayMessage('Signing you out...');
            // Use context logout to clear state and call backend logout
            await logout();
          } catch {
            // Even if logout fails, proceed to login
          }

          // Redirect to login to show the modal prompt
          navigate('/');
        },
        onError: (err) => {
          setOverlayLoading(false);
          setError(
            err.response?.data?.detail ||
            err.response?.data?.error ||
            err.response?.data?.old_password?.[0] ||
            err.response?.data?.new_password?.[0] ||
            err.response?.data?.confirm_password?.[0] ||
            (err.response?.status === 429 ? 'Too many attempts. Please wait and try again.' : 'Failed to change password')
          );
        }
      }
    );
  };

  return (
    <MainLayout title="Change Password">
      <div className="w-full max-w-2xl mx-auto">
        <div className="bg-white dark:bg-neutral-900 rounded-xl shadow-md border border-neutral-200 dark:border-neutral-700/60 overflow-hidden">
          <div className="px-6 pt-6 pb-4 border-b border-neutral-200 dark:border-neutral-700/60 bg-gradient-to-r from-primary-50 via-secondary-50 to-accent-50 dark:from-neutral-800 dark:via-neutral-800 dark:to-neutral-800">
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 rounded-xl bg-primary-600/90 dark:bg-primary-500 flex items-center justify-center shadow-inner">
                <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 11c.5304 0 1.0391-.2107 1.4142-.5858C13.7893 10.0391 14 9.5304 14 9c0-1.1046-.8954-2-2-2s-2 .8954-2 2c0 .5304.2107 1.0391.5858 1.4142C10.9609 10.7893 11.4696 11 12 11zm0 0v2m-6 4v-2a6 6 0 1112 0v2m-9 0h6" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">Change Password</h1>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">Update your credentials to keep your account secure</p>
              </div>
            </div>
          </div>
    <form onSubmit={handleSubmit} className="space-y-6 p-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">Current Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="old_password"
                  value={formData.old_password}
                  onChange={handleChange}
                  required
                  className="w-full pl-4 pr-12 py-3 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 bg-white dark:bg-neutral-800 focus:outline-none focus:border-primary-500 dark:focus:border-primary-400 focus:ring-2 focus:ring-primary-500/30 dark:focus:ring-primary-400/30 transition-all duration-150 text-base"
                  placeholder="Enter current password"
                  autoComplete="current-password"
      disabled={overlayLoading || changePasswordMutation.isLoading}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 px-4 flex items-center text-white dark:text-white hover:text-neutral-200 dark:hover:text-neutral-300 transition-colors">
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-5.523 0-10-4-10-7 0-1.038.64-2.5 2.046-3.905M6.29 6.291A9.956 9.956 0 0112 5c5.523 0 10 4 10 7 0 1.045-.665 2.538-2.091 3.955M15 12a3 3 0 00-3-3m0 0a3 3 0 013 3m-3-3L3 21m6-9a3 3 0 003 3m0 0a3 3 0 01-3-3m3 3l6 6" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

    <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">New Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="new_password"
                  value={formData.new_password}
                  onChange={handleChange}
                  required
      className="w-full pl-4 pr-12 py-3 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 bg-white dark:bg-neutral-800 focus:outline-none focus:border-primary-500 dark:focus:border-primary-400 focus:ring-2 focus:ring-primary-500/30 dark:focus:ring-primary-400/30 transition-all duration-150 text-base"
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  disabled={overlayLoading || changePasswordMutation.isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 px-4 flex items-center text-white dark:text-white hover:text-neutral-200 dark:hover:text-neutral-300 transition-colors"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-5.523 0-10-4-10-7 0-1.038.64-2.5 2.046-3.905M6.29 6.291A9.956 9.956 0 0112 5c5.523 0 10 4 10 7 0 1.045-.665 2.538-2.091 3.955M15 12a3 3 0 00-3-3m0 0a3 3 0 013 3m-3-3L3 21m6-9a3 3 0 003 3m0 0a3 3 0 01-3-3m3 3l6 6" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
              {/* Strength Indicator */}
              <div className="mt-2 flex items-center text-xs font-medium space-x-2">
                <span className={`px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-700 border border-neutral-200 dark:border-neutral-600 ${strength.color}`}>{strength.label}</span>
                <div className="flex space-x-1">
                  {passwordChecks.slice(0,5).map((c, idx) => (
                    <span key={c.id} className={`h-1.5 w-6 rounded-full transition-colors ${c.pass ? (idx < 2 ? 'bg-red-500' : idx < 4 ? 'bg-yellow-400' : 'bg-green-500') : 'bg-gray-300 dark:bg-gray-600'}`}></span>
                  ))}
                </div>
              </div>
              {/* Checklist */}
              <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-neutral-600 dark:text-neutral-400">
                {passwordChecks.map(check => (
                  <li key={check.id} className="flex items-center space-x-1">
                    {check.pass ? (
                      <svg className="w-3.5 h-3.5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7"/></svg>
                    ) : (
                      <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"/></svg>
                    )}
                    <span className={check.pass ? 'line-through text-green-600 dark:text-green-400' : ''}>{check.label}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">Confirm New Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="confirm_password"
                  value={formData.confirm_password}
                  onChange={handleChange}
                  required
                  className="w-full pl-4 pr-12 py-3 border border-neutral-300 dark:border-neutral-600 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 bg-white dark:bg-neutral-800 focus:outline-none focus:border-primary-500 dark:focus:border-primary-400 focus:ring-2 focus:ring-primary-500/30 dark:focus:ring-primary-400/30 transition-all duration-150 text-base"
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                  disabled={overlayLoading || changePasswordMutation.isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 px-4 flex items-center text-white dark:text-white hover:text-neutral-200 dark:hover:text-neutral-300 transition-colors"
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-5.523 0-10-4-10-7 0-1.038.64-2.5 2.046-3.905M6.29 6.291A9.956 9.956 0 0112 5c5.523 0 10 4 10 7 0 1.045-.665 2.538-2.091 3.955M15 12a3 3 0 00-3-3m0 0a3 3 0 013 3m-3-3L3 21m6-9a3 3 0 003 3m0 0a3 3 0 01-3-3m3 3l6 6" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 dark:bg-red-900/40 border border-red-300/70 dark:border-red-700 text-red-700 dark:text-red-300 px-4 py-3 rounded-lg text-sm font-medium">
                {error}
              </div>
            )}
            {success && null}

            <div className="pt-2">
              <button
                type="submit"
                disabled={overlayLoading || changePasswordMutation.isLoading}
                className="w-full relative overflow-hidden bg-gradient-to-r from-primary-600 to-secondary-500 hover:from-primary-700 hover:to-secondary-600 dark:from-primary-500 dark:to-secondary-400 dark:hover:from-primary-600 dark:hover:to-secondary-500 text-white font-semibold py-3.5 px-6 rounded-lg shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-primary-500/40 dark:focus:ring-primary-400/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 text-sm sm:text-base group"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                <div className="relative flex items-center justify-center">
                  {overlayLoading || changePasswordMutation.isLoading ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Updating Password...
                    </>
                  ) : (
                    <>Update Password</>
                  )}
                </div>
              </button>
            </div>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="text-white dark:text-white hover:text-neutral-200 dark:hover:text-neutral-300 font-medium text-xs sm:text-sm transition-colors duration-150 flex items-center justify-center w-full"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Back
              </button>
            </div>
          </form>
        </div>
      </div>

      {overlayLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/40">
          <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-neutral-800 text-white shadow-xl ring-1 ring-black/10">
            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0c-4.418 0-8 3.582-8 8h0z"></path>
            </svg>
            <span className="text-sm font-medium">{overlayMessage}</span>
          </div>
        </div>
      )}

    </MainLayout>
  );
};

export default ChangePassword;
