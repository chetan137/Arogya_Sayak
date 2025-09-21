import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const HealthDataForm = ({ userId, onSave, onCancel, isWorkerEntry = false }) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    recordType: 'vitals',
    vitals: {
      bloodPressure: { systolic: '', diastolic: '' },
      heartRate: '',
      temperature: '',
      oxygenSaturation: '',
      weight: '',
      height: '',
      bloodSugar: { fasting: '', postMeal: '', random: '' }
    },
    conditionData: {
      diabetes: {
        hba1c: '',
        medicationCompliance: '',
        dietCompliance: '',
        exerciseMinutes: ''
      },
      hypertension: {
        medicationCompliance: '',
        saltIntake: '',
        stressLevel: ''
      },
      maternal_health: {
        gestationWeek: '',
        prenatalVisits: '',
        complications: [],
        supplements: []
      }
    },
    symptoms: [],
    medications: [],
    generalObservations: {
      appetite: '',
      sleep: '',
      mobility: '',
      mentalState: '',
      hydration: ''
    },
    visitInfo: {
      visitType: isWorkerEntry ? 'home_visit' : 'self_reported',
      visitDuration: '',
      nextVisitDate: '',
      urgency: 'routine'
    },
    recommendations: [],
    notes: ''
  });

  const [userConditions, setUserConditions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    // Get user's existing conditions to show relevant fields
    fetchUserProfile();
  }, [userId]);

  const fetchUserProfile = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/auth/profile`);
      setUserConditions(response.data.user.existingConditions || []);
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

  const handleVitalChange = (field, value, subField = null) => {
    setFormData(prev => ({
      ...prev,
      vitals: {
        ...prev.vitals,
        [field]: subField ? { ...prev.vitals[field], [subField]: value } : value
      }
    }));
  };

  const handleConditionDataChange = (condition, field, value) => {
    setFormData(prev => ({
      ...prev,
      conditionData: {
        ...prev.conditionData,
        [condition]: {
          ...prev.conditionData[condition],
          [field]: value
        }
      }
    }));
  };

  const handleObservationChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      generalObservations: {
        ...prev.generalObservations,
        [field]: value
      }
    }));
  };

  const handleVisitInfoChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      visitInfo: {
        ...prev.visitInfo,
        [field]: value
      }
    }));
  };

  const addSymptom = () => {
    setFormData(prev => ({
      ...prev,
      symptoms: [...prev.symptoms, { symptom: '', severity: '', duration: '', notes: '' }]
    }));
  };

  const updateSymptom = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      symptoms: prev.symptoms.map((symptom, i) =>
        i === index ? { ...symptom, [field]: value } : symptom
      )
    }));
  };

  const removeSymptom = (index) => {
    setFormData(prev => ({
      ...prev,
      symptoms: prev.symptoms.filter((_, i) => i !== index)
    }));
  };

  const addMedication = () => {
    setFormData(prev => ({
      ...prev,
      medications: [...prev.medications, { name: '', dosage: '', frequency: '', compliance: '' }]
    }));
  };

  const updateMedication = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      medications: prev.medications.map((med, i) =>
        i === index ? { ...med, [field]: value } : med
      )
    }));
  };

  const removeMedication = (index) => {
    setFormData(prev => ({
      ...prev,
      medications: prev.medications.filter((_, i) => i !== index)
    }));
  };

  const addRecommendation = () => {
    setFormData(prev => ({
      ...prev,
      recommendations: [...prev.recommendations, { category: '', recommendation: '', priority: 'medium' }]
    }));
  };

  const updateRecommendation = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      recommendations: prev.recommendations.map((rec, i) =>
        i === index ? { ...rec, [field]: value } : rec
      )
    }));
  };

  const removeRecommendation = (index) => {
    setFormData(prev => ({
      ...prev,
      recommendations: prev.recommendations.filter((_, i) => i !== index)
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    // Basic validation - at least one vital sign required
    const hasVitals = Object.values(formData.vitals).some(vital => {
      if (typeof vital === 'object') {
        return Object.values(vital).some(v => v !== '');
      }
      return vital !== '';
    });

    if (!hasVitals && formData.symptoms.length === 0) {
      newErrors.general = 'Please enter at least one vital sign or symptom';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    try {
      const submitData = {
        ...formData,
        userId: userId || user._id
      };

      // Clean up empty values in vitals
      Object.keys(submitData.vitals).forEach(key => {
        if (typeof submitData.vitals[key] === 'object') {
          Object.keys(submitData.vitals[key]).forEach(subKey => {
            if (submitData.vitals[key][subKey] === '') {
              delete submitData.vitals[key][subKey];
            }
          });
          if (Object.keys(submitData.vitals[key]).length === 0) {
            delete submitData.vitals[key];
          }
        } else if (submitData.vitals[key] === '') {
          delete submitData.vitals[key];
        }
      });

      // Clean up empty values in conditionData
      Object.keys(submitData.conditionData).forEach(condition => {
        Object.keys(submitData.conditionData[condition]).forEach(field => {
          if (submitData.conditionData[condition][field] === '') {
            delete submitData.conditionData[condition][field];
          }
        });
        // Remove empty condition objects
        if (Object.keys(submitData.conditionData[condition]).length === 0) {
          delete submitData.conditionData[condition];
        }
      });

      // Clean up empty values in generalObservations
      Object.keys(submitData.generalObservations).forEach(field => {
        if (submitData.generalObservations[field] === '') {
          delete submitData.generalObservations[field];
        }
      });

      // Clean up empty values in visitInfo
      Object.keys(submitData.visitInfo).forEach(field => {
        if (submitData.visitInfo[field] === '') {
          delete submitData.visitInfo[field];
        }
      });

      const response = await axios.post('http://localhost:5000/api/health/records', submitData);

      if (onSave) {
        onSave(response.data);
      }

      // Reset form
      setFormData({
        recordType: 'vitals',
        vitals: {
          bloodPressure: { systolic: '', diastolic: '' },
          heartRate: '',
          temperature: '',
          oxygenSaturation: '',
          weight: '',
          height: '',
          bloodSugar: { fasting: '', postMeal: '', random: '' }
        },
        conditionData: {
          diabetes: { hba1c: '', medicationCompliance: '', dietCompliance: '', exerciseMinutes: '' },
          hypertension: { medicationCompliance: '', saltIntake: '', stressLevel: '' },
          maternal_health: { gestationWeek: '', prenatalVisits: '', complications: [], supplements: [] }
        },
        symptoms: [],
        medications: [],
        generalObservations: { appetite: '', sleep: '', mobility: '', mentalState: '', hydration: '' },
        visitInfo: { visitType: isWorkerEntry ? 'home_visit' : 'self_reported', visitDuration: '', nextVisitDate: '', urgency: 'routine' },
        recommendations: [],
        notes: ''
      });

      alert('Health data saved successfully!');
    } catch (error) {
      console.error('Error saving health data:', error);
      setErrors({ submit: error.response?.data?.message || 'Error saving health data' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">
          {isWorkerEntry ? 'Record Patient Data' : 'Add Health Data'}
        </h2>
        <p className="text-sm text-gray-600">
          {isWorkerEntry ? 'Enter health measurements and observations' : 'Track your daily health vitals and symptoms'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Record Type */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Record Type</label>
          <select
            value={formData.recordType}
            onChange={(e) => setFormData(prev => ({ ...prev, recordType: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
          >
            <option value="vitals">Vitals</option>
            <option value="consultation">Consultation</option>
            <option value="symptoms">Symptoms</option>
            <option value="medication">Medication</option>
            <option value="followup">Follow-up</option>
          </select>
        </div>

        {/* Basic Vitals */}
        <div>
          <h3 className="text-md font-medium text-gray-900 mb-3">Basic Vitals</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Blood Pressure */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Blood Pressure</label>
              <div className="flex space-x-2">
                <input
                  type="number"
                  placeholder="Systolic"
                  value={formData.vitals.bloodPressure.systolic}
                  onChange={(e) => handleVitalChange('bloodPressure', e.target.value, 'systolic')}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
                <span className="self-center">/</span>
                <input
                  type="number"
                  placeholder="Diastolic"
                  value={formData.vitals.bloodPressure.diastolic}
                  onChange={(e) => handleVitalChange('bloodPressure', e.target.value, 'diastolic')}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
                />
              </div>
            </div>

            {/* Heart Rate */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Heart Rate (BPM)</label>
              <input
                type="number"
                value={formData.vitals.heartRate}
                onChange={(e) => handleVitalChange('heartRate', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                min="30"
                max="220"
              />
            </div>

            {/* Temperature */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Temperature (°F)</label>
              <input
                type="number"
                step="0.1"
                value={formData.vitals.temperature}
                onChange={(e) => handleVitalChange('temperature', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                min="95"
                max="110"
              />
            </div>

            {/* Oxygen Saturation */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Oxygen Saturation (%)</label>
              <input
                type="number"
                value={formData.vitals.oxygenSaturation}
                onChange={(e) => handleVitalChange('oxygenSaturation', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                min="70"
                max="100"
              />
            </div>

            {/* Weight */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={formData.vitals.weight}
                onChange={(e) => handleVitalChange('weight', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                min="10"
                max="500"
              />
            </div>

            {/* Height */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Height (cm)</label>
              <input
                type="number"
                value={formData.vitals.height}
                onChange={(e) => handleVitalChange('height', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                min="50"
                max="250"
              />
            </div>
          </div>

          {/* Blood Sugar */}
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Blood Sugar (mg/dL)</label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Fasting</label>
                <input
                  type="number"
                  value={formData.vitals.bloodSugar.fasting}
                  onChange={(e) => handleVitalChange('bloodSugar', e.target.value, 'fasting')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  min="50"
                  max="500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Post Meal</label>
                <input
                  type="number"
                  value={formData.vitals.bloodSugar.postMeal}
                  onChange={(e) => handleVitalChange('bloodSugar', e.target.value, 'postMeal')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  min="50"
                  max="500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Random</label>
                <input
                  type="number"
                  value={formData.vitals.bloodSugar.random}
                  onChange={(e) => handleVitalChange('bloodSugar', e.target.value, 'random')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  min="50"
                  max="500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Condition-Specific Data */}
        {userConditions.includes('diabetes') && (
          <div>
            <h3 className="text-md font-medium text-gray-900 mb-3">Diabetes Management</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">HbA1c (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={formData.conditionData.diabetes.hba1c}
                  onChange={(e) => handleConditionDataChange('diabetes', 'hba1c', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  min="4"
                  max="15"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Exercise (minutes/day)</label>
                <input
                  type="number"
                  value={formData.conditionData.diabetes.exerciseMinutes}
                  onChange={(e) => handleConditionDataChange('diabetes', 'exerciseMinutes', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  min="0"
                  max="1440"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Medication Compliance</label>
                <select
                  value={formData.conditionData.diabetes.medicationCompliance}
                  onChange={(e) => handleConditionDataChange('diabetes', 'medicationCompliance', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="">Select...</option>
                  <option value="excellent">Excellent</option>
                  <option value="good">Good</option>
                  <option value="fair">Fair</option>
                  <option value="poor">Poor</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Diet Compliance</label>
                <select
                  value={formData.conditionData.diabetes.dietCompliance}
                  onChange={(e) => handleConditionDataChange('diabetes', 'dietCompliance', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="">Select...</option>
                  <option value="excellent">Excellent</option>
                  <option value="good">Good</option>
                  <option value="fair">Fair</option>
                  <option value="poor">Poor</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {userConditions.includes('hypertension') && (
          <div>
            <h3 className="text-md font-medium text-gray-900 mb-3">Hypertension Management</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Medication Compliance</label>
                <select
                  value={formData.conditionData.hypertension.medicationCompliance}
                  onChange={(e) => handleConditionDataChange('hypertension', 'medicationCompliance', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="">Select...</option>
                  <option value="excellent">Excellent</option>
                  <option value="good">Good</option>
                  <option value="fair">Fair</option>
                  <option value="poor">Poor</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Salt Intake</label>
                <select
                  value={formData.conditionData.hypertension.saltIntake}
                  onChange={(e) => handleConditionDataChange('hypertension', 'saltIntake', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="">Select...</option>
                  <option value="low">Low</option>
                  <option value="moderate">Moderate</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Stress Level (1-10)</label>
                <input
                  type="number"
                  value={formData.conditionData.hypertension.stressLevel}
                  onChange={(e) => handleConditionDataChange('hypertension', 'stressLevel', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  min="1"
                  max="10"
                />
              </div>
            </div>
          </div>
        )}

        {/* General Observations */}
        <div>
          <h3 className="text-md font-medium text-gray-900 mb-3">General Observations</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {['appetite', 'sleep', 'mobility', 'mentalState', 'hydration'].map((field) => (
              <div key={field}>
                <label className="block text-sm font-medium text-gray-700 mb-1 capitalize">
                  {field.replace(/([A-Z])/g, ' $1')}
                </label>
                <select
                  value={formData.generalObservations[field]}
                  onChange={(e) => handleObservationChange(field, e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="">Select...</option>
                  {field === 'appetite' && (
                    <>
                      <option value="poor">Poor</option>
                      <option value="normal">Normal</option>
                      <option value="good">Good</option>
                      <option value="excellent">Excellent</option>
                    </>
                  )}
                  {field === 'sleep' && (
                    <>
                      <option value="poor">Poor</option>
                      <option value="fair">Fair</option>
                      <option value="good">Good</option>
                      <option value="excellent">Excellent</option>
                    </>
                  )}
                  {field === 'mobility' && (
                    <>
                      <option value="bedridden">Bedridden</option>
                      <option value="limited">Limited</option>
                      <option value="normal">Normal</option>
                      <option value="active">Active</option>
                    </>
                  )}
                  {field === 'mentalState' && (
                    <>
                      <option value="depressed">Depressed</option>
                      <option value="anxious">Anxious</option>
                      <option value="normal">Normal</option>
                      <option value="cheerful">Cheerful</option>
                    </>
                  )}
                  {field === 'hydration' && (
                    <>
                      <option value="poor">Poor</option>
                      <option value="adequate">Adequate</option>
                      <option value="good">Good</option>
                    </>
                  )}
                </select>
              </div>
            ))}
          </div>
        </div>

        {/* Symptoms */}
        <div>
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-md font-medium text-gray-900">Symptoms</h3>
            <button
              type="button"
              onClick={addSymptom}
              className="px-3 py-1 text-sm bg-emerald-500 text-white rounded-md hover:bg-emerald-600"
            >
              Add Symptom
            </button>
          </div>
          {formData.symptoms.map((symptom, index) => (
            <div key={index} className="border border-gray-200 rounded-md p-4 mb-3">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Symptom</label>
                  <input
                    type="text"
                    value={symptom.symptom}
                    onChange={(e) => updateSymptom(index, 'symptom', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Severity</label>
                  <select
                    value={symptom.severity}
                    onChange={(e) => updateSymptom(index, 'severity', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  >
                    <option value="">Select...</option>
                    <option value="mild">Mild</option>
                    <option value="moderate">Moderate</option>
                    <option value="severe">Severe</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Duration</label>
                  <input
                    type="text"
                    value={symptom.duration}
                    onChange={(e) => updateSymptom(index, 'duration', e.target.value)}
                    placeholder="e.g., 2 days"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={() => removeSymptom(index)}
                    className="w-full px-3 py-2 text-sm bg-red-500 text-white rounded-md hover:bg-red-600"
                  >
                    Remove
                  </button>
                </div>
              </div>
              <div className="mt-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={symptom.notes}
                  onChange={(e) => updateSymptom(index, 'notes', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  rows="2"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Visit Information */}
        {isWorkerEntry && (
          <div>
            <h3 className="text-md font-medium text-gray-900 mb-3">Visit Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Visit Type</label>
                <select
                  value={formData.visitInfo.visitType}
                  onChange={(e) => handleVisitInfoChange('visitType', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="home_visit">Home Visit</option>
                  <option value="clinic">Clinic</option>
                  <option value="telemedicine">Telemedicine</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
                <input
                  type="number"
                  value={formData.visitInfo.visitDuration}
                  onChange={(e) => handleVisitInfoChange('visitDuration', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Urgency</label>
                <select
                  value={formData.visitInfo.urgency}
                  onChange={(e) => handleVisitInfoChange('urgency', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="routine">Routine</option>
                  <option value="urgent">Urgent</option>
                  <option value="emergency">Emergency</option>
                </select>
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">Next Visit Date</label>
              <input
                type="date"
                value={formData.visitInfo.nextVisitDate}
                onChange={(e) => handleVisitInfoChange('nextVisitDate', e.target.value)}
                className="w-full md:w-auto px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
        )}

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Additional Notes</label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
            rows="3"
            placeholder="Any additional observations or notes..."
          />
        </div>

        {/* Errors */}
        {errors.general && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3">
            <p className="text-sm text-red-700">{errors.general}</p>
          </div>
        )}

        {errors.submit && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3">
            <p className="text-sm text-red-700">{errors.submit}</p>
          </div>
        )}

        {/* Submit Buttons */}
        <div className="flex justify-end space-x-4 pt-4 border-t">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={loading}
            className={`px-6 py-2 rounded-md text-white font-medium ${
              loading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-emerald-500 hover:bg-emerald-600'
            }`}
          >
            {loading ? 'Saving...' : 'Save Health Data'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default HealthDataForm;