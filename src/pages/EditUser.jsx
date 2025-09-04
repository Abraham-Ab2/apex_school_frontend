import React, { useState, useEffect } from 'react';
import { fixInsecureAssetUrl } from '../utils/url.js';
import { useParams, useNavigate } from 'react-router-dom';
import { accountsAPI } from '../api/accounts.js';
import MainLayout from '../components/layout/MainLayout.jsx';
import SuccessModal from '../components/ui/SuccessModal.jsx';

const EditUser = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  // Form state
  const [formData, setFormData] = useState({
    // User fields
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    
    // Profile fields
    role_id: '',
    bio: '',
    nin_number: '',
    phone1: '',
    phone2: '',
    address: '',
    date_of_birth: '',
    status: 'active'
  });

  // UI state
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [roles, setRoles] = useState([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [profilePicture, setProfilePicture] = useState(null);
  const [profilePicturePreview, setProfilePicturePreview] = useState(null);
  const [currentProfilePic, setCurrentProfilePic] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Fetch user data and roles on component mount
  useEffect(() => {
    // Fetch user data
    const fetchUserData = async () => {
      try {
        setLoading(true);
        const response = await accountsAPI.getProfile(id);
        const userData = response.data || response;
        
        // Populate form with existing user data
        setFormData({
          username: userData.user?.username || '',
          email: userData.user?.email || '',
          first_name: userData.user?.first_name || '',
          last_name: userData.user?.last_name || '',
          role_id: userData.role?.id || userData.role_id || '',
          bio: userData.bio || '',
          nin_number: userData.nin_number || '',
          phone1: userData.phone1 || '',
          phone2: userData.phone2 || '',
          address: userData.address || '',
          date_of_birth: userData.date_of_birth || '',
          status: userData.status || 'active'
        });

        // Set current profile picture
        if (userData.profile_pic) {
          const safe = fixInsecureAssetUrl(userData.profile_pic);
          setCurrentProfilePic(safe);
          setProfilePicturePreview(safe);
        }

      } catch (error) {
        console.error('Error fetching user data:', error);
        setErrors({ general: 'Failed to load user data. Please try again.' });
      } finally {
        setLoading(false);
      }
    };

    // Fetch roles
    const fetchRoles = async () => {
      try {
        setRolesLoading(true);
        const response = await accountsAPI.getRoles();
        const rolesData = response.data || response.results || response;
        setRoles(Array.isArray(rolesData) ? rolesData : []);
      } catch (error) {
        console.error('Error fetching roles:', error);
        setRoles([]);
        if (error.response?.status === 401) {
          setErrors({ general: 'Authentication required. Please log in to load roles.' });
        } else if (error.response?.status === 403) {
          setErrors({ general: 'You do not have permission to view roles.' });
        } else {
          setErrors({ general: `Failed to load roles: ${error.response?.data?.detail || error.message || 'Please try again.'}` });
        }
      } finally {
        setRolesLoading(false);
      }
    };

    fetchUserData();
    fetchRoles();
  }, [id]);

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

  // Handle profile picture selection
  const handleProfilePictureChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setErrors(prev => ({
          ...prev,
          profile_pic: 'Please select a valid image file.'
        }));
        return;
      }

      // Validate file size (5MB limit)
      if (file.size > 5 * 1024 * 1024) {
        setErrors(prev => ({
          ...prev,
          profile_pic: 'Image size must be less than 5MB.'
        }));
        return;
      }

      setProfilePicture(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setProfilePicturePreview(e.target.result);
      };
      reader.readAsDataURL(file);

      // Clear error
      if (errors.profile_pic) {
        setErrors(prev => ({
          ...prev,
          profile_pic: undefined
        }));
      }
    }
  };

  // Remove profile picture
  const removeProfilePicture = () => {
    setProfilePicture(null);
    setProfilePicturePreview(currentProfilePic); // Revert to original if available
    // Reset file input
    const fileInput = document.getElementById('profile_pic');
    if (fileInput) {
      fileInput.value = '';
    }
  };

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

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setSaving(true);
    setErrors({});

    try {
      // Prepare data for API
      const cleanedData = { ...formData };
      if (!cleanedData.nin_number?.trim()) cleanedData.nin_number = null;
      if (!cleanedData.phone2?.trim()) cleanedData.phone2 = null;
      if (!cleanedData.address?.trim()) cleanedData.address = null;
      if (!cleanedData.date_of_birth) cleanedData.date_of_birth = null;
      if (!cleanedData.bio?.trim()) cleanedData.bio = '';

      // Update profile data
      await accountsAPI.updateProfile(id, cleanedData);

      // Update profile picture if changed
      if (profilePicture) {
        await accountsAPI.uploadProfilePicture(id, profilePicture);
      }

      // Success - show success modal and navigate after delay
      setShowSuccessModal(true);

    } catch (error) {
      console.error('Error updating user:', error);
      
      // Handle API validation errors
      if (error.response?.data) {
        const apiErrors = error.response.data;
        setErrors(apiErrors);
      } else {
        setErrors({
          general: 'Failed to update user. Please try again.'
        });
      }
    } finally {
      setSaving(false);
    }
  };

  // Handle cancel
  const handleCancel = () => {
    navigate('/users');
  };

  // Handle success modal close and navigation
  const handleSuccessModalClose = () => {
    setShowSuccessModal(false);
    navigate('/users');
  };

  // Get user display name for success message
  const getUserDisplayName = () => {
    const firstName = formData.first_name?.trim();
    const lastName = formData.last_name?.trim();
    
    // Priority: Full name > First name > Last name > Username
    if (firstName && lastName) {
      return `${firstName} ${lastName}`;
    } else if (firstName) {
      return firstName;
    } else if (lastName) {
      return lastName;
    } else {
      return formData.username || 'User';
    }
  };

  if (loading) {
    return (
      <MainLayout title="Edit User" subtitle="Loading user data...">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <svg className="animate-spin h-8 w-8 text-primary-500 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-neutral-600 dark:text-neutral-400">Loading user data...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout title="Edit User" subtitle="Update user account and profile information">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white dark:bg-neutral-800 shadow rounded-lg">
          <form onSubmit={handleSubmit} className="space-y-6 p-6">
            
            {/* General Error Display */}
            {errors.general && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <p className="text-red-700 dark:text-red-400">{errors.general}</p>
              </div>
            )}

            {/* Profile Picture Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-neutral-900 dark:text-white">Profile Picture</h3>
              
              <div className="flex items-center space-x-6">
                <div className="h-24 w-24 bg-neutral-300 rounded-full flex items-center justify-center overflow-hidden">
                  {profilePicturePreview ? (
                    <img
                      src={profilePicturePreview}
                      alt="Profile preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-2xl font-medium text-neutral-700">
                      {formData.first_name?.charAt(0) || formData.username?.charAt(0) || 'U'}
                    </span>
                  )}
                </div>
                
                <div className="flex-1 space-y-2">
                  <div className="flex items-center space-x-4">
                    <label
                      htmlFor="profile_pic"
                      className="bg-primary-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-600 cursor-pointer transition-colors duration-200"
                    >
                      Change Picture
                    </label>
                    <input
                      type="file"
                      id="profile_pic"
                      name="profile_pic"
                      accept="image/*"
                      onChange={handleProfilePictureChange}
                      className="hidden"
                    />
                    
                    {(profilePicturePreview && profilePicture) && (
                      <button
                        type="button"
                        onClick={removeProfilePicture}
                        className="text-red-600 hover:text-red-800 text-sm font-medium"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">
                    JPG, GIF or PNG. Max size of 5MB.
                  </p>
                  
                  {errors.profile_pic && (
                    <p className="text-sm text-red-600 dark:text-red-400">{errors.profile_pic}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-neutral-900 dark:text-white">Basic Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="username" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Username *
                  </label>
                  <input
                    type="text"
                    id="username"
                    name="username"
                    value={formData.username}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white ${
                      errors.username ? 'border-red-300 dark:border-red-600' : 'border-neutral-300 dark:border-neutral-600'
                    }`}
                    placeholder="Enter username"
                  />
                  {errors.username && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.username}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white ${
                      errors.email ? 'border-red-300 dark:border-red-600' : 'border-neutral-300 dark:border-neutral-600'
                    }`}
                    placeholder="Enter email address"
                  />
                  {errors.email && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="first_name" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    First Name
                  </label>
                  <input
                    type="text"
                    id="first_name"
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white"
                    placeholder="Enter first name"
                  />
                </div>

                <div>
                  <label htmlFor="last_name" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Last Name
                  </label>
                  <input
                    type="text"
                    id="last_name"
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white"
                    placeholder="Enter last name"
                  />
                </div>
              </div>
            </div>

            {/* Role and Status */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-neutral-900 dark:text-white">Role & Status</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="role_id" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Role *
                  </label>
                  <select
                    id="role_id"
                    name="role_id"
                    value={formData.role_id}
                    onChange={handleInputChange}
                    disabled={rolesLoading}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white ${
                      errors.role_id ? 'border-red-300 dark:border-red-600' : 'border-neutral-300 dark:border-neutral-600'
                    }`}
                  >
                    <option value="">
                      {rolesLoading ? 'Loading roles...' : 'Select a role'}
                    </option>
                    {roles.map(role => (
                      <option key={role.id} value={role.id}>
                        {role.role}
                      </option>
                    ))}
                  </select>
                  {errors.role_id && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.role_id}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="status" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Status
                  </label>
                  <select
                    id="status"
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Contact Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-neutral-900 dark:text-white">Contact Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="phone1" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Primary Phone *
                  </label>
                  <input
                    type="tel"
                    id="phone1"
                    name="phone1"
                    value={formData.phone1}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white ${
                      errors.phone1 ? 'border-red-300 dark:border-red-600' : 'border-neutral-300 dark:border-neutral-600'
                    }`}
                    placeholder="Enter primary phone number"
                  />
                  {errors.phone1 && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.phone1}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="phone2" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Secondary Phone
                  </label>
                  <input
                    type="tel"
                    id="phone2"
                    name="phone2"
                    value={formData.phone2}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white"
                    placeholder="Enter secondary phone number (optional)"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="address" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Address
                </label>
                <textarea
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white"
                  placeholder="Enter full address (optional)"
                />
              </div>
            </div>

            {/* Additional Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-neutral-900 dark:text-white">Additional Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="nin_number" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    NIN Number
                  </label>
                  <input
                    type="text"
                    id="nin_number"
                    name="nin_number"
                    value={formData.nin_number}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white ${
                      errors.nin_number ? 'border-red-300 dark:border-red-600' : 'border-neutral-300 dark:border-neutral-600'
                    }`}
                    placeholder="Enter NIN number (optional)"
                  />
                  {errors.nin_number && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.nin_number}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="date_of_birth" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                    Date of Birth
                  </label>
                  <input
                    type="date"
                    id="date_of_birth"
                    name="date_of_birth"
                    value={formData.date_of_birth}
                    onChange={handleInputChange}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white ${
                      errors.date_of_birth ? 'border-red-300 dark:border-red-600' : 'border-neutral-300 dark:border-neutral-600'
                    }`}
                  />
                  {errors.date_of_birth && (
                    <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.date_of_birth}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="bio" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Bio
                </label>
                <textarea
                  id="bio"
                  name="bio"
                  value={formData.bio}
                  onChange={handleInputChange}
                  rows={4}
                  className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent dark:bg-neutral-700 dark:text-white"
                  placeholder="Enter bio (optional)"
                />
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex justify-end space-x-4 pt-6 border-t border-neutral-200 dark:border-neutral-700">
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="px-6 py-2 border border-neutral-300 dark:border-neutral-600 text-yellow-200 hover:text-primary-500 dark:text-neutral-300 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {saving ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Updating...
                  </>
                ) : (
                  'Update User'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Success Modal */}
      <SuccessModal
        isOpen={showSuccessModal}
        message={`${getUserDisplayName()} has been updated successfully!`}
        title="Update Successful"
        onClose={handleSuccessModalClose}
        duration={5000}
      />
    </MainLayout>
  );
};

export default EditUser;
