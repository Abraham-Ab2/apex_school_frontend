import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FaCheckCircle, FaTimes, FaInfoCircle, FaExclamationTriangle } from 'react-icons/fa';

const SuccessModal = ({ 
  isOpen, 
  message, 
  onClose, 
  autoClose = true, 
  duration = 3000,
  title = "Success",
  type = "success" // success, info, warning, error
}) => {
  useEffect(() => {
    if (isOpen && autoClose) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);
      
      return () => clearTimeout(timer);
    }
  }, [isOpen, autoClose, duration, onClose]);

  // Prevent background scroll when open
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.dataset.__successModalOverflow = originalOverflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = document.body.dataset.__successModalOverflow || '';
        delete document.body.dataset.__successModalOverflow;
      };    
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <FaCheckCircle className="text-green-500 mr-2" />;
      case 'info':
        return <FaInfoCircle className="text-blue-500 mr-2" />;
      case 'warning':
        return <FaExclamationTriangle className="text-yellow-500 mr-2" />;
      case 'error':
        return <FaExclamationTriangle className="text-red-500 mr-2" />;
      default:
        return <FaCheckCircle className="text-green-500 mr-2" />;
    }
  };

  const getProgressBarColor = () => {
    switch (type) {
      case 'success':
        return 'bg-green-500';
      case 'info':
        return 'bg-blue-500';
      case 'warning':
        return 'bg-yellow-500';
      case 'error':
        return 'bg-red-500';
      default:
        return 'bg-green-500';
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 w-screen h-screen"
      style={{ width: '100vw', height: '100dvh', top: 0, left: 0 }}
    >
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 mx-4 max-w-md w-full">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center">
            {getIcon()}
            {title}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <FaTimes />
          </button>
        </div>
        
        <div className="text-gray-700 dark:text-gray-300 mb-4">
          {message}
        </div>
        
        {autoClose && (
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1">
            <div 
              className={`${getProgressBarColor()} h-1 rounded-full transition-all duration-100 ease-linear`}
              style={{
                animation: `shrink ${duration}ms linear forwards`,
                width: '100%'
              }}
            />
          </div>
        )}
      </div>
      
      <style>{`
        @keyframes shrink {
          from {
            width: 0%;
          }
          to {
            width: 100%;
          }
        }
      `}</style>
    </div>,
    document.body
  );
};

export default SuccessModal;
