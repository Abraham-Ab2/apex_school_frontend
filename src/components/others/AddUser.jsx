import React, { useState, useEffect, useCallback, useRef } from 'react';
import Cropper from 'react-easy-crop';
import 'react-easy-crop/react-easy-crop.css';
import { accountsAPI } from '../../api/accounts.js';

const AddUser = ({ onSuccess, onCancel, isModal = false, mode = 'create', onLoadingChange }) => {
  // Form state
  const [formData, setFormData] = useState({
    // User fields
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    password: '',
    confirmPassword: '',
    
    // Profile fields
    role_id: '',
    bio: '',
    nin_number: '',
    phone1: '',
    phone2: '',
    address: '',
    date_of_birth: '',
  status: ''
  });

  // UI state
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [roles, setRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [showWebcam, setShowWebcam] = useState(false);
  const [webcamStream, setWebcamStream] = useState(null);
  const streamRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [webcamError, setWebcamError] = useState('');
  const [videoDevices, setVideoDevices] = useState([]);
  const [currentDeviceId, setCurrentDeviceId] = useState('');
  const [torchAvailable, setTorchAvailable] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [mirror, setMirror] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Cropper state
  const [showCropper, setShowCropper] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [firstErrorField, setFirstErrorField] = useState(null);

  // Fetch roles on component mount
  useEffect(() => {
    const fetchRoles = async () => {
      try {
        setRolesLoading(true);
        const response = await accountsAPI.getRoles();
        const rolesData = response.data || response.results || response;
        // Ensure roles is always an array
        setRoles(Array.isArray(rolesData) ? rolesData : []);
      } catch (error) {
        console.error('Error fetching roles:', error);
        setRoles([]); // Set empty array on error
        
        // Handle different types of errors
        if (error.response?.status === 401) {
          setErrors({ general: 'Authentication required. Please log in to load roles.' });
        } else if (error.response?.status === 403) {
          setErrors({ general: 'You do not have permission to view roles.' });
        } else if (error.message === 'OFFLINE_ERROR') {
          setErrors({ general: 'Unable to load roles while offline. Please check your connection.' });
        } else {
          setErrors({ general: `Failed to load roles: ${error.response?.data?.detail || error.message || 'Please try again.'}` });
        }
      } finally {
        setRolesLoading(false);
      }
    };

    fetchRoles();
  }, []);

  // Notify parent about submit loading state changes
  useEffect(() => {
    if (typeof onLoadingChange === 'function') {
      onLoadingChange(loading);
    }
  }, [loading, onLoadingChange]);

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear field-specific errors when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: undefined
      }));
    }
  };

  // Centralized image validation & preview
  const validateAndSetImage = useCallback((file) => {
    if (!file) return;
    if (!file.type || !file.type.startsWith('image/')) {
      setErrors(prev => ({ ...prev, profile_pic: 'Please select a valid image file.' }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors(prev => ({ ...prev, profile_pic: 'Image size must be less than 5MB.' }));
      return;
    }
    setProfilePicture(file);
    const reader = new FileReader();
    reader.onload = (ev) => setProfilePicturePreview(ev.target.result);
    reader.readAsDataURL(file);
    if (errors.profile_pic) {
      setErrors(prev => ({ ...prev, profile_pic: undefined }));
    }
  }, [errors.profile_pic]);

  // Handle profile picture selection (file picker / camera input)
  const handleProfilePictureChange = (e) => {
    const file = e.target.files && e.target.files[0];
    validateAndSetImage(file);
  };

  // Drag & drop handlers
  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!dragActive) setDragActive(true);
  };
  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };
  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    validateAndSetImage(file);
  };

  // Remove profile picture
  const removeProfilePicture = () => {
    setProfilePicture(null);
    setProfilePicturePreview(null);
    // Reset file input
    const fileInput = document.getElementById('profile_pic');
    if (fileInput) {
      fileInput.value = '';
    }
    const camInput = document.getElementById('profile_pic_camera');
    if (camInput) {
      camInput.value = '';
    }
  };

  // Webcam controls (desktop)
  const stopWebcam = useCallback(() => {
    const s = streamRef.current || webcamStream;
    if (s) {
      try {
        s.getTracks().forEach(t => t.stop());
      } catch {
        // no-op: stopping tracks can throw if already stopped
      }
    }
    const v = videoRef.current;
    if (v) {
      try { v.srcObject = null; } catch { /* ignore */ }
    }
    setWebcamStream(null);
    streamRef.current = null;
  }, [webcamStream]);

  const getVideoDevices = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const vids = devices.filter(d => d.kind === 'videoinput');
      setVideoDevices(vids);
      if (!currentDeviceId && vids.length) {
        setCurrentDeviceId(vids[0].deviceId || '');
      }
    } catch {
      // ignore
    }
  };

  const startWebcam = async (deviceId) => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setWebcamError('Webcam not supported in this browser.');
      setShowWebcam(true);
      return;
    }
    // Stop any existing
    stopWebcam();
    const constraints = deviceId
      ? { video: { deviceId: { exact: deviceId } }, audio: false }
      : { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false };
  const stream = await navigator.mediaDevices.getUserMedia(constraints);
  setWebcamStream(stream);
  streamRef.current = stream;
    setShowWebcam(true);

    // Torch capability
    try {
      const track = stream.getVideoTracks()[0];
      const caps = track.getCapabilities ? track.getCapabilities() : {};
      setTorchAvailable(!!caps.torch);
      setTorchOn(false);
      if (track) {
        track.onended = () => setWebcamError('Camera disconnected. Click Restart.');
      }
    } catch {
      setTorchAvailable(false);
      setTorchOn(false);
    }

    // Populate devices after permission (labels require permission)
    await getVideoDevices();
  };

  const openWebcam = async () => {
    setWebcamError('');
    try {
      await startWebcam(currentDeviceId);
    } catch {
      setWebcamError('Could not access webcam. Check permissions or use file upload.');
      setShowWebcam(true);
    }
  };

  const closeWebcam = () => {
    stopWebcam();
    setShowWebcam(false);
  };

  const captureWebcamPhoto = () => {
    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas) return;
      const width = video.videoWidth || 640;
      const height = video.videoHeight || 480;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, width, height);
      // Open cropper with the captured image data URL
      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      setCropImageSrc(dataUrl);
      setShowCropper(true);
  } catch {
      setErrors(prev => ({ ...prev, profile_pic: 'Failed to capture image from webcam.' }));
    }
  };

  // Attach stream when available
  useEffect(() => {
    if (!showWebcam || !webcamStream) return;
    const video = videoRef.current;
    if (!video) return;
    try {
      video.srcObject = webcamStream;
      const tryPlay = () => {
        const p = video.play();
        if (p && typeof p.then === 'function') {
          p.catch(() => {
            setWebcamError('Unable to autoplay video. Click the video to start.');
          });
        }
      };
      video.onloadedmetadata = tryPlay;
      tryPlay();
      // Allow user to start playback by click
  const onClick = () => { setWebcamError(''); try { video.play(); } catch { /* ignore */ } };
      video.addEventListener('click', onClick);
      return () => video.removeEventListener('click', onClick);
    } catch {
      setWebcamError('Failed to attach webcam stream.');
    }
  }, [webcamStream, showWebcam]);

  const restartWebcam = async () => {
    setWebcamError('');
    try {
      await startWebcam(currentDeviceId);
    } catch {
      setWebcamError('Failed to restart webcam.');
    }
  };

  const switchCamera = async (deviceId) => {
    setCurrentDeviceId(deviceId);
    try {
      await startWebcam(deviceId);
    } catch {
      setWebcamError('Failed to switch camera.');
    }
  };

  const toggleTorch = async () => {
    if (!torchAvailable || !webcamStream) return;
    try {
      const track = webcamStream.getVideoTracks()[0];
      const desired = !torchOn;
      await track.applyConstraints({ advanced: [{ torch: desired }] });
      setTorchOn(desired);
    } catch {
      setWebcamError('Torch control not available on this device.');
      setTorchAvailable(false);
      setTorchOn(false);
    }
  };

  const onCropComplete = useCallback((_, croppedPixels) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  // Helper to create cropped image blob
  const getCroppedBlob = async (imageSrc, cropPixels) => {
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = imageSrc;
    });
    const canvas = document.createElement('canvas');
    canvas.width = cropPixels.width;
    canvas.height = cropPixels.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(
      image,
      cropPixels.x,
      cropPixels.y,
      cropPixels.width,
      cropPixels.height,
      0,
      0,
      cropPixels.width,
      cropPixels.height
    );
    return await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.95));
  };

  const applyCrop = async () => {
    if (!cropImageSrc || !croppedAreaPixels) return;
    try {
      const blob = await getCroppedBlob(cropImageSrc, croppedAreaPixels);
      if (blob) {
        const file = new File([blob], `profile_${Date.now()}.jpg`, { type: 'image/jpeg' });
        validateAndSetImage(file);
        // Close modals
        setShowCropper(false);
        setCropImageSrc(null);
        closeWebcam();
      }
    } catch {
      setErrors(prev => ({ ...prev, profile_pic: 'Failed to apply crop.' }));
    }
  };

  // Release camera when page unloads (avoids React Strict Mode dev cleanup races)
  useEffect(() => {
    const handleUnload = () => {
      try {
        const s = streamRef.current;
        if (s) s.getTracks().forEach(t => t.stop());
      } catch { /* ignore */ }
      const v = videoRef.current;
      if (v) { try { v.srcObject = null; } catch { /* ignore */ } }
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, []);

  // Validate form
  const validateForm = () => {
    const newErrors = {};

    // Required fields validation
    if (!formData.username.trim()) {
      newErrors.username = 'Username is required.';
    } else if (formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters long.';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address.';
    }

    // In generate mode we hide password fields and auto-generate one
    if (mode !== 'generate') {
      if (!formData.password) {
        newErrors.password = 'Password is required.';
      } else if (formData.password.length < 8) {
        newErrors.password = 'Password must be at least 8 characters long.';
      }
      if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match.';
      }
    }

    if (!formData.role_id) {
      newErrors.role_id = 'Role is required.';
    }

    if (!formData.phone1.trim()) {
      newErrors.phone1 = 'Primary phone number is required.';
    }

    // Optional validations
    if (formData.nin_number && (formData.nin_number.length < 14 || formData.nin_number.length > 15)) {
      newErrors.nin_number = 'NIN number must be 14 or 15 characters long.';
    }

    if (formData.date_of_birth) {
      const birthDate = new Date(formData.date_of_birth);
      const today = new Date();
      if (birthDate >= today) {
        newErrors.date_of_birth = 'Date of birth must be in the past.';
      }
    }

    return newErrors;
  };

  // Generate a strong random password
  const generateStrongPassword = () => {
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower = 'abcdefghijkmnopqrstuvwxyz';
    const digits = '23456789';
    const symbols = '!@#$%^&*()-_=+[]{}';
    const all = upper + lower + digits + symbols;
    const pick = (pool) => pool[Math.floor(Math.random() * pool.length)];
    let pwd = pick(upper) + pick(lower) + pick(digits) + pick(symbols);
    for (let i = 0; i < 8; i++) pwd += pick(all);
    // Shuffle
    return pwd.split('').sort(() => Math.random() - 0.5).join('');
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      const firstField = Object.keys(formErrors).find(k => k !== 'general');
      setFirstErrorField(firstField || null);
      // Scroll & focus first invalid field with animation
      if (firstField) {
        requestAnimationFrame(() => {
          const el = document.getElementById(firstField);
          if (el && typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            setTimeout(() => { try { el.focus({ preventScroll: true }); } catch { /* ignore */ } }, 180);
            // Trigger reflow-based animation restart if re-validating
            el.classList.remove('error-pulse');
            void el.offsetWidth; // force reflow
            el.classList.add('error-pulse');
          }
        });
      }
      return;
    }
    setFirstErrorField(null);

    setLoading(true);
    setErrors({});

    try {
      // Prepare data for API
      const { confirmPassword: _confirmPassword, ...apiDataRaw } = formData;
      const apiData = { ...apiDataRaw };

      // In generate mode, inject an auto-generated password
      if (mode === 'generate') {
        apiData.password = generateStrongPassword();
      }
      
      // Convert empty strings to null for optional fields
      const cleanedData = { ...apiData };
      if (!cleanedData.nin_number.trim()) cleanedData.nin_number = null;
      if (!cleanedData.phone2.trim()) cleanedData.phone2 = null;
      if (!cleanedData.address.trim()) cleanedData.address = null;
      if (!cleanedData.date_of_birth) cleanedData.date_of_birth = null;
      if (!cleanedData.bio.trim()) cleanedData.bio = '';

      // Create FormData object for multipart/form-data
      const formDataToSend = new FormData();
      
      // Add all form fields to FormData
      Object.keys(cleanedData).forEach(key => {
        if (cleanedData[key] !== null && cleanedData[key] !== undefined) {
          formDataToSend.append(key, cleanedData[key]);
        }
      });

      // Add profile picture if provided
      if (profilePicture) {
        formDataToSend.append('profile_pic', profilePicture);
      }

      // Debug: Log what we're sending
      console.log('=== FORM DATA DEBUG ===');
      console.log('Original cleaned data:', cleanedData);
      console.log('Profile picture:', profilePicture);
      console.log('FormData entries:');
      // Log form data for debugging if needed
      if (import.meta.env.DEV) {
        for (let [key, value] of formDataToSend.entries()) {
          console.log(`${key}:`, value);
        }
      }

  // Use centralized API (axios) which handles base URL, auth token, and FormData headers
  const createdProfile = await accountsAPI.createProfile(formDataToSend);

      // Success callback
      if (onSuccess) {
        onSuccess(createdProfile);
      }

      // Reset form if not in modal mode
      if (!isModal) {
        setFormData({
          username: '',
          email: '',
          first_name: '',
          last_name: '',
          password: mode === 'generate' ? '' : '',
          confirmPassword: mode === 'generate' ? '' : '',
          role_id: '',
          bio: '',
          nin_number: '',
          phone1: '',
          phone2: '',
          address: '',
          date_of_birth: '',
          status: ''
        });
        removeProfilePicture();
      }

    } catch (error) {
      console.error('Error creating user:', error);
      
      // Handle API validation errors
      if (error.response?.data) {
        const apiErrors = error.response.data;
        setErrors(apiErrors);
      } else {
        setErrors({
          general: 'Failed to create user. Please try again.'
        });
      }
    } finally {
      setLoading(false);
    }
  };

  // Calculate user's age from date of birth
  const calculateAge = (birthDate) => {
    if (!birthDate) return null;
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  return (
  <div className={`${isModal ? '' : 'max-w-4xl mx-auto p-6'} bg-white/95 dark:bg-primary-950/40 backdrop-blur-sm ${isModal ? '' : 'rounded-xl shadow-lg ring-1 ring-primary-100 dark:ring-primary-800/60'}`}>
      {/* Inline animation style (could be moved to global CSS) */}
      <style>{`
        @keyframes errorOutlinePulse { 0% { box-shadow: 0 0 0 0 rgba(239,68,68,0.6); } 70% { box-shadow: 0 0 0 4px rgba(239,68,68,0); } 100% { box-shadow: 0 0 0 0 rgba(239,68,68,0); } }
        .error-pulse { animation: errorOutlinePulse 1.2s ease-out 0s 1; }
      `}</style>
      <div className="mb-6">
          <h2 className="text-2xl font-bold text-primary-700 dark:text-primary-300 mb-2">
          {mode === 'generate' ? 'Generate User' : 'Add New User'}
        </h2>
  <p className="text-neutral-600 dark:text-primary-200/70">
          {mode === 'generate' ? 'Create a user and email them autogenerated credentials' : 'Create a new user account with profile information'}
        </p>
      </div>

      {errors.general && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
          <p className="text-red-700 dark:text-red-400">{errors.general}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* User Information Section */}
  <div>
          <h3 className="text-lg font-semibold text-primary-700 dark:text-primary-300 mb-4 border-b border-primary-200 dark:border-primary-700/60 pb-2">
            User Account Information
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Username */}
            <div>
              <label htmlFor="username" className="block text-left text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Username <span className="text-red-600 dark:text-red-400">*</span>
              </label>
              <input
                type="text"
                id="username"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border rounded-lg dark:bg-primary-900/30 dark:text-white placeholder-primary-300 dark:placeholder-primary-400/60 transition-colors duration-200 focus:outline-none focus-visible:ring-2 ${
                  errors.username 
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                    : 'border-primary-200 dark:border-primary-600/60 focus:border-primary-500 focus:ring-primary-500'
                } ${firstErrorField === 'username' ? 'error-pulse' : ''}`}
                placeholder="Enter username"
                disabled={loading}
              />
              {errors.username && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.username}</p>}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-left text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Email Address <span className="text-red-600 dark:text-red-400">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border rounded-lg dark:bg-primary-900/30 dark:text-white placeholder-primary-300 dark:placeholder-primary-400/60 transition-colors duration-200 focus:outline-none focus-visible:ring-2 ${
                  errors.email 
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                    : 'border-primary-200 dark:border-primary-600/60 focus:border-primary-500 focus:ring-primary-500'
                } ${firstErrorField === 'email' ? 'error-pulse' : ''}`}
                placeholder="Enter email address"
                disabled={loading}
              />
              {errors.email && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.email}</p>}
            </div>

            {/* First Name */}
            <div>
              <label htmlFor="first_name" className="block text-left text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                First Name
              </label>
              <input
                type="text"
                id="first_name"
                name="first_name"
                value={formData.first_name}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border border-primary-200 dark:border-primary-600/60 rounded-lg dark:bg-primary-900/30 dark:text-white placeholder-primary-300 dark:placeholder-primary-400/60 focus:border-primary-500 focus:ring-primary-500 focus:outline-none focus-visible:ring-2 transition-colors duration-200 ${firstErrorField === 'first_name' ? 'error-pulse' : ''}`}
                placeholder="Enter first name"
                disabled={loading}
              />
              {errors.first_name && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.first_name}</p>}
            </div>

            {/* Last Name */}
            <div>
              <label htmlFor="last_name" className="block text-left text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Last Name
              </label>
              <input
                type="text"
                id="last_name"
                name="last_name"
                value={formData.last_name}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border border-primary-200 dark:border-primary-600/60 rounded-lg dark:bg-primary-900/30 dark:text-white placeholder-primary-300 dark:placeholder-primary-400/60 focus:border-primary-500 focus:ring-primary-500 focus:outline-none focus-visible:ring-2 transition-colors duration-200 ${firstErrorField === 'last_name' ? 'error-pulse' : ''}`}
                placeholder="Enter last name"
                disabled={loading}
              />
              {errors.last_name && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.last_name}</p>}
            </div>

            {/* Password (hidden in generate mode) */}
            {mode !== 'generate' && (
            <div>
              <label htmlFor="password" className="block text-left text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Password <span className="text-red-600 dark:text-red-400">*</span>
              </label>
        <div className="relative">
        <input
          type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
          className={`w-full pr-12 px-3 py-2 border rounded-lg dark:bg-primary-900/30 dark:text-white placeholder-primary-300 dark:placeholder-primary-400/60 transition-colors duration-200 focus:outline-none focus-visible:ring-2 ${
                    errors.password 
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
          : 'border-primary-200 dark:border-primary-600/60 focus:border-primary-500 focus:ring-primary-500'
                  } ${firstErrorField === 'password' ? 'error-pulse' : ''}`}
                  placeholder="Enter password (min 8 characters)"
                  disabled={loading}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
          className="absolute inset-y-0 right-0 flex items-center justify-center h-full px-3 rounded-r-lg bg-white dark:bg-primary-900/30 text-neutral-500 hover:text-primary-700 hover:bg-primary-50/70 dark:text-primary-200 dark:hover:text-primary-100 dark:hover:bg-primary-800/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 border-l border-primary-100 dark:border-primary-700/60 transition-colors duration-150"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex={0}
                >
                  {showPassword ? (
                    // Eye off icon
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                      <path d="M17.94 17.94A10.94 10.94 0 0112 20c-7 0-10-8-10-8a20.78 20.78 0 015.06-6.94m3.24-1.61A10.94 10.94 0 0112 4c7 0 10 8 10 8a20.78 20.78 0 01-3.22 4.49" />
                      <path d="M1 1l22 22" />
                    </svg>
                  ) : (
                    // Eye icon
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                      <path d="M1 12s3-8 11-8 11 8 11 8-3 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.password}</p>}
            </div>
            )}

            {/* Confirm Password (hidden in generate mode) */}
            {mode !== 'generate' && (
            <div>
              <label htmlFor="confirmPassword" className="block text-left text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Confirm Password <span className="text-red-600 dark:text-red-400">*</span>
              </label>
        <div className="relative">
        <input
          type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
          className={`w-full pr-12 px-3 py-2 border rounded-lg dark:bg-primary-900/30 dark:text-white placeholder-primary-300 dark:placeholder-primary-400/60 transition-colors duration-200 focus:outline-none focus-visible:ring-2 ${
                    errors.confirmPassword 
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
          : 'border-primary-200 dark:border-primary-600/60 focus:border-primary-500 focus:ring-primary-500'
                  } ${firstErrorField === 'confirmPassword' ? 'error-pulse' : ''}`}
                  placeholder="Confirm password"
                  disabled={loading}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
          className="absolute inset-y-0 right-0 flex items-center justify-center h-full px-3 rounded-r-lg bg-white dark:bg-primary-900/30 text-neutral-500 hover:text-primary-700 hover:bg-primary-50/70 dark:text-primary-200 dark:hover:text-primary-100 dark:hover:bg-primary-800/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 border-l border-primary-100 dark:border-primary-700/60 transition-colors duration-150"
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  title={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  tabIndex={0}
                >
                  {showConfirmPassword ? (
                    // Eye off icon
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                      <path d="M17.94 17.94A10.94 10.94 0 0112 20c-7 0-10-8-10-8a20.78 20.78 0 015.06-6.94m3.24-1.61A10.94 10.94 0 0112 4c7 0 10 8 10 8a20.78 20.78 0 01-3.22 4.49" />
                      <path d="M1 1l22 22" />
                    </svg>
                  ) : (
                    // Eye icon
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                      <path d="M1 12s3-8 11-8 11 8 11 8-3 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.confirmPassword && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.confirmPassword}</p>}
            </div>
            )}
          </div>
        </div>

        {/* Profile Information Section */}
        <div>
          <h3 className="text-lg font-semibold text-primary-700 dark:text-primary-300 mb-4 border-b border-primary-200 dark:border-primary-700/60 pb-2">
            Profile Information
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Role */}
            <div>
              <label htmlFor="role_id" className="block text-left text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Role <span className="text-red-600 dark:text-red-400">*</span>
              </label>
              <select
                id="role_id"
                name="role_id"
                value={formData.role_id}
                onChange={handleInputChange}
                className={`w-full max-w-full min-w-0 px-3 py-2 border rounded-lg bg-white/90 dark:bg-primary-900/30 transition-colors duration-200 focus:outline-none focus-visible:ring-2 text-xs 2xs:text-sm sm:text-base truncate ${
                  errors.role_id 
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500 text-red-700 dark:text-red-400' 
                    : 'border-primary-200 dark:border-primary-600/60 focus:border-primary-500 focus:ring-primary-500'
                } ${formData.role_id ? 'text-neutral-800 dark:text-white' : 'text-primary-400 dark:text-primary-300'} ${firstErrorField === 'role_id' ? 'error-pulse' : ''}`}
                disabled={loading || rolesLoading}
                title={formData.role_id ? (roles.find(r => String(r.id) === String(formData.role_id))?.role || '') : ''}
              >
                <option value="" disabled={false}>Select a role</option>
                {Array.isArray(roles) && roles.map((role) => (
                  <option key={role.id} value={role.id} className="text-neutral-800 dark:text-white">
                    {role.role}
                  </option>
                ))}
              </select>
              {errors.role_id && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.role_id}</p>}
              {rolesLoading && <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Loading roles...</p>}
            </div>

            {/* Status */}
            <div>
              <label htmlFor="status" className="block text-left text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Status
              </label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                className={`w-full max-w-full min-w-0 px-3 py-2 border border-primary-200 dark:border-primary-600/60 rounded-lg bg-white/90 dark:bg-primary-900/30 transition-colors duration-200 focus:border-primary-500 focus:ring-primary-500 focus:outline-none focus-visible:ring-2 text-xs 2xs:text-sm sm:text-base truncate ${
                  formData.status ? 'text-neutral-800 dark:text-white' : 'text-primary-400 dark:text-primary-300'
                } ${firstErrorField === 'status' ? 'error-pulse' : ''}`}
                disabled={loading}
                title={formData.status}
              >
                <option value="">Select status</option>
                <option value="active" className="text-neutral-800 dark:text-white">Active</option>
                <option value="suspended" className="text-neutral-800 dark:text-white">Suspended</option>
              </select>
              {errors.status && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.status}</p>}
            </div>

            {/* Primary Phone */}
            <div>
              <label htmlFor="phone1" className="block text-left text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Primary Phone <span className="text-red-600 dark:text-red-400">*</span>
              </label>
              <input
                type="tel"
                id="phone1"
                name="phone1"
                value={formData.phone1}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border rounded-lg dark:bg-primary-900/30 dark:text-white placeholder-primary-300 dark:placeholder-primary-400/60 transition-colors duration-200 focus:outline-none focus-visible:ring-2 ${
                  errors.phone1 
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                    : 'border-primary-200 dark:border-primary-600/60 focus:border-primary-500 focus:ring-primary-500'
                }`}
                placeholder="+256 700 000 000"
                disabled={loading}
              />
              {errors.phone1 && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.phone1}</p>}
            </div>

            {/* Secondary Phone */}
            <div>
              <label htmlFor="phone2" className="block text-left text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Secondary Phone
              </label>
              <input
                type="tel"
                id="phone2"
                name="phone2"
                value={formData.phone2}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-primary-200 dark:border-primary-600/60 rounded-lg dark:bg-primary-900/30 dark:text-white placeholder-primary-300 dark:placeholder-primary-400/60 focus:border-primary-500 focus:ring-primary-500 focus:outline-none focus-visible:ring-2 transition-colors duration-200"
                placeholder="+256 700 000 000"
                disabled={loading}
              />
              {errors.phone2 && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.phone2}</p>}
            </div>

            {/* NIN Number */}
            <div>
              <label htmlFor="nin_number" className="block text-left text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                NIN Number
              </label>
              <input
                type="text"
                id="nin_number"
                name="nin_number"
                value={formData.nin_number}
                onChange={handleInputChange}
                className={`w-full px-3 py-2 border rounded-lg dark:bg-primary-900/30 dark:text-white placeholder-primary-300 dark:placeholder-primary-400/60 transition-colors duration-200 focus:outline-none focus-visible:ring-2 ${
                  errors.nin_number 
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                    : 'border-primary-200 dark:border-primary-600/60 focus:border-primary-500 focus:ring-primary-500'
                }`}
                placeholder="National ID Number"
                disabled={loading}
              />
              {errors.nin_number && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.nin_number}</p>}
            </div>

            {/* Date of Birth */}
            <div>
              <label htmlFor="date_of_birth" className="block text-left text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Date of Birth
                {formData.date_of_birth && (
                  <span className="ml-2 text-xs text-neutral-500 dark:text-neutral-400">
                    (Age: {calculateAge(formData.date_of_birth)})
                  </span>
                )}
              </label>
              <input
                type="date"
                id="date_of_birth"
                name="date_of_birth"
                value={formData.date_of_birth}
                onChange={handleInputChange}
                max={new Date().toISOString().split('T')[0]}
                className={`w-full px-3 py-2 border rounded-lg dark:bg-primary-900/30 dark:text-white placeholder-primary-300 dark:placeholder-primary-400/60 transition-colors duration-200 focus:outline-none focus-visible:ring-2 ${
                  errors.date_of_birth 
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                    : 'border-primary-200 dark:border-primary-600/60 focus:border-primary-500 focus:ring-primary-500'
                }`}
                disabled={loading}
              />
              {errors.date_of_birth && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.date_of_birth}</p>}
            </div>

            {/* Address */}
            <div className="md:col-span-2">
              <label htmlFor="address" className="block text-left text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Address
              </label>
              <input
                type="text"
                id="address"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-primary-200 dark:border-primary-600/60 rounded-lg dark:bg-primary-900/30 dark:text-white placeholder-primary-300 dark:placeholder-primary-400/60 focus:border-primary-500 focus:ring-primary-500 focus:outline-none focus-visible:ring-2 transition-colors duration-200"
                placeholder="Enter address"
                disabled={loading}
              />
              {errors.address && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.address}</p>}
            </div>

            {/* Bio */}
            <div className="md:col-span-2">
              <label htmlFor="bio" className="block text-left text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Bio
              </label>
              <textarea
                id="bio"
                name="bio"
                value={formData.bio}
                onChange={handleInputChange}
                rows={3}
                maxLength={500}
                className="w-full px-3 py-2 border border-primary-200 dark:border-primary-600/60 rounded-lg dark:bg-primary-900/30 dark:text-white placeholder-primary-300 dark:placeholder-primary-400/60 focus:border-primary-500 focus:ring-primary-500 focus:outline-none focus-visible:ring-2 transition-colors duration-200"
                placeholder="Brief description about the user..."
                disabled={loading}
              />
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                {formData.bio.length}/500 characters
              </p>
              {errors.bio && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.bio}</p>}
            </div>
          </div>
        </div>

        {/* Profile Picture Section */}
        <div>
          <h3 className="text-lg font-semibold text-primary-700 dark:text-primary-300 mb-4 border-b border-primary-200 dark:border-primary-700/60 pb-2">
            Profile Picture
          </h3>
          
          <div className="flex items-start space-x-4">
            {/* Preview */}
            <div className="flex-shrink-0">
              <div
                className={`w-24 h-24 border-2 border-dashed rounded-lg flex items-center justify-center overflow-hidden transition-colors ${dragActive ? 'border-primary-500 bg-primary-50/40 dark:border-primary-400 dark:bg-primary-900/10' : 'border-primary-200 dark:border-primary-700/60'}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                aria-label="Drop image here"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') { const inp = document.getElementById('profile_pic'); inp && inp.click(); } }}
                title="Drag & drop image here or click Choose Image"
              >
                {profilePicturePreview ? (
                  <img
                    src={profilePicturePreview}
                    alt="Profile preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-1">
                    <svg className="w-8 h-8 mx-auto text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <p className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-1">Drag & drop image</p>
                  </div>
                )}
              </div>
            </div>

            {/* Upload controls */}
            <div className="flex-1">
              <input
                type="file"
                id="profile_pic"
                accept="image/*"
                onChange={handleProfilePictureChange}
                className="hidden"
                disabled={loading}
              />
              {/* Camera input for devices that support capture */}
              <input
                type="file"
                id="profile_pic_camera"
                accept="image/*"
                capture="environment"
                onChange={handleProfilePictureChange}
                className="hidden"
                disabled={loading}
              />
              <div className="space-y-2">
                <label
                  htmlFor="profile_pic"
                  className="inline-flex items-center px-3 py-2 border border-primary-200 dark:border-primary-700/60 rounded-lg text-sm font-medium text-primary-700 dark:text-primary-200 bg-white dark:bg-primary-900/30 hover:bg-primary-50 dark:hover:bg-primary-800/40 cursor-pointer transition-colors duration-200"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Choose Image
                </label>
                <label
                  htmlFor="profile_pic_camera"
                  className="ml-2 inline-flex items-center px-3 py-2 border border-secondary-300 dark:border-secondary-600/60 rounded-lg text-sm font-medium text-secondary-700 dark:text-secondary-200 bg-white dark:bg-secondary-900/30 hover:bg-secondary-50 dark:hover:bg-secondary-800/40 cursor-pointer transition-colors duration-200"
                  title="Open camera to take a photo"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l4-4h10l4 4v10a2 2 0 01-2 2H5a2 2 0 01-2-2V8zm5 4a4 4 0 108 0 4 4 0 00-8 0z" />
                  </svg>
                  Take Photo
                </label>
                <button
                  type="button"
                  onClick={openWebcam}
                  className="ml-2 inline-flex items-center px-3 py-2 border border-accent-300 dark:border-accent-500/60 rounded-lg text-sm font-medium text-accent-700 dark:text-accent-200 bg-white dark:bg-accent-900/20 hover:bg-accent-50 dark:hover:bg-accent-800/40 transition-colors duration-200"
                  title="Use your computer webcam"
                  disabled={loading}
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l4-4h10l4 4v10a2 2 0 01-2 2H5a2 2 0 01-2-2V8zm5 4a4 4 0 108 0 4 4 0 00-8 0z" />
                  </svg>
                  Use Webcam
                </button>
                
                {profilePicture && (
                  <button
                    type="button"
                    onClick={removeProfilePicture}
                    className="ml-2 inline-flex items-center px-3 py-2 border border-red-300 dark:border-red-700/70 rounded-lg text-sm font-medium text-red-700 dark:text-red-400 bg-white dark:bg-primary-950/30 hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors duration-200"
                    disabled={loading}
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Remove
                  </button>
                )}
              </div>
              
              <p className="text-xs text-neutral-500 dark:text-primary-200/60 mt-2">
                Upload a profile picture (max 5MB). Supported formats: JPG, PNG, GIF. You can drag & drop an image here or use your device camera.
              </p>
              
              {errors.profile_pic && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.profile_pic}</p>}
            </div>
          </div>
        </div>

        {/* Webcam Modal */}
        {showWebcam && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-neutral-900/70" onClick={closeWebcam} />
            <div className="relative z-10 w-[92vw] max-w-xl bg-white dark:bg-neutral-800 rounded-xl shadow-2xl overflow-hidden ring-1 ring-neutral-200 dark:ring-neutral-700">
              <div className="px-3 py-2 border-b border-primary-500/20 dark:border-primary-400/20 flex flex-wrap items-center justify-between gap-2 bg-primary-600 dark:bg-primary-700">
                <h3 className="text-sm font-semibold text-white shrink-0">Webcam</h3>
                <div className="flex items-center gap-2 flex-wrap justify-end min-w-0">
                  <select
                    className="text-xs sm:text-sm rounded px-2 py-1 bg-white/95 dark:bg-primary-900/40 text-primary-700 dark:text-primary-100 border border-primary-300 dark:border-primary-700/60 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-400 hover:bg-primary-50 dark:hover:bg-primary-800/50 max-w-[58vw] sm:max-w-none transition-colors"
                    value={currentDeviceId}
                    onChange={(e) => switchCamera(e.target.value)}
                    title="Select camera"
                  >
                    {videoDevices.length === 0 && <option value="">Default Camera</option>}
                    {videoDevices.map((d, idx) => (
                      <option key={d.deviceId || idx} value={d.deviceId || ''}>
                        {d.label || `Camera ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={toggleTorch}
                    disabled={!torchAvailable}
                    aria-pressed={torchOn}
                    className={`text-xs sm:text-sm h-8 px-2 py-1 rounded border transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 ${!torchAvailable ? 'border-primary-100 text-primary-300 dark:text-primary-600/50 cursor-not-allowed bg-white/50 dark:bg-primary-900/20' : torchOn ? 'bg-primary-600 text-white border-primary-600 hover:bg-primary-500' : 'bg-white/95 border-primary-200 text-primary-700 hover:bg-primary-50 dark:bg-primary-900/40 dark:border-primary-600/60 dark:text-primary-100 dark:hover:bg-primary-800/50'}`}
                    title={torchAvailable ? 'Toggle flash/torch' : 'Torch not supported'}
                  >
                    {torchOn ? 'Flash On' : 'Flash Off'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMirror((m) => !m)}
                    aria-pressed={mirror}
                    className={`text-xs sm:text-sm h-8 px-2 py-1 rounded border shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 transition-colors ${mirror ? 'bg-primary-600 text-white border-primary-600 hover:bg-primary-500' : 'bg-white/95 border-primary-200 text-primary-700 hover:bg-primary-50 dark:bg-primary-900/40 dark:border-primary-600/60 dark:text-primary-100 dark:hover:bg-primary-800/50'}`}
                    title="Mirror preview"
                  >
                    {mirror ? 'Unmirror' : 'Mirror'}
                  </button>
                  <button
                    type="button"
                    onClick={restartWebcam}
                    className="text-xs sm:text-sm h-8 px-2 py-1 rounded border bg-white/95 border-primary-200 text-primary-700 hover:bg-primary-50 dark:bg-primary-900/40 dark:border-primary-600/60 dark:text-primary-100 dark:hover:bg-primary-800/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 transition-colors shrink-0"
                    title="Restart webcam"
                  >
                    Restart
                  </button>
                  <button type="button" onClick={closeWebcam} className="h-8 w-8 flex items-center justify-center rounded border bg-white/95 border-primary-200 text-primary-700 hover:bg-primary-50 dark:bg-primary-900/40 dark:border-primary-600/60 dark:text-primary-100 dark:hover:bg-primary-800/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 transition-colors shrink-0" title="Close webcam">✕</button>
                </div>
              </div>
              <div className="p-3">
                {webcamError && (
                  <p className="text-xs text-red-600 dark:text-red-400 mb-2">{webcamError}</p>
                )}
                <div className="w-full">
                  <div className="relative w-full max-h-[60vh] overflow-hidden rounded-md ring-1 ring-neutral-200 dark:ring-neutral-700">
                    <video
                      ref={videoRef}
                      className="w-full h-[50vh] object-contain bg-black"
                      style={{ transform: mirror ? 'scaleX(-1)' : 'none' }}
                      autoPlay
                      playsInline
                      muted
                    />
                    {webcamError && webcamError.includes('autoplay') && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => { setWebcamError(''); try { videoRef.current && videoRef.current.play(); } catch { /* ignore */ } }}
                          className="px-3 py-1 text-sm rounded bg-primary-600/90 text-white hover:bg-primary-700"
                        >
                          Click to start
                        </button>
                      </div>
                    )}
                  </div>
                  <canvas ref={canvasRef} className="hidden" />
                </div>
              </div>
              <div className="px-3 py-2 border-t border-primary-200 dark:border-primary-700/60 flex flex-col sm:flex-row justify-end gap-2 bg-primary-50/40 dark:bg-primary-900/30">
                <button type="button" onClick={closeWebcam} className="w-full sm:w-auto px-3 py-2 text-sm rounded-md border border-primary-300 dark:border-primary-600/60 bg-white/95 dark:bg-primary-900/30 text-primary-700 dark:text-primary-100 hover:bg-primary-50 dark:hover:bg-primary-800/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 transition-colors">Cancel</button>
                <button type="button" onClick={captureWebcamPhoto} disabled={!!webcamError} className="w-full sm:w-auto px-3 py-2 text-sm rounded-md bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50">Capture</button>
              </div>
            </div>
          </div>
        )}

        {/* Cropper Modal */}
        {showCropper && cropImageSrc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-neutral-900/70" onClick={() => setShowCropper(false)} />
            <div className="relative z-10 w-[92vw] max-w-xl bg-white dark:bg-neutral-800 rounded-xl shadow-2xl overflow-hidden ring-1 ring-neutral-200 dark:ring-neutral-700">
              <div className="px-3 py-2 border-b border-primary-500/20 dark:border-primary-400/20 flex items-center justify-between gap-2 bg-primary-600 dark:bg-primary-700">
                <h3 className="text-sm font-semibold text-white">Crop Photo</h3>
                <button
                  type="button"
                  aria-label="Close cropper"
                  onClick={() => setShowCropper(false)}
                  className="h-8 w-8 flex items-center justify-center rounded border border-primary-300/40 bg-white/90 text-primary-700 hover:bg-white dark:bg-primary-900/40 dark:text-primary-100 dark:border-primary-600/60 dark:hover:bg-primary-800/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 transition-colors"
                >
                  ✕
                </button>
              </div>
              <div className="relative w-full h-[50vh] bg-neutral-900">
                <Cropper
                  image={cropImageSrc}
                  crop={crop}
                  zoom={zoom}
                  aspect={1}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onCropComplete={onCropComplete}
                  showGrid={false}
                />
              </div>
        <div className="px-3 py-2 border-t border-primary-200 dark:border-primary-700/60 flex flex-col sm:flex-row items-center justify-between gap-2 bg-primary-50/40 dark:bg-primary-900/30">
                <div className="w-full sm:w-auto flex items-center gap-3">
                  <span className="text-xs opacity-75 text-neutral-700 dark:text-neutral-300">Zoom</span>
                  <input className="accent-primary-600" type="range" min={1} max={3} step={0.1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
                </div>
                <div className="w-full sm:w-auto flex gap-2 sm:justify-end">
                  <button type="button" onClick={() => setShowCropper(false)} className="w-full sm:w-auto px-3 py-2 text-sm rounded-md border border-primary-300 dark:border-primary-600/60 bg-white/95 dark:bg-primary-900/30 text-primary-700 dark:text-primary-100 hover:bg-primary-50 dark:hover:bg-primary-800/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 transition-colors">Cancel</button>
                  <button type="button" onClick={applyCrop} className="w-full sm:w-auto px-3 py-2 text-sm rounded-md bg-primary-600 text-white hover:bg-primary-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 transition-colors">Apply Crop</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
    <div className="flex justify-end space-x-4 pt-6 border-t border-primary-200 dark:border-primary-700/60">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
      className="px-6 py-2 border border-primary-200 dark:border-primary-700/60 rounded-lg text-primary-700 dark:text-primary-200 bg-white dark:bg-primary-900/30 hover:bg-primary-50 dark:hover:bg-primary-800/40 transition-colors duration-200"
              disabled={loading}
            >
              Cancel
            </button>
          )}
          
          <button
            type="submit"
            disabled={loading || rolesLoading}
            className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-500/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 flex items-center shadow-sm shadow-primary-600/30"
          >
            {loading ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {mode === 'generate' ? 'Generating User...' : 'Creating User...'}
              </>
            ) : (
              (mode === 'generate' ? 'Generate User' : 'Create User')
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddUser;
