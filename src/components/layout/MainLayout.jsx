import { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { useAccountStatusCheck } from '../../hooks/useAccountStatusCheck';

const MainLayout = ({ children, title = "POS Dashboard" }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Check account status periodically to ensure suspended users are logged out
  useAccountStatusCheck();

  return (
    <div className="h-dvh min-h-dvh w-full bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 flex overflow-hidden fixed inset-0">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 z-[100] bg-primary-600 text-white px-3 py-2 rounded-md text-sm">Skip to content</a>
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <Header
            title={title}
            onSidebarToggle={() => setSidebarOpen(true)}
        />
        {/* Main Content */}
        <main
          id="main-content"
          className="flex-1 overflow-y-auto overflow-x-hidden bg-neutral-50 dark:bg-neutral-800 focus:outline-none outline-none selection:bg-primary-200/60 dark:selection:bg-primary-700/40"
        >
          <div className="w-full mx-auto max-w-screen-2xl px-3 2xs:px-4 xs:px-5 sm:px-6 md:px-8 lg:px-10 xl:px-12 py-4 2xs:py-5 sm:py-6 md:py-7 lg:py-8 xl:py-10 space-y-4 md:space-y-6 lg:space-y-8 pt-[calc(env(safe-area-inset-top)_+_1rem)] pb-[calc(env(safe-area-inset-bottom)_+_1rem)]">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
};

export default MainLayout;
