import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  Heart,
  Activity,
  TrendingUp,
  Calendar,
  Save,
  AlertCircle,
  CheckCircle,
  Droplets,
  Weight,
  Zap,
  Eye,
  Plus,
  Minus,
  Info
} from 'lucide-react';
import axios from 'axios';

const VitalsLogger = ({ onClose, onVitalsLogged }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('bloodPressure');
  const [vitalsData, setVitalsData] = useState({
    bloodPressure: { systolic: '', diastolic: '', pulse: '', notes: '' },
    bloodSugar: {
      fasting: { value: '', notes: '' },
      postMeal: { value: '', mealType: 'breakfast', hoursAfterMeal: 2, notes: '' }
    },
    weight: { value: '', unit: 'kg', notes: '' },
    height: { value: '', unit: 'cm' },
    cholesterol: { total: '', ldl: '', hdl: '', triglycerides: '', notes: '' }
  });
  const [analysis, setAnalysis] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [todaysVitals, setTodaysVitals] = useState(null);

  const API_BASE_URL = 'http://localhost:5000/api/vitals';

  useEffect(() => {
    loadTodaysVitals();
  }, []);

  const loadTodaysVitals = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/today`);
      if (response.data.success && response.data.data.vitals) {
        setTodaysVitals(response.data.data.vitals);
        populateExistingData(response.data.data.vitals);
      }
    } catch (error) {
      console.error('Failed to load today\'s vitals:', error);
    }
  };

  const populateExistingData = (vitals) => {
    const newData = { ...vitalsData };

    if (vitals.bloodPressure?.systolic) {
      newData.bloodPressure = {
        systolic: vitals.bloodPressure.systolic || '',
        diastolic: vitals.bloodPressure.diastolic || '',
        pulse: vitals.bloodPressure.pulse || '',
        notes: vitals.bloodPressure.notes || ''
      };
    }

    if (vitals.bloodSugar?.fasting?.value) {
      newData.bloodSugar.fasting = {
        value: vitals.bloodSugar.fasting.value || '',
        notes: vitals.bloodSugar.fasting.notes || ''
      };
    }

    if (vitals.bloodSugar?.postMeal?.value) {
      newData.bloodSugar.postMeal = {
        value: vitals.bloodSugar.postMeal.value || '',
        mealType: vitals.bloodSugar.postMeal.mealType || 'breakfast',
        hoursAfterMeal: vitals.bloodSugar.postMeal.hoursAfterMeal || 2,
        notes: vitals.bloodSugar.postMeal.notes || ''
      };
    }

    if (vitals.weight?.value) {
      newData.weight = {
        value: vitals.weight.value || '',
        unit: vitals.weight.unit || 'kg',
        notes: vitals.weight.notes || ''
      };
    }

    if (vitals.height?.value) {
      newData.height = {
        value: vitals.height.value || '',
        unit: vitals.height.unit || 'cm'
      };
    }

    if (vitals.cholesterol?.total) {
      newData.cholesterol = {
        total: vitals.cholesterol.total || '',
        ldl: vitals.cholesterol.ldl || '',
        hdl: vitals.cholesterol.hdl || '',
        triglycerides: vitals.cholesterol.triglycerides || '',
        notes: vitals.cholesterol.notes || ''
      };
    }

    setVitalsData(newData);
  };

  const handleVitalChange = (vitalType, field, value) => {
    setVitalsData(prev => ({
      ...prev,
      [vitalType]: {
        ...prev[vitalType],
        [field]: value
      }
    }));
  };

  const handleNestedVitalChange = (vitalType, subType, field, value) => {
    setVitalsData(prev => ({
      ...prev,
      [vitalType]: {
        ...prev[vitalType],
        [subType]: {
          ...prev[vitalType][subType],
          [field]: value
        }
      }
    }));
  };

  const analyzeVital = async (vitalType, values) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/analyze`, {
        vitalType,
        values
      });

      if (response.data.success) {
        return response.data.data.analysis;
      }
    } catch (error) {
      console.error('Analysis failed:', error);
    }
    return null;
  };

  const saveVitals = async () => {
    setIsLoading(true);
    setAnalysis(null);

    try {
      const payload = {
        bloodPressure: vitalsData.bloodPressure.systolic ? vitalsData.bloodPressure : null,
        bloodSugar: {
          fasting: vitalsData.bloodSugar.fasting.value ? vitalsData.bloodSugar.fasting : null,
          postMeal: vitalsData.bloodSugar.postMeal.value ? vitalsData.bloodSugar.postMeal : null
        },
        weight: vitalsData.weight.value ? vitalsData.weight : null,
        height: vitalsData.height.value ? vitalsData.height : null,
        cholesterol: vitalsData.cholesterol.total ? vitalsData.cholesterol : null
      };

      // Remove null values
      Object.keys(payload).forEach(key => {
        if (payload[key] === null) {
          delete payload[key];
        }
      });

      const response = await axios.post(`${API_BASE_URL}/log`, payload);

      if (response.data.success) {
        setAnalysis(response.data.data.analysis);
        if (onVitalsLogged) {
          onVitalsLogged(response.data.data.vitals, response.data.data.analysis);
        }
      }
    } catch (error) {
      console.error('Failed to save vitals:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const renderAnalysisFeedback = (analysisData) => {
    if (!analysisData) return null;

    const getCategoryColor = (category) => {
      switch (category) {
        case 'normal': return 'text-green-600 bg-green-50 border-green-200';
        case 'warning': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
        case 'alert': return 'text-orange-600 bg-orange-50 border-orange-200';
        case 'danger': return 'text-red-600 bg-red-50 border-red-200';
        case 'emergency': return 'text-red-800 bg-red-100 border-red-300';
        default: return 'text-gray-600 bg-gray-50 border-gray-200';
      }
    };

    const getCategoryIcon = (category) => {
      switch (category) {
        case 'normal': return <CheckCircle size={16} />;
        case 'warning': return <AlertCircle size={16} />;
        case 'alert':
        case 'danger':
        case 'emergency': return <AlertCircle size={16} />;
        default: return <Info size={16} />;
      }
    };

    return (
      <div className="mt-4 space-y-3">
        <h4 className="font-semibold text-gray-800 flex items-center">
          <Activity size={16} className="mr-2" />
          Health Analysis
        </h4>

        {Object.entries(analysisData).map(([key, analysis]) => {
          if (!analysis || typeof analysis !== 'object') return null;

          // Handle nested analysis (like blood sugar)
          if (key === 'bloodSugarAnalysis' && (analysis.fasting || analysis.postMeal)) {
            return (
              <div key={key} className="space-y-2">
                {analysis.fasting && (
                  <div className={`p-3 rounded-lg border ${getCategoryColor(analysis.fasting.category)}`}>
                    <div className="flex items-start space-x-2">
                      {getCategoryIcon(analysis.fasting.category)}
                      <div className="flex-1">
                        <p className="font-medium">Fasting Blood Sugar</p>
                        <p className="text-sm">{analysis.fasting.feedback}</p>
                        {analysis.fasting.suggestions && (
                          <ul className="text-xs mt-2 space-y-1">
                            {analysis.fasting.suggestions.slice(0, 2).map((suggestion, idx) => (
                              <li key={idx}>• {suggestion}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                )}
                {analysis.postMeal && (
                  <div className={`p-3 rounded-lg border ${getCategoryColor(analysis.postMeal.category)}`}>
                    <div className="flex items-start space-x-2">
                      {getCategoryIcon(analysis.postMeal.category)}
                      <div className="flex-1">
                        <p className="font-medium">Post-Meal Blood Sugar</p>
                        <p className="text-sm">{analysis.postMeal.feedback}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          }

          // Handle cholesterol panel
          if (key === 'cholesterolAnalysis' && analysis.results) {
            return (
              <div key={key} className="space-y-2">
                <div className={`p-3 rounded-lg border ${getCategoryColor(analysis.overallRisk)}`}>
                  <p className="font-medium">Cholesterol Panel - Overall Risk: {analysis.overallRisk}</p>
                  {analysis.results.map((result, idx) => (
                    <div key={idx} className="text-sm mt-1">
                      <strong>{result.cholesterolType.toUpperCase()}:</strong> {result.feedback}
                    </div>
                  ))}
                </div>
              </div>
            );
          }

          // Handle standard analysis
          if (analysis.category && analysis.feedback) {
            return (
              <div key={key} className={`p-3 rounded-lg border ${getCategoryColor(analysis.category)}`}>
                <div className="flex items-start space-x-2">
                  {getCategoryIcon(analysis.category)}
                  <div className="flex-1">
                    <p className="font-medium">{key.replace('Analysis', '').replace(/([A-Z])/g, ' $1').trim()}</p>
                    <p className="text-sm">{analysis.feedback}</p>
                    {analysis.suggestions && (
                      <ul className="text-xs mt-2 space-y-1">
                        {analysis.suggestions.slice(0, 2).map((suggestion, idx) => (
                          <li key={idx}>• {suggestion}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            );
          }

          return null;
        })}
      </div>
    );
  };

  const tabs = [
    { id: 'bloodPressure', label: 'Blood Pressure', icon: Heart },
    { id: 'bloodSugar', label: 'Blood Sugar', icon: Droplets },
    { id: 'weight', label: 'Weight & BMI', icon: Weight },
    { id: 'cholesterol', label: 'Cholesterol', icon: Activity }
  ];

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 max-w-md mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-500 to-green-500 text-white px-4 py-3 rounded-t-lg flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Activity size={20} />
          <span className="font-semibold">Daily Vitals Logger</span>
        </div>
        <button onClick={onClose} className="hover:bg-white hover:bg-opacity-20 p-1 rounded">
          ×
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 px-2 py-3 text-xs font-medium transition-colors ${
              activeTab === tab.id
                ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                : 'text-gray-600 hover:text-blue-600'
            }`}
          >
            <tab.icon size={14} className="mx-auto mb-1" />
            <div>{tab.label}</div>
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-4 space-y-4 max-h-96 overflow-y-auto">
        {/* Blood Pressure Tab */}
        {activeTab === 'bloodPressure' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Systolic (mmHg)
                </label>
                <input
                  type="number"
                  value={vitalsData.bloodPressure.systolic}
                  onChange={(e) => handleVitalChange('bloodPressure', 'systolic', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  placeholder="120"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Diastolic (mmHg)
                </label>
                <input
                  type="number"
                  value={vitalsData.bloodPressure.diastolic}
                  onChange={(e) => handleVitalChange('bloodPressure', 'diastolic', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  placeholder="80"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Pulse (bpm)
              </label>
              <input
                type="number"
                value={vitalsData.bloodPressure.pulse}
                onChange={(e) => handleVitalChange('bloodPressure', 'pulse', e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                placeholder="72"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes
              </label>
              <textarea
                value={vitalsData.bloodPressure.notes}
                onChange={(e) => handleVitalChange('bloodPressure', 'notes', e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                rows="2"
                placeholder="Any observations..."
              />
            </div>
          </div>
        )}

        {/* Blood Sugar Tab */}
        {activeTab === 'bloodSugar' && (
          <div className="space-y-4">
            <div>
              <h4 className="font-medium text-gray-800 mb-2">Fasting Blood Sugar</h4>
              <div className="space-y-2">
                <input
                  type="number"
                  value={vitalsData.bloodSugar.fasting.value}
                  onChange={(e) => handleNestedVitalChange('bloodSugar', 'fasting', 'value', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  placeholder="Blood sugar (mg/dL)"
                />
                <textarea
                  value={vitalsData.bloodSugar.fasting.notes}
                  onChange={(e) => handleNestedVitalChange('bloodSugar', 'fasting', 'notes', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  rows="2"
                  placeholder="Notes..."
                />
              </div>
            </div>

            <div>
              <h4 className="font-medium text-gray-800 mb-2">Post-Meal Blood Sugar</h4>
              <div className="space-y-2">
                <input
                  type="number"
                  value={vitalsData.bloodSugar.postMeal.value}
                  onChange={(e) => handleNestedVitalChange('bloodSugar', 'postMeal', 'value', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  placeholder="Blood sugar (mg/dL)"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={vitalsData.bloodSugar.postMeal.mealType}
                    onChange={(e) => handleNestedVitalChange('bloodSugar', 'postMeal', 'mealType', e.target.value)}
                    className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="dinner">Dinner</option>
                    <option value="snack">Snack</option>
                  </select>
                  <input
                    type="number"
                    value={vitalsData.bloodSugar.postMeal.hoursAfterMeal}
                    onChange={(e) => handleNestedVitalChange('bloodSugar', 'postMeal', 'hoursAfterMeal', e.target.value)}
                    className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                    placeholder="Hours after"
                    min="0.5"
                    max="6"
                    step="0.5"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Weight Tab */}
        {activeTab === 'weight' && (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Weight
              </label>
              <div className="flex space-x-2">
                <input
                  type="number"
                  value={vitalsData.weight.value}
                  onChange={(e) => handleVitalChange('weight', 'value', e.target.value)}
                  className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm"
                  placeholder="70"
                />
                <select
                  value={vitalsData.weight.unit}
                  onChange={(e) => handleVitalChange('weight', 'unit', e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                >
                  <option value="kg">kg</option>
                  <option value="lbs">lbs</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Height
              </label>
              <div className="flex space-x-2">
                <input
                  type="number"
                  value={vitalsData.height.value}
                  onChange={(e) => handleVitalChange('height', 'value', e.target.value)}
                  className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm"
                  placeholder="170"
                />
                <select
                  value={vitalsData.height.unit}
                  onChange={(e) => handleVitalChange('height', 'unit', e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                >
                  <option value="cm">cm</option>
                  <option value="inches">inches</option>
                </select>
              </div>
            </div>
            {vitalsData.weight.value && vitalsData.height.value && (
              <div className="bg-blue-50 p-3 rounded-lg">
                <p className="text-sm text-blue-800">
                  Calculated BMI: {
                    (() => {
                      const weightInKg = vitalsData.weight.unit === 'lbs'
                        ? vitalsData.weight.value * 0.453592
                        : vitalsData.weight.value;
                      const heightInM = vitalsData.height.unit === 'inches'
                        ? vitalsData.height.value * 0.0254
                        : vitalsData.height.value / 100;
                      return (weightInKg / (heightInM ** 2)).toFixed(1);
                    })()
                  }
                </p>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes
              </label>
              <textarea
                value={vitalsData.weight.notes}
                onChange={(e) => handleVitalChange('weight', 'notes', e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                rows="2"
                placeholder="Weight changes, exercise notes..."
              />
            </div>
          </div>
        )}

        {/* Cholesterol Tab */}
        {activeTab === 'cholesterol' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Total (mg/dL)
                </label>
                <input
                  type="number"
                  value={vitalsData.cholesterol.total}
                  onChange={(e) => handleVitalChange('cholesterol', 'total', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  placeholder="200"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  LDL (mg/dL)
                </label>
                <input
                  type="number"
                  value={vitalsData.cholesterol.ldl}
                  onChange={(e) => handleVitalChange('cholesterol', 'ldl', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  placeholder="100"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  HDL (mg/dL)
                </label>
                <input
                  type="number"
                  value={vitalsData.cholesterol.hdl}
                  onChange={(e) => handleVitalChange('cholesterol', 'hdl', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  placeholder="50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Triglycerides
                </label>
                <input
                  type="number"
                  value={vitalsData.cholesterol.triglycerides}
                  onChange={(e) => handleVitalChange('cholesterol', 'triglycerides', e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  placeholder="150"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes
              </label>
              <textarea
                value={vitalsData.cholesterol.notes}
                onChange={(e) => handleVitalChange('cholesterol', 'notes', e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                rows="2"
                placeholder="Lab name, test type..."
              />
            </div>
          </div>
        )}

        {/* Analysis Results */}
        {analysis && renderAnalysisFeedback(analysis)}
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 p-4">
        <button
          onClick={saveVitals}
          disabled={isLoading}
          className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white rounded-lg px-4 py-2 font-medium flex items-center justify-center space-x-2"
        >
          {isLoading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <Save size={16} />
              <span>Save & Analyze</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default VitalsLogger;