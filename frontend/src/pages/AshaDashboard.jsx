import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import HealthDataForm from '../components/HealthDataForm';

const AshaDashboard = () => {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const [workerProfile, setWorkerProfile] = useState(null);
  const [connectedUsers, setConnectedUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState({});
  const [updating, setUpdating] = useState(false);
  const [showHealthForm, setShowHealthForm] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [selectedUserName, setSelectedUserName] = useState('');

  // Specializations options
  const specializationOptions = [
    'diabetes', 'hypertension', 'maternal_health', 'child_health',
    'mental_health', 'nutrition', 'immunization', 'family_planning',
    'tuberculosis', 'malaria', 'dengue', 'general_health'
  ];

  // Language options
  const languageOptions = [
    { value: 'english', label: 'English' },
    { value: 'hindi', label: 'Hindi' },
    { value: 'marathi', label: 'Marathi' },
    { value: 'bengali', label: 'Bengali' },
    { value: 'telugu', label: 'Telugu' },
    { value: 'tamil', label: 'Tamil' },
    { value: 'gujarati', label: 'Gujarati' },
    { value: 'kannada', label: 'Kannada' },
    { value: 'malayalam', label: 'Malayalam' },
    { value: 'punjabi', label: 'Punjabi' },
    { value: 'odia', label: 'Odia' },
    { value: 'assamese', label: 'Assamese' },
    { value: 'urdu', label: 'Urdu' }
  ];

  useEffect(() => {
    fetchWorkerProfile();
  }, []);

  const fetchWorkerProfile = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/worker/profile');
      setWorkerProfile(response.data.worker);
      setFormData(response.data.worker);

      // Set connected users from the worker profile
      if (response.data.worker.connectedUsers) {
        setConnectedUsers(response.data.worker.connectedUsers);
      }
    } catch (error) {
      console.error('Error fetching worker profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    setEditing(true);
    setFormData(workerProfile);
  };

  const handleCancel = () => {
    setEditing(false);
    setFormData(workerProfile);
    setErrors({});
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleArrayChange = (e, field) => {
    const { value, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [field]: checked
        ? [...(prev[field] || []), value]
        : (prev[field] || []).filter(item => item !== value)
    }));
  };

  const handleVillageChange = (e) => {
    const { value } = e.target;
    const villages = value.split(',').map(v => v.trim()).filter(v => v);
    setFormData(prev => ({
      ...prev,
      villages
    }));
  };

  const handleAvailabilityChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      availableHours: {
        ...prev.availableHours,
        [name]: value
      }
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.phone || !/^[0-9]{10}$/.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid 10-digit phone number';
    }

    if (!formData.state) {
      newErrors.state = 'State is required';
    }

    if (!formData.district) {
      newErrors.district = 'District is required';
    }

    if (!formData.block) {
      newErrors.block = 'Block is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setUpdating(true);
    try {
      const response = await axios.put('http://localhost:5000/api/worker/profile', formData);
      setWorkerProfile(response.data.worker);
      setEditing(false);
      setErrors({});
    } catch (error) {
      setErrors({ submit: error.response?.data?.message || 'Error updating profile' });
    } finally {
      setUpdating(false);
    }
  };

  // Handle health data form for users
  const handleRecordHealthData = (userId, userName) => {
    setSelectedUserId(userId);
    setSelectedUserName(userName);
    setShowHealthForm(true);
  };

  const handleHealthDataSave = (savedData) => {
    setShowHealthForm(false);
    setSelectedUserId(null);
    setSelectedUserName('');
    alert(`Health data recorded successfully for ${selectedUserName}!`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (!workerProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Worker Profile Not Found</h2>
          <p className="text-gray-600">Your ASHA worker profile could not be loaded.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bg-white shadow rounded-lg mb-6">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">ASHA Worker Dashboard</h1>
              <p className="text-gray-600">Welcome, {user?.name}</p>
            </div>
            <div className="flex space-x-4">
              <button
                onClick={logout}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* Profile Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-emerald-100 rounded-full flex items-center justify-center">
                  <span className="text-emerald-600 font-bold">★</span>
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Rating</p>
                <p className="text-lg font-semibold text-emerald-600">
                  {workerProfile.rating?.toFixed(1) || '0.0'}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 font-bold">#</span>
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Total Ratings</p>
                <p className="text-lg font-semibold text-blue-600">
                  {workerProfile.totalRatings || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-purple-100 rounded-full flex items-center justify-center">
                  <span className="text-purple-600 font-bold">👥</span>
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Connected Users</p>
                <p className="text-lg font-semibold text-purple-600">
                  {workerProfile.connectedUsers?.length || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className={`h-8 w-8 ${workerProfile.isActive ? 'bg-green-100' : 'bg-red-100'} rounded-full flex items-center justify-center`}>
                  <span className={`${workerProfile.isActive ? 'text-green-600' : 'text-red-600'} font-bold`}>
                    {workerProfile.isActive ? '✓' : '✗'}
                  </span>
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Status</p>
                <p className={`text-lg font-semibold ${workerProfile.isActive ? 'text-green-600' : 'text-red-600'}`}>
                  {workerProfile.isActive ? 'Active' : 'Inactive'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Connected Users Section */}
        <div className="bg-white shadow rounded-lg mb-6">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Connected Users</h2>
            <p className="text-sm text-gray-600">Users who have connected with you for health assistance</p>
          </div>
          <div className="p-6">
            {connectedUsers && connectedUsers.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {connectedUsers.map((connectedUser) => (
                  <div key={connectedUser._id || connectedUser} className="border border-emerald-200 rounded-lg p-4 bg-emerald-50">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center">
                        <div className="h-8 w-8 bg-emerald-100 rounded-full flex items-center justify-center">
                          <span className="text-emerald-600 font-semibold">
                            {(connectedUser.name || 'U').charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="ml-3">
                          <p className="font-medium text-gray-900">{connectedUser.name || 'User'}</p>
                          <p className="text-sm text-gray-600">{connectedUser.email || `ID: ...${(connectedUser._id || connectedUser).toString().slice(-6)}`}</p>
                        </div>
                      </div>
                      <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-emerald-100 text-emerald-800">
                        Connected
                      </span>
                    </div>
                    {connectedUser.location && (
                      <div className="text-sm text-gray-600 mb-2">
                        <p><span className="font-medium">Location:</span> {connectedUser.location.district}, {connectedUser.location.state}</p>
                      </div>
                    )}
                    {connectedUser.language && (
                      <div className="text-sm text-gray-600 mb-2">
                        <p><span className="font-medium">Language:</span> {connectedUser.language}</p>
                      </div>
                    )}
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => handleRecordHealthData(connectedUser._id || connectedUser, connectedUser.name || 'User')}
                        className="flex-1 px-3 py-2 text-sm font-medium text-white bg-emerald-500 border border-emerald-500 rounded-md hover:bg-emerald-600"
                      >
                        Record Health Data
                      </button>
                      <button className="px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200">
                        Contact
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">No Connected Users</h3>
                <p className="mt-1 text-sm text-gray-500">
                  No users have connected with you yet. Users can find and connect with you based on location and language preferences.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Profile Information */}
        <div className="bg-white shadow rounded-lg">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900">Profile Information</h2>
            {!editing && (
              <button
                onClick={handleEdit}
                className="px-4 py-2 bg-emerald-500 text-white rounded-md hover:bg-emerald-600"
              >
                Edit Profile
              </button>
            )}
          </div>

          <div className="p-6">
            {editing ? (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Basic Information */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      ASHA ID
                    </label>
                    <input
                      type="text"
                      value={workerProfile.ashaId}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone || ''}
                      onChange={handleChange}
                      className={`w-full px-3 py-2 border ${errors.phone ? 'border-red-300' : 'border-gray-300'} rounded-md`}
                    />
                    {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      State *
                    </label>
                    <input
                      type="text"
                      name="state"
                      value={formData.state || ''}
                      onChange={handleChange}
                      className={`w-full px-3 py-2 border ${errors.state ? 'border-red-300' : 'border-gray-300'} rounded-md`}
                    />
                    {errors.state && <p className="mt-1 text-sm text-red-600">{errors.state}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      District *
                    </label>
                    <input
                      type="text"
                      name="district"
                      value={formData.district || ''}
                      onChange={handleChange}
                      className={`w-full px-3 py-2 border ${errors.district ? 'border-red-300' : 'border-gray-300'} rounded-md`}
                    />
                    {errors.district && <p className="mt-1 text-sm text-red-600">{errors.district}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Block *
                    </label>
                    <input
                      type="text"
                      name="block"
                      value={formData.block || ''}
                      onChange={handleChange}
                      className={`w-full px-3 py-2 border ${errors.block ? 'border-red-300' : 'border-gray-300'} rounded-md`}
                    />
                    {errors.block && <p className="mt-1 text-sm text-red-600">{errors.block}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Experience
                    </label>
                    <input
                      type="text"
                      name="experience"
                      value={formData.experience || ''}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Villages (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={formData.villages?.join(', ') || ''}
                      onChange={handleVillageChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      placeholder="Village1, Village2, Village3"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Certification
                    </label>
                    <input
                      type="text"
                      name="certification"
                      value={formData.certification || ''}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                </div>

                {/* Available Hours */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Available Hours
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">Start Time</label>
                      <input
                        type="time"
                        name="start"
                        value={formData.availableHours?.start || '09:00'}
                        onChange={handleAvailabilityChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">End Time</label>
                      <input
                        type="time"
                        name="end"
                        value={formData.availableHours?.end || '18:00'}
                        onChange={handleAvailabilityChange}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      />
                    </div>
                  </div>
                </div>

                {/* Languages */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Languages
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {languageOptions.map((lang) => (
                      <label key={lang.value} className="flex items-center">
                        <input
                          type="checkbox"
                          value={lang.value}
                          checked={formData.languages?.includes(lang.value) || false}
                          onChange={(e) => handleArrayChange(e, 'languages')}
                          className="mr-2"
                        />
                        <span className="text-sm">{lang.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Specializations */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Specializations
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {specializationOptions.map((spec) => (
                      <label key={spec} className="flex items-center">
                        <input
                          type="checkbox"
                          value={spec}
                          checked={formData.specializations?.includes(spec) || false}
                          onChange={(e) => handleArrayChange(e, 'specializations')}
                          className="mr-2"
                        />
                        <span className="text-sm capitalize">{spec.replace('_', ' ')}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {errors.submit && (
                  <div className="rounded-md bg-red-50 p-4">
                    <div className="text-sm text-red-700">{errors.submit}</div>
                  </div>
                )}

                <div className="flex space-x-4">
                  <button
                    type="submit"
                    disabled={updating}
                    className={`px-6 py-2 rounded-md text-white ${
                      updating
                        ? 'bg-gray-400 cursor-not-allowed'
                        : 'bg-emerald-500 hover:bg-emerald-600'
                    }`}
                  >
                    {updating ? 'Updating...' : 'Save Changes'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">ASHA ID</h3>
                    <p className="mt-1 text-sm text-gray-900">{workerProfile.ashaId}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Phone</h3>
                    <p className="mt-1 text-sm text-gray-900">{workerProfile.phone || 'Not provided'}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">State</h3>
                    <p className="mt-1 text-sm text-gray-900">{workerProfile.state || 'Not provided'}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">District</h3>
                    <p className="mt-1 text-sm text-gray-900">{workerProfile.district || 'Not provided'}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Block</h3>
                    <p className="mt-1 text-sm text-gray-900">{workerProfile.block || 'Not provided'}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Experience</h3>
                    <p className="mt-1 text-sm text-gray-900">{workerProfile.experience || 'Not provided'}</p>
                  </div>
                  <div className="md:col-span-2">
                    <h3 className="text-sm font-medium text-gray-500">Villages</h3>
                    <p className="mt-1 text-sm text-gray-900">
                      {workerProfile.villages?.length > 0 ? workerProfile.villages.join(', ') : 'Not provided'}
                    </p>
                  </div>
                  <div className="md:col-span-2">
                    <h3 className="text-sm font-medium text-gray-500">Certification</h3>
                    <p className="mt-1 text-sm text-gray-900">{workerProfile.certification || 'Not provided'}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Available Hours</h3>
                    <p className="mt-1 text-sm text-gray-900">
                      {workerProfile.availableHours?.start} - {workerProfile.availableHours?.end}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Languages</h3>
                    <p className="mt-1 text-sm text-gray-900">
                      {workerProfile.languages?.length > 0
                        ? workerProfile.languages.map(lang => lang.charAt(0).toUpperCase() + lang.slice(1)).join(', ')
                        : 'Not provided'
                      }
                    </p>
                  </div>
                  <div className="md:col-span-2">
                    <h3 className="text-sm font-medium text-gray-500">Specializations</h3>
                    <p className="mt-1 text-sm text-gray-900">
                      {workerProfile.specializations?.length > 0
                        ? workerProfile.specializations.map(spec =>
                            spec.charAt(0).toUpperCase() + spec.slice(1).replace('_', ' ')
                          ).join(', ')
                        : 'Not provided'
                      }
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Health Data Form Modal */}
        {showHealthForm && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
              <div className="mt-3">
                <div className="mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Recording Health Data for: {selectedUserName}
                  </h3>
                  <p className="text-sm text-gray-600">
                    Please enter the patient's health measurements and observations during this home visit.
                  </p>
                </div>
                <HealthDataForm
                  userId={selectedUserId}
                  onSave={handleHealthDataSave}
                  onCancel={() => setShowHealthForm(false)}
                  isWorkerEntry={true}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AshaDashboard;