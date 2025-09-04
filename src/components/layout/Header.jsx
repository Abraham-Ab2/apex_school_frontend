import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { usePWA } from '../../context/PWAContext';
import { ROUTES } from '../../routes/routeConfig';

const Header = ({ onSidebarToggle }) => {
  const { logout, user } = useAuth();
  const { isOnline, pendingOperations } = usePWA();
  const [loading, setLoading] = useState(false);
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [showSettingsDropdown, setShowSettingsDropdown] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const navigate = useNavigate();
  const settingsRef = useRef(null);
  const hoverTimeoutRef = useRef(null);

  // Update current date and time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Handle clicks outside settings dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target)) {
        setShowSettingsDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Initialize theme: default to light unless user explicitly stored 'dark'
  useEffect(() => {
    let storedTheme = localStorage.getItem('theme');
    if (!storedTheme) {
      // Persist explicit light default so subsequent loads are consistent
      localStorage.setItem('theme', 'light');
      storedTheme = 'light';
    }
    const darkMode = storedTheme === 'dark';
    setIsDarkMode(darkMode);
    document.documentElement.classList.toggle('dark', darkMode);
  }, []);

  // Keep document class in sync if isDarkMode changes elsewhere
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
  }, [isDarkMode]);

  const handleLogout = async () => {
    try {
      setLoading(true);
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setLoading(false);
    }
  };

  // Navigate to the currently authenticated user's profile detail page
  const goToMyProfile = () => {
    // Prefer explicit profile id if available
    const profileId =
      user?.profile?.id ||
      user?.profile_id ||
      user?.profile?.profile_id ||
      null;

    if (profileId) {
      navigate(`/users/detail/${profileId}`);
    } else {
      // Fallback: no profile created yet – route to users list (could be adjusted to a create profile page later)
      navigate('/users');
    }
  };

  // Explicitly set a theme ("light" | "dark")
  const setTheme = (mode) => {
    if (!['light', 'dark'].includes(mode)) return;
    setIsDarkMode(mode === 'dark');
    localStorage.setItem('theme', mode);
    document.documentElement.classList.toggle('dark', mode === 'dark');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    // Implement search functionality here
    console.log('Searching for:', searchQuery);
  };

  const formatDateTime = (date) => {
    return {
      date: date.toLocaleDateString('en-US', { 
        weekday: 'short', 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
      }),
      time: date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit' 
      })
    };
  };

  const { date, time } = formatDateTime(currentDateTime);

  // Handle settings dropdown hover
  const handleSettingsMouseEnter = () => {
    if (window.innerWidth >= 1024) {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
      setShowSettingsDropdown(true);
    }
  };

  const handleSettingsMouseLeave = () => {
    if (window.innerWidth >= 1024) {
      hoverTimeoutRef.current = setTimeout(() => {
        setShowSettingsDropdown(false);
      }, 150); // Small delay to allow cursor movement to dropdown
    }
  };

  return (
  <header className="relative z-[600] bg-gradient-to-r from-primary-600 via-primary-600 to-secondary-600 dark:from-primary-800 dark:via-primary-800 dark:to-secondary-700 shadow-lg border-b border-primary-700/40 dark:border-primary-900/40 flex-shrink-0 w-full backdrop-blur-sm">
      <div className="w-full px-2 2xs:px-3 sm:px-4">
  <div className="flex items-center justify-between h-14 2xs:h-14 sm:h-16 min-w-0">
          {/* Left Section: Logo/Title with Sidebar Toggle */}
          <div className="flex items-center gap-x-2 sm:gap-x-3 min-w-0">
            {/* Sidebar Toggle Button */}
            <button
              onClick={onSidebarToggle}
              className="lg:hidden p-2 rounded-lg bg-white/10 dark:bg-primary-900/30 border border-white/10 dark:border-primary-700/60 text-white hover:bg-primary-500/20 dark:hover:bg-primary-800/50 transition-colors shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
              aria-label="Toggle sidebar"
            >
              <svg className="w-5 h-5 text-white drop-shadow-sm" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            {/* Branding (moved from Sidebar header) */}
            <div className="flex items-center gap-x-2 sm:gap-x-3 min-w-0">
              <div className="hidden sm:flex p-1 rounded-lg items-center justify-center sm:bg-transparent lg:bg-primary-500 lg:shadow-inner">
                <img 
                  src={`${import.meta.env.BASE_URL}logo.png`} 
                  alt="POS Logo" 
                  className="w-8 sm:w-10 object-contain"
                />
              </div>
              <h1 className="text-base 2xs:text-lg font-bold text-white dark:text-neutral-100 min-w-0 drop-shadow-sm">
                <span className="sm:hidden block max-w-[110px] 2xs:max-w-[130px] xs:max-w-[150px] truncate whitespace-nowrap text-ellipsis leading-tight text-sm 2xs:text-base font-brand font-semibold tracking-wide">Apex School</span>
                <span className="hidden sm:inline leading-tight">
                  <span className="font-brand font-semibold text-white dark:text-primary-200 tracking-tight">Exalt</span>
                  <span className="mx-1 text-neutral-500 dark:text-neutral-400 font-sans">•</span>
                  <span className="font-display font-light tracking-wide text-blue-100/90 dark:text-neutral-200 italic">Christ Churches</span>
                </span>
              </h1>
            </div>
          </div>

          {/* Center Section: Search Bar */}
          <div className="flex-1 max-w-md mx-2 sm:mx-4 hidden md:block">
            <form onSubmit={handleSearch} className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-primary-700/60 rounded-lg bg-white dark:bg-primary-900/30 text-gray-900 dark:text-primary-100 placeholder-gray-500 dark:placeholder-primary-300/60 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent backdrop-blur-sm"
              />
            </form>
          </div>

          {/* (User info moved to Sidebar header) */}
          
          {/* Right Section: DateTime, Notifications, Messages, Settings */}
          <div className="flex items-center gap-x-2 2xs:gap-x-3 sm:gap-x-4 flex-shrink-0">
            {/* Current Date and Time */}
            <div className="hidden lg:flex flex-col items-end text-sm">
              <span className="text-white/95 dark:text-neutral-100 font-medium">{date}</span>
              <span className="text-blue-200 dark:text-primary-300/80">{time}</span>
            </div>

            {/* Online/Offline Status Indicator */}
            <div 
              className={`flex items-center justify-center w-8 h-8 2xs:w-9 2xs:h-9 md:w-10 md:h-10 rounded-full text-xs 2xs:text-sm font-medium cursor-help transition-all duration-200 ${
                isOnline 
                  ? pendingOperations > 0 
                    ? 'bg-accent-100 text-accent-800 hover:bg-accent-200' 
                    : 'bg-primary-100 text-primary-800 hover:bg-primary-200'
                  : 'bg-red-100 text-red-800 hover:bg-red-200'
              }`}
              title={
                isOnline 
                  ? pendingOperations > 0 
                    ? `Online - ${pendingOperations} operations pending sync` 
                    : 'Online - All data synchronized'
                  : 'Offline - Changes will sync when connection is restored'
              }
            >
              <div className="flex-shrink-0">
                {isOnline ? (
                  pendingOperations > 0 ? (
                    <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
                    </svg>
                  )
                ) : (
                  <div className="relative">
                    <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
                    </svg>
                    <svg className="w-4 h-4 sm:w-5 sm:h-5 absolute top-0 left-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                )}
              </div>
            </div>

            {/* Notification Icon */}
            <button className="relative p-1 rounded-xl transition-colors group bg-white/10 dark:bg-white/5 backdrop-blur-sm border border-white/10 hover:bg-white/20 dark:hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-accent-400/50 focus:ring-offset-2 focus:ring-offset-transparent" aria-label="Notifications">
              <svg className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-white/90 group-hover:text-white dark:text-primary-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {/* Notification Badge */}
              <span className="absolute -top-1 -right-1 inline-flex items-center justify-center h-4 min-w-4 px-1 text-[10px] font-bold leading-none text-primary-900 bg-accent-300/90 ring-1 ring-accent-400/60 group-hover:bg-accent-400 dark:text-neutral-900 dark:bg-accent-400 dark:group-hover:bg-accent-300 rounded-full shadow-sm">3</span>
            </button>

            {/* Messages Icon */}
            <button className="relative p-1 rounded-xl transition-colors group hidden sm:block bg-white/10 dark:bg-white/5 backdrop-blur-sm border border-white/10 hover:bg-white/20 dark:hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-accent-400/50 focus:ring-offset-2 focus:ring-offset-transparent" aria-label="Messages">
              <svg className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-white/90 group-hover:text-white dark:text-primary-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              {/* Message Badge */}
              <span className="absolute -top-1 -right-1 inline-flex items-center justify-center h-4 min-w-4 px-1 text-[10px] font-bold leading-none text-primary-900 bg-accent-300/90 ring-1 ring-accent-400/60 group-hover:bg-accent-400 dark:text-neutral-900 dark:bg-accent-400 dark:group-hover:bg-accent-300 rounded-full shadow-sm">5</span>
            </button>

            {/* Settings Dropdown */}
            <div 
              className="relative" 
              ref={settingsRef}
              onMouseEnter={handleSettingsMouseEnter}
              onMouseLeave={handleSettingsMouseLeave}
            >
              <button 
                onClick={() => setShowSettingsDropdown(!showSettingsDropdown)}
                className="flex items-center gap-x-2 p-2 rounded-xl transition-colors bg-white/10 dark:bg-white/5 backdrop-blur-sm border border-white/10 hover:bg-white/20 dark:hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-accent-400/50 focus:ring-offset-2 focus:ring-offset-transparent"
                aria-label="Settings"
              >
                <svg className="w-6 h-6 sm:w-7 sm:h-7 text-white/90 group-hover:text-white dark:text-primary-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>

              {/* Settings Dropdown Menu */}
              {showSettingsDropdown && (
                <div 
                  className="absolute right-0 mt-2 w-48 bg-white/95 dark:bg-primary-900/80 rounded-lg shadow-xl border border-gray-200 dark:border-primary-800/60 backdrop-blur-sm z-[1200]"
                  onMouseEnter={handleSettingsMouseEnter}
                  onMouseLeave={handleSettingsMouseLeave}
                >
                  <div className="py-1">
                    <button 
                      onClick={() => {
                        setShowSettingsDropdown(false);
                        goToMyProfile();
                      }}
                      className="flex items-center w-full px-4 py-2 text-sm text-neutral-700 dark:text-primary-200 bg-transparent dark:bg-transparent hover:bg-primary-50 dark:hover:bg-primary-800/60 focus:outline-none focus:ring-2 focus:ring-accent-400/40"
                    >
                      <svg className="w-4 h-4 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      Profile
                    </button>
                    
                    <button 
                      onClick={() => {
                        setShowSettingsDropdown(false);
                        setTheme(isDarkMode ? 'light' : 'dark');
                      }}
                      className="flex items-center w-full px-4 py-2 text-sm text-neutral-700 dark:text-primary-200 bg-transparent dark:bg-transparent hover:bg-primary-50 dark:hover:bg-primary-800/60 focus:outline-none focus:ring-2 focus:ring-accent-400/40"
                    >
                      {isDarkMode ? (
                        <svg className="w-4 h-4 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                        </svg>
                      )}
                      {isDarkMode ? 'Light Mode' : 'Dark Mode'}
                    </button>
                    
                    <button 
                      onClick={() => {
                        setShowSettingsDropdown(false);
                        navigate(ROUTES.CHANGE_PASSWORD);
                      }}
                      className="flex items-center w-full px-4 py-2 text-sm text-neutral-700 dark:text-primary-200 bg-transparent dark:bg-transparent hover:bg-primary-50 dark:hover:bg-primary-800/60 focus:outline-none focus:ring-2 focus:ring-accent-400/40"
                    >
                      <svg className="w-4 h-4 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                      </svg>
                      Change Password
                    </button>
                    
                    <hr className="my-1 border-gray-200 dark:border-primary-800/60" />
                    
                    <button 
                      onClick={() => {
                        setShowSettingsDropdown(false);
                        handleLogout();
                      }}
                      disabled={loading}
                      className="flex items-center w-full px-4 py-2 text-sm text-red-600 dark:text-red-400 bg-transparent dark:bg-transparent hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50"
                    >
                      {loading ? (
                        <svg className="animate-spin w-4 h-4 mr-3" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                      ) : (
                        <svg className="w-4 h-4 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                      )}
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
