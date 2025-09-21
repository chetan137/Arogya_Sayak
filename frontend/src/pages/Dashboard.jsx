import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';
import axios from 'axios';
import HealthDataForm from '../components/HealthDataForm';
import ChatBot from '../components/ChatBot';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [nearbyWorkers, setNearbyWorkers] = useState([]);
  const [connectedWorkers, setConnectedWorkers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showWorkers, setShowWorkers] = useState(false);
  const [showHealthForm, setShowHealthForm] = useState(false);
  const [healthRecords, setHealthRecords] = useState([
    // Demo data for blood sugar and vital signs
    {
      _id: 'demo1',
      recordType: 'vitals',
      recordDate: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000), // 6 days ago
      vitals: {
        bloodSugar: {
          fasting: 95,
          postMeal: 135,
          random: 110
        },
        heartRate: 72,
        temperature: 98.6
      }
    },
    {
      _id: 'demo2',
      recordType: 'vitals',
      recordDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
      vitals: {
        bloodSugar: {
          fasting: 88,
          postMeal: 128,
          random: 105
        },
        heartRate: 68,
        temperature: 98.4
      }
    },
    {
      _id: 'demo3',
      recordType: 'vitals',
      recordDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), // 4 days ago
      vitals: {
        bloodSugar: {
          fasting: 102,
          postMeal: 145,
          random: 118
        },
        heartRate: 75,
        temperature: 98.8
      }
    },
    {
      _id: 'demo4',
      recordType: 'vitals',
      recordDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
      vitals: {
        bloodSugar: {
          fasting: 92,
          postMeal: 132,
          random: 108
        },
        heartRate: 70,
        temperature: 98.5
      }
    },
    {
      _id: 'demo5',
      recordType: 'vitals',
      recordDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
      vitals: {
        bloodSugar: {
          fasting: 98,
          postMeal: 138,
          random: 115
        },
        heartRate: 73,
        temperature: 98.7
      }
    },
    {
      _id: 'demo6',
      recordType: 'vitals',
      recordDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
      vitals: {
        bloodSugar: {
          fasting: 90,
          postMeal: 125,
          random: 102
        },
        heartRate: 69,
        temperature: 98.3
      }
    },
    {
      _id: 'demo7',
      recordType: 'vitals',
      recordDate: new Date(), // Today
      vitals: {
        bloodSugar: {
          fasting: 94,
          postMeal: 130,
          random: 112
        },
        heartRate: 71,
        temperature: 98.6
      }
    }
  ]);

  // Health reminder system state
  const [healthReminder, setHealthReminder] = useState(null);
  const [reminderVisible, setReminderVisible] = useState(false);
  const reminderIntervalRef = useRef(null);
  const reminderTimeoutRef = useRef(null);

  // Health reminders data
  const healthReminders = [
    "Have you eaten your breakfast? 🍳",
    "Drink a glass of water 💧",
    "Stretch your legs for 1 minute 🧘",
    "Check your posture 👀",
    "Take a deep breath 🌿",
    "Have you taken your medicines today? 💊",
    "Time for a quick walk? 🚶‍♂️",
    "Check your blood pressure 🩺",
    "Wash your hands properly 🧼",
    "Get some fresh air ☀️",
    "Take a 5-minute break from screen 📱",
    "Do some light exercises 💪",
    "Check your blood sugar levels 🩸",
    "Maintain good hygiene 🧽",
    "Eat some fruits or vegetables 🥗",
    "Stand up and move around 🏃‍♀️",
    "Practice gratitude for 1 minute 🙏",
    "Check if you're sitting properly 💺",
    "Time to relax your eyes 👁️",
    "Have you smiled today? 😊",
    "Take your vitamins 🍊",
    "Do some breathing exercises 🫁",
    "Check your weight ⚖️",
    "Stay hydrated throughout the day 🥤",
    "Take care of your mental health 🧠",
    "Get enough sleep tonight 😴",
    "Eat mindfully and slowly 🍽️",
    "Practice good dental hygiene 🦷",
    "Listen to your body signals 👂",
    "Stay positive and motivated! ✨"
  ];

  // Configurable reminder interval (in milliseconds)
  const REMINDER_INTERVAL = 60000; // 1 minute (configurable)
  const REMINDER_DISPLAY_TIME = 7000; // 7 seconds
  const [latestVitals, setLatestVitals] = useState(null);
  const threeContainerRef = useRef(null);
  const [chartTimeRange, setChartTimeRange] = useState('7d'); // 1d, 7d, 30d
  const [selectedMetric, setSelectedMetric] = useState('all');

  // Redirect users based on their role
  useEffect(() => {
    if (user) {
      if (user.role === 'worker') {
        navigate('/asha/dashboard');
      } else if (user.role === 'admin') {
        navigate('/admin/dashboard');
      }
    }
  }, [user, navigate]);

  const handleLogout = () => {
    logout();
  };

  // Find nearby ASHA workers based on user's location and language
  const findNearbyWorkers = async () => {
    if (!user?.location?.state || !user?.language) {
      alert('Please complete your profile with location and language information first.');
      navigate('/profile');
      return;
    }

    setLoading(true);
    try {
      // Get workers matching user's state and language
      const response = await axios.get('http://localhost:5000/api/worker', {
        params: {
          state: user.location.state,
          isActive: true
        }
      });

      console.log('API Response:', response.data);
      console.log('All workers found:', response.data.workers);
      console.log('User location:', user.location);
      console.log('User language:', user.language);

      // Show all workers first, then filter if needed
      const allWorkers = response.data.workers || [];

      // Map user language to worker language format
      let userWorkerLanguage = 'english';
      switch (user.language) {
        case 'en': userWorkerLanguage = 'english'; break;
        case 'hi': userWorkerLanguage = 'hindi'; break;
        case 'mr': userWorkerLanguage = 'marathi'; break;
        case 'bn': userWorkerLanguage = 'bengali'; break;
        case 'te': userWorkerLanguage = 'telugu'; break;
        case 'ta': userWorkerLanguage = 'tamil'; break;
        case 'gu': userWorkerLanguage = 'gujarati'; break;
        case 'kn': userWorkerLanguage = 'kannada'; break;
        case 'ml': userWorkerLanguage = 'malayalam'; break;
        case 'pa': userWorkerLanguage = 'punjabi'; break;
        case 'or': userWorkerLanguage = 'odia'; break;
        case 'as': userWorkerLanguage = 'assamese'; break;
        case 'ur': userWorkerLanguage = 'urdu'; break;
        default: userWorkerLanguage = 'english';
      }

      console.log('Mapped user language:', userWorkerLanguage);

      // Filter workers by language match (more lenient filtering)
      const matchingWorkers = allWorkers.filter(worker => {
        console.log('Worker languages:', worker.languages);

        // If worker has no languages defined, include them
        if (!worker.languages || worker.languages.length === 0) {
          return true;
        }

        // Check if worker speaks the user's language
        return worker.languages.includes(userWorkerLanguage) || worker.languages.includes('english');
      });

      console.log('Language-matched workers:', matchingWorkers);

      // Further filter by district if available
      const nearestWorkers = user.location && user.location.district
        ? matchingWorkers.filter(worker =>
            worker.district && worker.district.toLowerCase().includes(user.location.district.toLowerCase())
          )
        : matchingWorkers;

      console.log('District-filtered workers:', nearestWorkers);

      // Use all workers if no matches found, otherwise use filtered results
      const finalWorkers = nearestWorkers.length > 0 ? nearestWorkers : (matchingWorkers.length > 0 ? matchingWorkers : allWorkers);

      console.log('Final workers to display:', finalWorkers);

      setNearbyWorkers(finalWorkers);
      setShowWorkers(true);
    } catch (error) {
      console.error('Error finding nearby workers:', error);
      alert('Error finding nearby workers. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Connect to a worker
  const connectToWorker = async (workerId) => {
    try {
      await axios.post(`http://localhost:5000/api/worker/${workerId}/connect`);
      alert('Successfully connected to ASHA worker!');

      // Update the connected workers list
      const connectedWorker = nearbyWorkers.find(w => w._id === workerId);
      if (connectedWorker) {
        setConnectedWorkers(prev => [...prev, connectedWorker]);
      }

      // Remove from nearby workers
      setNearbyWorkers(prev => prev.filter(w => w._id !== workerId));
    } catch (error) {
      console.error('Error connecting to worker:', error);
      alert(error.response?.data?.message || 'Error connecting to worker. Please try again.');
    }
  };

  // Disconnect from a worker
  const disconnectFromWorker = async (workerId) => {
    try {
      await axios.delete(`http://localhost:5000/api/worker/${workerId}/connect`);
      alert('Successfully disconnected from ASHA worker.');

      // Remove from connected workers
      setConnectedWorkers(prev => prev.filter(w => w._id !== workerId));
    } catch (error) {
      console.error('Error disconnecting from worker:', error);
      alert('Error disconnecting from worker. Please try again.');
    }
  };

  // Load connected workers and health data on component mount
  useEffect(() => {
    const loadConnectedWorkers = async () => {
      try {
        // Load all workers to check connections
        const response = await axios.get('http://localhost:5000/api/worker');
        const workers = response.data.workers || [];

        console.log('All workers:', workers);
        console.log('Current user ID:', user._id);

        // Find workers that are connected to this user
        const userConnectedWorkers = workers.filter(worker => {
          console.log('Worker:', worker.name, 'Connected Users:', worker.connectedUsers);

          // Check if connectedUsers array exists and includes current user
          if (worker.connectedUsers && Array.isArray(worker.connectedUsers)) {
            return worker.connectedUsers.some(connectedUserId => {
              // Handle both string and ObjectId comparisons
              const connectedUserStr = connectedUserId.toString();
              const currentUserStr = user._id.toString();
              return connectedUserStr === currentUserStr;
            });
          }
          return false;
        });

        console.log('Filtered connected workers:', userConnectedWorkers);
        setConnectedWorkers(userConnectedWorkers);

        // If no workers found, let's also check from the connectToWorker calls
        if (userConnectedWorkers.length === 0) {
          console.log('No connected workers found, checking stored connections...');
          // You might have local connections that haven't been persisted properly
        }
      } catch (error) {
        console.error('Error loading connected workers:', error);
        // Show user-friendly error
        alert('Unable to load connected workers. Please try refreshing the page.');
      }
    };

    const loadHealthData = async () => {
      try {
        console.log('Loading health data for user:', user._id);

        // Load recent health records with authentication
        const recordsResponse = await axios.get('http://localhost:5000/api/health/records', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });

        console.log('Health records response:', recordsResponse.data);
        const records = recordsResponse.data.records || [];
        setHealthRecords(records);
        console.log('Health records set:', records);

        // Load latest vitals
        try {
          const vitalsResponse = await axios.get('http://localhost:5000/api/health/vitals/latest', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });
          console.log('Vitals response:', vitalsResponse.data);
          setLatestVitals(vitalsResponse.data.vitals);
        } catch (vitalsError) {
          console.log('No vitals found, using latest record vitals');
          // If vitals endpoint fails, use the latest record's vitals
          if (records.length > 0) {
            setLatestVitals(records[0].vitals);
          }
        }
      } catch (error) {
        console.error('Error loading health data:', error);

        // If the main API fails, try alternative approach
        console.log('Trying alternative health data loading...');
        try {
          const response = await axios.get(`http://localhost:5000/api/health/records/${user._id}`, {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          });
          console.log('Alternative health records:', response.data);
          setHealthRecords(response.data.records || []);
        } catch (altError) {
          console.error('Alternative loading also failed:', altError);
        }
      }
    };

    if (user && user.role === 'user') {
      loadConnectedWorkers();
      loadHealthData();
    }
  }, [user]);

  // Set language based on user preference from database
  useEffect(() => {
    if (user?.language) {
      // Map user language preferences to i18n language codes
      const languageMap = {
        'hindi': 'hi',
        'english': 'en',
        'marathi': 'mr',
        'bengali': 'bn',
        'telugu': 'te',
        'tamil': 'ta',
        'gujarati': 'gu',
        'kannada': 'kn',
        'malayalam': 'ml',
        'punjabi': 'pa',
        'odia': 'or',
        'assamese': 'as',
        'urdu': 'ur',
        'sanskrit': 'sa',
        'nepali': 'ne',
        'sinhala': 'si',
        'myanmar': 'my'
      };

      const languageCode = languageMap[user.language.toLowerCase()] || 'en';

      if (i18n.language !== languageCode) {
        i18n.changeLanguage(languageCode);
        console.log(`Language changed to: ${languageCode} based on user preference: ${user.language}`);
      }
    }
  }, [user?.language]);

  // Health reminder functions
  const showRandomReminder = () => {
    const randomIndex = Math.floor(Math.random() * healthReminders.length);
    const selectedReminder = healthReminders[randomIndex];

    setHealthReminder(selectedReminder);
    setReminderVisible(true);

    // Auto-hide reminder after specified time
    reminderTimeoutRef.current = setTimeout(() => {
      hideReminder();
    }, REMINDER_DISPLAY_TIME);
  };

  const hideReminder = () => {
    setReminderVisible(false);
    setHealthReminder(null);
    if (reminderTimeoutRef.current) {
      clearTimeout(reminderTimeoutRef.current);
    }
  };

  // Start health reminder system
  useEffect(() => {
    if (user && user.role === 'user') {
      // Start reminder interval
      reminderIntervalRef.current = setInterval(() => {
        showRandomReminder();
      }, REMINDER_INTERVAL);

      // Show first reminder after 30 seconds of login
      const initialTimeout = setTimeout(() => {
        showRandomReminder();
      }, 30000);

      return () => {
        // Cleanup intervals and timeouts
        if (reminderIntervalRef.current) {
          clearInterval(reminderIntervalRef.current);
        }
        if (reminderTimeoutRef.current) {
          clearTimeout(reminderTimeoutRef.current);
        }
        clearTimeout(initialTimeout);
      };
    }
  }, [user]);

  // Handle health data form submission
  const handleHealthDataSave = (savedData) => {
    setHealthRecords(prev => [savedData.record, ...prev]);
    setLatestVitals(savedData.record.vitals);
    setShowHealthForm(false);
  };

  // Calculate health score based on recent vitals
  const calculateHealthScore = () => {
    if (!latestVitals) return 85; // Default score

    let score = 100;

    // Blood pressure scoring
    if (latestVitals.bloodPressure?.systolic) {
      if (latestVitals.bloodPressure.systolic > 140 || latestVitals.bloodPressure.systolic < 90) score -= 15;
      else if (latestVitals.bloodPressure.systolic > 130 || latestVitals.bloodPressure.systolic < 100) score -= 10;
    }

    // Heart rate scoring
    if (latestVitals.heartRate) {
      if (latestVitals.heartRate > 100 || latestVitals.heartRate < 60) score -= 10;
      else if (latestVitals.heartRate > 90 || latestVitals.heartRate < 70) score -= 5;
    }

    // Blood sugar scoring
    if (latestVitals.bloodSugar?.fasting) {
      if (latestVitals.bloodSugar.fasting > 126) score -= 15;
      else if (latestVitals.bloodSugar.fasting > 100) score -= 10;
    }

    // BMI scoring
    if (latestVitals.weight && latestVitals.height) {
      const bmi = latestVitals.weight / ((latestVitals.height/100) ** 2);
      if (bmi > 30 || bmi < 18.5) score -= 10;
      else if (bmi > 25 || bmi < 20) score -= 5;
    }

    return Math.max(score, 0);
  };

  // Handle SOS emergency
  const handleSOS = async () => {
    try {
      // Create emergency notification for all connected workers
      for (const worker of connectedWorkers) {
        await axios.post('http://localhost:5000/api/notifications', {
          workerId: worker._id,
          type: 'emergency',
          title: '🆘 EMERGENCY - Immediate Attention Required',
          message: `${user.name} has triggered an emergency alert. Critical vital signs detected. Location: ${user.location?.district || 'Not specified'}, ${user.location?.state || 'Not specified'}`,
          data: {
            userId: user._id,
            urgency: 'emergency',
            actionRequired: true,
            vitals: latestVitals,
            userLocation: user.location,
            userPhone: user.phone,
            timestamp: new Date().toISOString()
          }
        });
      }

      // Show emergency contacts
      const emergencyServices = [
        { name: 'Ambulance', number: '108', type: 'Medical Emergency' },
        { name: 'Police', number: '100', type: 'Police Emergency' },
        { name: 'Fire Service', number: '101', type: 'Fire Emergency' },
        { name: 'Women Helpline', number: '1091', type: 'Women Safety' }
      ];

      const contactList = emergencyServices.map(service =>
        `${service.name}: ${service.number} (${service.type})`
      ).join('\n');

      const userInfo = `
Your Information:
Name: ${user.name}
Location: ${user.location?.district || 'Not specified'}, ${user.location?.state || 'Not specified'}
Phone: ${user.phone || 'Not provided'}

Critical Health Parameters:
${latestVitals.bloodPressure?.systolic > 140 ? `⚠️ High Blood Pressure: ${latestVitals.bloodPressure.systolic}/${latestVitals.bloodPressure.diastolic}` : ''}
${latestVitals.heartRate > 100 ? `⚠️ High Heart Rate: ${latestVitals.heartRate} BPM` : ''}
${latestVitals.temperature > 100.4 ? `⚠️ High Temperature: ${latestVitals.temperature}°F` : ''}
${latestVitals.bloodSugar?.fasting > 126 ? `⚠️ High Blood Sugar: ${latestVitals.bloodSugar.fasting} mg/dL` : ''}

Emergency Services:
${contactList}

Your connected ASHA workers have been notified automatically.
      `;

      alert(`🆘 EMERGENCY ALERT SENT!\n\n${userInfo}`);

    } catch (error) {
      console.error('Error sending SOS alert:', error);
      alert('⚠️ Error sending emergency alert. Please call 108 directly for medical emergency.');
    }
  };

  // Enhanced chart rendering functions with time range support
  const renderEnhancedBloodPressureChart = () => {
    console.log('Rendering blood pressure chart...');
    console.log('Health records for chart:', healthRecords);

    // Use all health records if available, regardless of filtering for now
    let data = healthRecords.filter(record => {
      const hasBP = record.vitals?.bloodPressure?.systolic || record.vitals?.bloodPressure?.diastolic;
      console.log('Record has BP:', hasBP, record);
      return hasBP;
    });

    // If no data with current filter, try less strict filtering
    if (data.length === 0) {
      data = healthRecords.filter(record => record.vitals && Object.keys(record.vitals).length > 0);
      console.log('Using less strict filtering, found:', data.length, 'records');
    }

    console.log('Blood pressure chart data:', data);

    if (data.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-gray-500 bg-gray-50 rounded-lg">
          <svg className="w-16 h-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
          </svg>
          <p className="text-lg font-medium text-gray-700 mb-2">No Blood Pressure Data Found</p>
          <p className="text-sm text-gray-500 text-center mb-2">
            Total health records: {healthRecords.length}
          </p>
          <p className="text-sm text-gray-500 text-center">
            {healthRecords.length > 0
              ? 'Your records exist but may not contain blood pressure data'
              : 'Start recording your blood pressure to see trends here'
            }
          </p>
          <div className="flex space-x-2 mt-4">
            <button
              onClick={() => setShowHealthForm(true)}
              className="px-4 py-2 bg-emerald-500 text-white rounded-md hover:bg-emerald-600 text-sm"
            >
              Add Health Data
            </button>
            <button
              onClick={() => {
                console.log('All health records:', healthRecords);
                console.log('Sample record structure:', healthRecords[0]);
                alert(`Debug: Found ${healthRecords.length} health records. Check console for details.`);
              }}
              className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 text-sm"
            >
              🔍 Debug Data
            </button>
          </div>
        </div>
      );
    }

    const systolicValues = data.map(d => d.vitals?.bloodPressure?.systolic || 0).filter(v => v > 0);
    const diastolicValues = data.map(d => d.vitals?.bloodPressure?.diastolic || 0).filter(v => v > 0);

    const maxSystolic = systolicValues.length > 0 ? Math.max(...systolicValues) : 140;
    const minSystolic = systolicValues.length > 0 ? Math.min(...systolicValues) : 80;
    const maxDiastolic = diastolicValues.length > 0 ? Math.max(...diastolicValues) : 90;
    const minDiastolic = diastolicValues.length > 0 ? Math.min(...diastolicValues) : 60;

    return (
      <div className="space-y-4">
        <div className="text-xs text-gray-500 mb-2">
          Showing {data.length} record(s) with blood pressure data
        </div>
        {data.slice(0, 10).map((record, index) => {
          const systolic = record.vitals?.bloodPressure?.systolic || 0;
          const diastolic = record.vitals?.bloodPressure?.diastolic || 0;
          const date = new Date(record.recordDate || record.createdAt || Date.now()).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });

          console.log('Rendering BP record:', { systolic, diastolic, date });

          return (
            <div key={index} className="flex items-center space-x-3">
              <div className="w-16 text-xs text-gray-600">{date}</div>
              <div className="flex-1 flex items-center space-x-2">
                {systolic > 0 && (
                  <div
                    className={`h-6 rounded flex items-center justify-center text-white text-xs font-medium ${
                      systolic > 140 ? 'bg-red-500' : systolic > 130 ? 'bg-yellow-500' : 'bg-green-500'
                    }`}
                    style={{ width: `${Math.max((systolic - 80) * 1.5, 40)}px`, minWidth: '40px' }}
                  >
                    {systolic}
                  </div>
                )}
                {diastolic > 0 && (
                  <div
                    className={`h-4 rounded flex items-center justify-center text-white text-xs ${
                      diastolic > 90 ? 'bg-red-400' : diastolic > 80 ? 'bg-yellow-400' : 'bg-green-400'
                    }`}
                    style={{ width: `${Math.max((diastolic - 40) * 1.5, 30)}px`, minWidth: '30px' }}
                  >
                    {diastolic}
                  </div>
                )}
                {systolic === 0 && diastolic === 0 && (
                  <div className="text-xs text-gray-400">No data</div>
                )}
              </div>
            </div>
          );
        })}
        <div className="text-xs text-gray-500 mt-2">
          <span className="inline-block w-4 h-4 bg-red-500 rounded mr-1"></span>Systolic
          <span className="inline-block w-4 h-4 bg-red-300 rounded mr-1 ml-4"></span>Diastolic
        </div>
      </div>
    );
  };

  const renderEnhancedWeightChart = () => {
    console.log('Rendering weight chart...');

    // Use all health records with weight data
    let data = healthRecords.filter(record => {
      const hasWeight = record.vitals?.weight;
      console.log('Record has weight:', hasWeight, record);
      return hasWeight;
    });

    console.log('Weight chart data:', data);

    if (data.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-gray-500 bg-gray-50 rounded-lg">
          <svg className="w-16 h-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
          </svg>
          <p className="text-lg font-medium text-gray-700 mb-2">No Weight Data Found</p>
          <p className="text-sm text-gray-500 text-center mb-2">
            Total health records: {healthRecords.length}
          </p>
          <p className="text-sm text-gray-500 text-center">
            {healthRecords.length > 0
              ? 'Your records exist but may not contain weight data'
              : 'Start recording your weight to see trends here'
            }
          </p>
          <div className="flex space-x-2 mt-4">
            <button
              onClick={() => setShowHealthForm(true)}
              className="px-4 py-2 bg-emerald-500 text-white rounded-md hover:bg-emerald-600 text-sm"
            >
              Add Health Data
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="text-xs text-gray-500 mb-2">
          Showing {data.length} record(s) with weight data
        </div>
        {data.slice(0, 10).map((record, index) => {
          const weight = record.vitals?.weight || 0;
          const height = record.vitals?.height || 0;
          const bmi = height > 0 ? (weight / ((height/100) ** 2)).toFixed(1) : null;
          const date = new Date(record.recordDate || record.createdAt || Date.now()).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });

          console.log('Rendering weight record:', { weight, height, bmi, date });

          return (
            <div key={index} className="flex items-center space-x-3">
              <div className="w-16 text-xs text-gray-600">{date}</div>
              <div className="flex-1 flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <div
                    className="bg-green-500 h-6 rounded flex items-center justify-center text-white text-xs font-medium px-2"
                  >
                    {weight} kg
                  </div>
                  {bmi && (
                    <div
                      className={`h-6 rounded flex items-center justify-center text-white text-xs font-medium px-2 ${
                        bmi < 18.5 ? 'bg-blue-500' :
                        bmi < 25 ? 'bg-green-500' :
                        bmi < 30 ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                    >
                      BMI: {bmi}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderEnhancedBloodSugarChart = () => {
    const data = getFilteredData('bloodSugar')
      .filter(record => record.vitals?.bloodSugar?.fasting || record.vitals?.bloodSugar?.random);

    if (data.length === 0) {
      return (
        <div className="flex items-center justify-center h-full text-gray-500">
          <p>{t('dashboard.charts.noDataAvailable')}</p>
        </div>
      );
    }

    // Prepare data for line graph
    const chartData = data.map((record, index) => ({
      date: new Date(record.recordDate),
      fasting: record.vitals.bloodSugar?.fasting || null,
      postMeal: record.vitals.bloodSugar?.postMeal || null,
      random: record.vitals.bloodSugar?.random || null,
      index
    })).sort((a, b) => a.date - b.date);

    const chartWidth = 600;
    const chartHeight = 180;
    const margin = { top: 20, right: 80, bottom: 40, left: 50 };
    const innerWidth = chartWidth - margin.left - margin.right;
    const innerHeight = chartHeight - margin.top - margin.bottom;

    // Calculate scales
    const maxValue = Math.max(...chartData.flatMap(d => [d.fasting, d.postMeal, d.random].filter(v => v !== null))) || 200;
    const minValue = Math.min(...chartData.flatMap(d => [d.fasting, d.postMeal, d.random].filter(v => v !== null))) || 70;
    const yScale = (value) => innerHeight - ((value - minValue) / (maxValue - minValue)) * innerHeight;
    const xScale = (index) => (index / (chartData.length - 1)) * innerWidth;

    // Create path strings for lines
    const createPath = (type) => {
      const points = chartData
        .map((d, i) => d[type] ? `${xScale(i)},${yScale(d[type])}` : null)
        .filter(p => p !== null);
      return points.length > 1 ? `M ${points.join(' L ')}` : '';
    };

    return (
      <div className="space-y-4">
        {/* SVG Line Graph */}
        <div className="w-full overflow-x-auto">
          <svg width={chartWidth} height={chartHeight} className="bg-gray-50 rounded">
            {/* Grid lines */}
            <defs>
              <pattern id="grid" width="40" height="30" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 30" fill="none" stroke="#e5e7eb" strokeWidth="1"/>
              </pattern>
            </defs>
            <rect width={chartWidth} height={chartHeight} fill="url(#grid)" />

            <g transform={`translate(${margin.left},${margin.top})`}>
              {/* Normal range background */}
              <rect
                x="0"
                y={yScale(140)}
                width={innerWidth}
                height={yScale(70) - yScale(140)}
                fill="rgba(34, 197, 94, 0.1)"
              />

              {/* Reference lines */}
              <line x1="0" y1={yScale(100)} x2={innerWidth} y2={yScale(100)} stroke="#fbbf24" strokeWidth="2" strokeDasharray="5,5" />
              <line x1="0" y1={yScale(126)} x2={innerWidth} y2={yScale(126)} stroke="#ef4444" strokeWidth="2" strokeDasharray="5,5" />
              <line x1="0" y1={yScale(140)} x2={innerWidth} y2={yScale(140)} stroke="#f97316" strokeWidth="2" strokeDasharray="5,5" />

              {/* Data lines */}
              {createPath('fasting') && (
                <path d={createPath('fasting')} fill="none" stroke="#3b82f6" strokeWidth="3" />
              )}
              {createPath('postMeal') && (
                <path d={createPath('postMeal')} fill="none" stroke="#ef4444" strokeWidth="3" />
              )}
              {createPath('random') && (
                <path d={createPath('random')} fill="none" stroke="#8b5cf6" strokeWidth="3" />
              )}

              {/* Data points */}
              {chartData.map((d, i) => (
                <g key={i}>
                  {d.fasting && (
                    <circle cx={xScale(i)} cy={yScale(d.fasting)} r="4" fill="#3b82f6" stroke="white" strokeWidth="2" />
                  )}
                  {d.postMeal && (
                    <circle cx={xScale(i)} cy={yScale(d.postMeal)} r="4" fill="#ef4444" stroke="white" strokeWidth="2" />
                  )}
                  {d.random && (
                    <circle cx={xScale(i)} cy={yScale(d.random)} r="4" fill="#8b5cf6" stroke="white" strokeWidth="2" />
                  )}
                </g>
              ))}

              {/* X-axis labels */}
              {chartData.map((d, i) => (
                <text
                  key={i}
                  x={xScale(i)}
                  y={innerHeight + 20}
                  textAnchor="middle"
                  fontSize="12"
                  fill="#6b7280"
                >
                  {d.date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                </text>
              ))}

              {/* Y-axis labels */}
              {[70, 100, 126, 140, 200].map(value => (
                <text
                  key={value}
                  x="-10"
                  y={yScale(value) + 5}
                  textAnchor="end"
                  fontSize="12"
                  fill="#6b7280"
                >
                  {value}
                </text>
              ))}
            </g>

            {/* Legend */}
            <g transform={`translate(${chartWidth - 75}, 30)`}>
              <rect x="0" y="0" width="70" height="80" fill="white" stroke="#e5e7eb" rx="4" />
              <line x1="10" y1="15" x2="25" y2="15" stroke="#3b82f6" strokeWidth="3" />
              <text x="30" y="19" fontSize="11" fill="#374151">{t('dashboard.charts.fasting')}</text>
              <line x1="10" y1="35" x2="25" y2="35" stroke="#ef4444" strokeWidth="3" />
              <text x="30" y="39" fontSize="11" fill="#374151">{t('dashboard.charts.postMeal')}</text>
              <line x1="10" y1="55" x2="25" y2="55" stroke="#8b5cf6" strokeWidth="3" />
              <text x="30" y="59" fontSize="11" fill="#374151">{t('dashboard.charts.random')}</text>
            </g>
          </svg>
        </div>

        {/* Data summary */}
        <div className="space-y-2">
          {data.slice(0, 3).map((record, index) => {
            const fasting = record.vitals.bloodSugar?.fasting;
            const random = record.vitals.bloodSugar?.random;
            const postMeal = record.vitals.bloodSugar?.postMeal;
            const date = new Date(record.recordDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });

            return (
              <div key={index} className="flex items-center space-x-3">
                <div className="w-16 text-xs text-gray-600">{date}</div>
                <div className="flex-1 flex items-center space-x-2">
                  {fasting && (
                    <div
                      className={`h-6 rounded flex items-center justify-center text-white text-xs font-medium px-2 ${
                        fasting > 126 ? 'bg-red-500' : fasting > 100 ? 'bg-yellow-500' : 'bg-green-500'
                      }`}
                    >
                      F: {fasting}
                    </div>
                  )}
                  {postMeal && (
                    <div
                      className={`h-6 rounded flex items-center justify-center text-white text-xs font-medium px-2 ${
                        postMeal > 200 ? 'bg-red-500' : postMeal > 140 ? 'bg-yellow-500' : 'bg-green-500'
                      }`}
                    >
                      PM: {postMeal}
                    </div>
                  )}
                  {random && (
                    <div
                      className={`h-6 rounded flex items-center justify-center text-white text-xs font-medium px-2 ${
                        random > 200 ? 'bg-red-500' : random > 140 ? 'bg-yellow-500' : 'bg-green-500'
                      }`}
                    >
                      R: {random}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div className="text-xs text-gray-500 mt-2">
            F: {t('dashboard.charts.fasting')}, PM: {t('dashboard.charts.postMeal')}, R: {t('dashboard.charts.random')} ({t('dashboard.vitals.mgdl')}) • {t('dashboard.healthStatus.normal')}: 70-100 (F), &lt;140 (PM)
          </div>
        </div>
      </div>
    );
  };

  const renderEnhancedVitalSignsChart = () => {
    const data = getFilteredData('heartRate')
      .filter(record => record.vitals?.heartRate || record.vitals?.temperature);

    if (data.length === 0) {
      return (
        <div className="flex items-center justify-center h-full text-gray-500">
          <p>{t('dashboard.charts.noDataAvailable')}</p>
        </div>
      );
    }

    // Prepare data for dual-axis line graph
    const chartData = data.map((record, index) => ({
      date: new Date(record.recordDate),
      heartRate: record.vitals.heartRate || null,
      temperature: record.vitals.temperature || null,
      index
    })).sort((a, b) => a.date - b.date);

    const chartWidth = 600;
    const chartHeight = 180;
    const margin = { top: 20, right: 80, bottom: 40, left: 50 };
    const innerWidth = chartWidth - margin.left - margin.right;
    const innerHeight = chartHeight - margin.top - margin.bottom;

    // Calculate scales for heart rate (left axis)
    const heartRateValues = chartData.map(d => d.heartRate).filter(v => v !== null);
    const maxHeartRate = Math.max(...heartRateValues, 120);
    const minHeartRate = Math.min(...heartRateValues, 60);
    const heartRateScale = (value) => innerHeight - ((value - minHeartRate) / (maxHeartRate - minHeartRate)) * innerHeight;

    // Calculate scales for temperature (right axis) - convert to Celsius for calculation
    const tempValues = chartData.map(d => d.temperature ? (d.temperature - 32) * 5/9 : null).filter(v => v !== null);
    const maxTemp = Math.max(...tempValues, 40); // ~104°F
    const minTemp = Math.min(...tempValues, 35); // ~95°F
    const tempScale = (fahrenheit) => {
      const celsius = (fahrenheit - 32) * 5/9;
      return innerHeight - ((celsius - minTemp) / (maxTemp - minTemp)) * innerHeight;
    };

    const xScale = (index) => (index / (chartData.length - 1)) * innerWidth;

    // Create path strings for lines
    const createHeartRatePath = () => {
      const points = chartData
        .map((d, i) => d.heartRate ? `${xScale(i)},${heartRateScale(d.heartRate)}` : null)
        .filter(p => p !== null);
      return points.length > 1 ? `M ${points.join(' L ')}` : '';
    };

    const createTemperaturePath = () => {
      const points = chartData
        .map((d, i) => d.temperature ? `${xScale(i)},${tempScale(d.temperature)}` : null)
        .filter(p => p !== null);
      return points.length > 1 ? `M ${points.join(' L ')}` : '';
    };

    return (
      <div className="space-y-4">
        {/* SVG Dual-Axis Line Graph */}
        <div className="w-full overflow-x-auto">
          <svg width={chartWidth} height={chartHeight} className="bg-gray-50 rounded">
            {/* Grid lines */}
            <defs>
              <pattern id="vitalsGrid" width="40" height="30" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 30" fill="none" stroke="#e5e7eb" strokeWidth="1"/>
              </pattern>
            </defs>
            <rect width={chartWidth} height={chartHeight} fill="url(#vitalsGrid)" />

            <g transform={`translate(${margin.left},${margin.top})`}>
              {/* Normal heart rate range background */}
              <rect
                x="0"
                y={heartRateScale(100)}
                width={innerWidth}
                height={heartRateScale(60) - heartRateScale(100)}
                fill="rgba(34, 197, 94, 0.1)"
              />

              {/* Normal temperature range background */}
              <rect
                x="0"
                y={tempScale(99.5)}
                width={innerWidth}
                height={tempScale(97) - tempScale(99.5)}
                fill="rgba(59, 130, 246, 0.1)"
              />

              {/* Heart rate reference lines */}
              <line x1="0" y1={heartRateScale(60)} x2={innerWidth} y2={heartRateScale(60)} stroke="#ef4444" strokeWidth="2" strokeDasharray="5,5" />
              <line x1="0" y1={heartRateScale(100)} x2={innerWidth} y2={heartRateScale(100)} stroke="#f97316" strokeWidth="2" strokeDasharray="5,5" />

              {/* Temperature reference lines */}
              <line x1="0" y1={tempScale(98.6)} x2={innerWidth} y2={tempScale(98.6)} stroke="#3b82f6" strokeWidth="1" strokeDasharray="3,3" />
              <line x1="0" y1={tempScale(100.4)} x2={innerWidth} y2={tempScale(100.4)} stroke="#ef4444" strokeWidth="2" strokeDasharray="5,5" />

              {/* Data lines */}
              {createHeartRatePath() && (
                <path d={createHeartRatePath()} fill="none" stroke="#dc2626" strokeWidth="3" />
              )}
              {createTemperaturePath() && (
                <path d={createTemperaturePath()} fill="none" stroke="#2563eb" strokeWidth="3" />
              )}

              {/* Data points */}
              {chartData.map((d, i) => (
                <g key={i}>
                  {d.heartRate && (
                    <circle cx={xScale(i)} cy={heartRateScale(d.heartRate)} r="4" fill="#dc2626" stroke="white" strokeWidth="2" />
                  )}
                  {d.temperature && (
                    <circle cx={xScale(i)} cy={tempScale(d.temperature)} r="4" fill="#2563eb" stroke="white" strokeWidth="2" />
                  )}
                </g>
              ))}

              {/* X-axis labels */}
              {chartData.map((d, i) => (
                <text
                  key={i}
                  x={xScale(i)}
                  y={innerHeight + 20}
                  textAnchor="middle"
                  fontSize="12"
                  fill="#6b7280"
                >
                  {d.date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                </text>
              ))}

              {/* Left Y-axis labels (Heart Rate) */}
              {[60, 70, 80, 90, 100, 110, 120].map(value => (
                <text
                  key={`hr-${value}`}
                  x="-10"
                  y={heartRateScale(value) + 5}
                  textAnchor="end"
                  fontSize="12"
                  fill="#dc2626"
                >
                  {value}
                </text>
              ))}

              {/* Right Y-axis labels (Temperature) */}
              {[97, 98, 99, 100, 101, 102].map(value => (
                <text
                  key={`temp-${value}`}
                  x={innerWidth + 10}
                  y={tempScale(value) + 5}
                  textAnchor="start"
                  fontSize="12"
                  fill="#2563eb"
                >
                  {value}°F
                </text>
              ))}

              {/* Axis labels */}
              <text
                x="-35"
                y={innerHeight / 2}
                textAnchor="middle"
                fontSize="12"
                fill="#dc2626"
                transform={`rotate(-90, -35, ${innerHeight / 2})`}
              >
                {t('dashboard.charts.heartRateBPM')}
              </text>
              <text
                x={innerWidth + 35}
                y={innerHeight / 2}
                textAnchor="middle"
                fontSize="12"
                fill="#2563eb"
                transform={`rotate(90, ${innerWidth + 35}, ${innerHeight / 2})`}
              >
                {t('dashboard.charts.temperatureF')}
              </text>
            </g>

            {/* Legend */}
            <g transform={`translate(${chartWidth - 90}, 30)`}>
              <rect x="0" y="0" width="85" height="60" fill="white" stroke="#e5e7eb" rx="4" />
              <line x1="10" y1="15" x2="25" y2="15" stroke="#dc2626" strokeWidth="3" />
              <text x="30" y="19" fontSize="11" fill="#374151">{t('dashboard.vitals.heartRate')}</text>
              <line x1="10" y1="35" x2="25" y2="35" stroke="#2563eb" strokeWidth="3" />
              <text x="30" y="39" fontSize="11" fill="#374151">{t('dashboard.metrics.temperature')}</text>
            </g>
          </svg>
        </div>

        {/* Data summary */}
        <div className="space-y-2">
          {data.slice(0, 3).map((record, index) => {
            const heartRate = record.vitals.heartRate;
            const temperature = record.vitals.temperature;
            const date = new Date(record.recordDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });

            return (
              <div key={index} className="flex items-center space-x-3">
                <div className="w-16 text-xs text-gray-600">{date}</div>
                <div className="flex-1 flex items-center space-x-2">
                  {heartRate && (
                    <div
                      className={`h-6 rounded flex items-center justify-center text-white text-xs font-medium px-2 ${
                        heartRate > 100 || heartRate < 60 ? 'bg-red-500' :
                        heartRate > 90 || heartRate < 70 ? 'bg-yellow-500' : 'bg-green-500'
                      }`}
                    >
                      ♥ {heartRate} BPM
                    </div>
                  )}
                  {temperature && (
                    <div
                      className={`h-6 rounded flex items-center justify-center text-white text-xs font-medium px-2 ${
                        temperature > 100.4 ? 'bg-red-500' :
                        temperature > 99.5 ? 'bg-yellow-500' : 'bg-green-500'
                      }`}
                    >
                      🌡 {temperature}°F
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div className="text-xs text-gray-500 mt-2">
            {t('dashboard.healthStatus.normal')}: 60-100 {t('dashboard.vitals.bpm')} ({t('dashboard.vitals.heartRate')}), 97-99.5°F ({t('dashboard.metrics.temperature')})
          </div>
        </div>
      </div>
    );
  };

  // Helper function to get metric counts
  const getMetricCount = (metric) => {
    if (!healthRecords.length) return 0;

    return healthRecords.filter(record => {
      switch (metric) {
        case 'bloodPressure':
          return record.vitals?.bloodPressure?.systolic || record.vitals?.bloodPressure?.diastolic;
        case 'heartRate':
          return record.vitals?.heartRate;
        case 'bloodSugar':
          return record.vitals?.bloodSugar?.fasting || record.vitals?.bloodSugar?.random || record.vitals?.bloodSugar?.postMeal;
        case 'weight':
          return record.vitals?.weight;
        default:
          return false;
      }
    }).length;
  };

  // Enhanced chart rendering with time range support
  const getFilteredData = (metric) => {
    const now = new Date();
    const cutoffDate = new Date();

    switch (chartTimeRange) {
      case '1d':
        cutoffDate.setDate(now.getDate() - 1);
        break;
      case '7d':
        cutoffDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        cutoffDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        cutoffDate.setDate(now.getDate() - 90);
        break;
      default:
        cutoffDate.setDate(now.getDate() - 7);
    }

    return healthRecords
      .filter(record => {
        const recordDate = new Date(record.recordDate);
        return recordDate >= cutoffDate;
      })
      .filter(record => {
        if (selectedMetric === 'all') return true;

        switch (selectedMetric) {
          case 'bloodPressure':
            return record.vitals?.bloodPressure?.systolic;
          case 'heartRate':
            return record.vitals?.heartRate;
          case 'bloodSugar':
            return record.vitals?.bloodSugar?.fasting || record.vitals?.bloodSugar?.random;
          case 'weight':
            return record.vitals?.weight;
          case 'temperature':
            return record.vitals?.temperature;
          default:
            return true;
        }
      })
      .reverse();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <h1 className="text-3xl font-bold text-gray-900">
                Aarogya Sahayak
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-600">
                Welcome, <span className="font-medium text-gray-900">{user?.name}</span>
              </div>

              {/* Profile Completion Indicator */}
              <Link
                to="/profile"
                className="flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium text-emerald-700 bg-emerald-100 hover:bg-emerald-200 transition-colors"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span>Profile ({user?.profileCompletion || 0}%)</span>
              </Link>

              <button
                onClick={handleLogout}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="border-4 border-dashed border-gray-200 rounded-lg min-h-96">
            <div className="p-8">
              {/* Three.js Animation Header with Date */}
              <div className="relative bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-500 rounded-2xl p-8 mb-8 overflow-hidden">
                <div className="absolute inset-0 opacity-20" ref={threeContainerRef}></div>
                <div className="relative z-10 text-center text-white">
                  <div className="flex justify-between items-start mb-4">
                    <div className="text-left">
                      <div className="text-lg font-semibold">Today's Date</div>
                      <div className="text-2xl font-bold">
                        {new Date().toLocaleDateString('en-IN', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </div>
                      <div className="text-sm opacity-90">
                        {new Date().toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true
                        })}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-semibold">Health Status</div>
                      <div className={`text-2xl font-bold ${calculateHealthScore() >= 80 ? 'text-green-300' : calculateHealthScore() >= 60 ? 'text-yellow-300' : 'text-red-300'}`}>
                        {calculateHealthScore() >= 80 ? '😊 Good' : calculateHealthScore() >= 60 ? '😐 Fair' : '😟 Needs Attention'}
                      </div>
                      <div className="text-sm opacity-90">Score: {calculateHealthScore()}%</div>
                    </div>
                  </div>

                  <h2 className="text-4xl font-bold mb-2 text-black">
                    🏥 Aarogya Sahayak Health Dashboard
                  </h2>
                  <p className="text-xl text-white">
                    Welcome back, <span className="font-bold text-yellow-200">{user?.name}</span> - Track your health journey with advanced analytics
                  </p>
                  <div className="flex justify-center space-x-4 mt-4">
                    <div className="flex items-center space-x-2 bg-white bg-opacity-20 rounded-full px-4 py-2">
                      <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                      <span className="text-sm text-black">Real-time Monitoring</span>
                    </div>
                    <div className="flex items-center space-x-2 bg-white bg-opacity-20 rounded-full px-4 py-2">
                      <div className="w-3 h-3 bg-blue-400 rounded-full animate-pulse"></div>
                      <span className="text-sm text-black">AI Health Analysis</span>
                    </div>
                    <div className="flex items-center space-x-2 bg-white bg-opacity-20 rounded-full px-4 py-2">
                      <div className="w-3 h-3 bg-purple-400 rounded-full animate-pulse"></div>
                      <span className="text-sm text-black">Emergency Support</span>
                    </div>
                  </div>
                </div>
              </div>

            {/* Infinite Horizontal Video Section */}
<div className="mb-8 bg-black rounded-xl overflow-hidden relative" style={{ height: '8rem' }}>
  <div className="relative w-full h-full">

    {/* Background Video */}
    <video
      className="absolute inset-0 w-full h-full object-cover"
      src="v1.mp4" // put your video file in public/videos
      autoPlay
      loop
      muted
      playsInline
    />

    {/* Overlay (for dark tint if needed) */}
    <div className="absolute inset-0 bg-black/40" />

    {/* Foreground Content */}
    <div className="relative flex items-center justify-center h-full">
      <div className="flex space-x-8 animate-marquee">

        <div className="flex items-center space-x-2 text-white">
          <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
            <span className="text-white text-sm">🫀</span>
          </div>
          <span className="text-lg font-medium">Heart Rate Monitoring</span>
        </div>

        <div className="flex items-center space-x-2 text-white">
          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
            <span className="text-white text-sm">🩸</span>
          </div>
          <span className="text-lg font-medium">Blood Pressure Tracking</span>
        </div>

        <div className="flex items-center space-x-2 text-white">
          <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center">
            <span className="text-white text-sm">🍯</span>
          </div>
          <span className="text-lg font-medium">Blood Sugar Analysis</span>
        </div>

        <div className="flex items-center space-x-2 text-white">
          <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
            <span className="text-white text-sm">⚖️</span>
          </div>
          <span className="text-lg font-medium">Weight Management</span>
        </div>

        <div className="flex items-center space-x-2 text-white">
          <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
            <span className="text-white text-sm">🩺</span>
          </div>
          <span className="text-lg font-medium">ASHA Worker Support</span>
        </div>

        <div className="flex items-center space-x-2 text-white">
          <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center">
            <span className="text-white text-sm">🆘</span>
          </div>
          <span className="text-lg font-medium">Emergency Response</span>
        </div>

        <div className="flex items-center space-x-2 text-white">
          <div className="w-8 h-8 bg-teal-500 rounded-full flex items-center justify-center">
            <span className="text-white text-sm">📊</span>
          </div>
          <span className="text-lg font-medium">Health Analytics</span>
        </div>

        <div className="flex items-center space-x-2 text-white">
          <div className="w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center">
            <span className="text-white text-sm">🏥</span>
          </div>
          <span className="text-lg font-medium">Hospital Integration</span>
        </div>

      </div>
    </div>
  </div>
</div>


              {/* Emergency SOS Button */}
              {latestVitals && (
                (latestVitals.bloodPressure?.systolic > 140 || latestVitals.bloodPressure?.diastolic > 90 ||
                 latestVitals.heartRate > 100 || latestVitals.temperature > 100.4 ||
                 latestVitals.bloodSugar?.fasting > 126 || latestVitals.bloodSugar?.random > 200) && (
                  <div className="mb-6">
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="flex-shrink-0">
                            <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
                            </svg>
                          </div>
                          <div className="ml-3">
                            <h3 className="text-sm font-medium text-red-800">Health Alert Detected</h3>
                            <p className="text-sm text-red-700">Your vital signs are showing concerning values. Consider seeking immediate medical attention.</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleSOS()}
                          className="ml-4 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 animate-pulse"
                        >
                          🆘 SOS - Get Help
                        </button>
                      </div>
                    </div>
                  </div>
                )
              )}

              {/* Health Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-black">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-black-100 text-sm">Total Records</p>
                      <p className="text-2xl font-bold">{healthRecords.length}</p>
                    </div>
                    <div className="bg-blue-400 rounded-full p-3">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-lg p-6 text-black">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-black-100 text-sm">Latest BMI</p>
                      <p className="text-2xl font-bold">
                        {latestVitals?.weight && latestVitals?.height
                          ? ((latestVitals.weight / ((latestVitals.height/100) ** 2)).toFixed(1))
                          : '--'
                        }
                      </p>
                    </div>
                    <div className="bg-green-400 rounded-full p-3">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg p-6 text-white cursor-pointer hover:shadow-lg transition-shadow"
                     onClick={() => {
                       console.log('Refreshing connected workers...');
                       if (user) {
                         const loadConnectedWorkers = async () => {
                           try {
                             const response = await axios.get('http://localhost:5000/api/worker');
                             const workers = response.data.workers || [];
                             const userConnectedWorkers = workers.filter(worker => {
                               if (worker.connectedUsers && Array.isArray(worker.connectedUsers)) {
                                 return worker.connectedUsers.some(connectedUserId => {
                                   const connectedUserStr = connectedUserId.toString();
                                   const currentUserStr = user._id.toString();
                                   return connectedUserStr === currentUserStr;
                                 });
                               }
                               return false;
                             });
                             setConnectedWorkers(userConnectedWorkers);
                             console.log('Connected workers refreshed:', userConnectedWorkers);
                           } catch (error) {
                             console.error('Error refreshing connected workers:', error);
                           }
                         };
                         loadConnectedWorkers();
                       }
                     }}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-black text-sm">Connected Workers</p>
                      <p className="text-2xl text-black font-bold">{connectedWorkers.length}</p>
                      <p className="text-xs text-black mt-1">Click to refresh</p>
                    </div>
                    <div className="bg-purple-400 rounded-full p-3">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM9 7a1 1 0 002 0 1 1 0 00-2 0zM7 10a2 2 0 012-2v0a2 2 0 012 2v0a2 2 0 01-2 2v0a2 2 0 01-2-2v0z"/>
                      </svg>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-lg p-6 text-black">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-black-100 text-sm">Health Score</p>
                      <p className="text-2xl font-bold">{calculateHealthScore()}%</p>
                    </div>
                    <div className="bg-orange-400 rounded-full p-3">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              {/* Chart Controls */}
              <div className="bg-white rounded-lg shadow p-6 mb-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Health Analytics Dashboard</h3>
                    <p className="text-sm text-gray-600">Records found: {healthRecords.length}</p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        console.log('Refreshing health data...');
                        if (user) {
                          const loadHealthData = async () => {
                            try {
                              const recordsResponse = await axios.get('http://localhost:5000/api/health/records', {
                                headers: {
                                  'Authorization': `Bearer ${localStorage.getItem('token')}`
                                }
                              });
                              const records = recordsResponse.data.records || [];
                              setHealthRecords(records);
                              console.log('Health data refreshed, records:', records.length);
                              if (records.length > 0) {
                                setLatestVitals(records[0].vitals);
                              }
                            } catch (error) {
                              console.error('Error refreshing health data:', error);
                            }
                          };
                          loadHealthData();
                        }
                      }}
                      className="px-3 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 text-sm"
                    >
                      🔄 Refresh Data
                    </button>
                  </div>
                </div>

              {healthRecords.length > 0 && (
                <div>
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
                    <div className="flex flex-col md:flex-row space-y-2 md:space-y-0 md:space-x-4">
                      <div className="flex items-center space-x-2">
                        <label className="text-sm font-medium text-gray-700">Time Range:</label>
                        <select
                          value={chartTimeRange}
                          onChange={(e) => setChartTimeRange(e.target.value)}
                          className="px-3 py-1 border border-gray-300 rounded-md text-sm"
                        >
                          <option value="1d">Last 24 Hours</option>
                          <option value="7d">Last 7 Days</option>
                          <option value="30d">Last 30 Days</option>
                          <option value="90d">Last 3 Months</option>
                        </select>
                      </div>
                      <div className="flex items-center space-x-2">
                        <label className="text-sm font-medium text-gray-700">Metric:</label>
                        <select
                          value={selectedMetric}
                          onChange={(e) => setSelectedMetric(e.target.value)}
                          className="px-3 py-1 border border-gray-300 rounded-md text-sm"
                        >
                          <option value="all">{t('dashboard.metrics.all')}</option>
                          <option value="bloodPressure">{t('dashboard.metrics.bloodPressure')}</option>
                          <option value="heartRate">Heart Rate</option>
                          <option value="bloodSugar">{t('dashboard.metrics.bloodSugar')}</option>
                          <option value="weight">{t('dashboard.metrics.weight')} & BMI</option>
                          <option value="temperature">{t('dashboard.metrics.temperature')}</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Health Stats Summary */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-3 bg-red-50 rounded-lg">
                      <div className="text-2xl font-bold text-red-600">{getMetricCount('bloodPressure')}</div>
                      <div className="text-sm text-red-700">{t('dashboard.vitals.bloodPressure')} {t('dashboard.vitals.records')}</div>
                    </div>
                    <div className="text-center p-3 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">{getMetricCount('heartRate')}</div>
                      <div className="text-sm text-blue-700">{t('dashboard.vitals.heartRate')} {t('dashboard.vitals.records')}</div>
                    </div>
                    <div className="text-center p-3 bg-yellow-50 rounded-lg">
                      <div className="text-2xl font-bold text-yellow-600">{getMetricCount('bloodSugar')}</div>
                      <div className="text-sm text-yellow-700">{t('dashboard.vitals.bloodSugar')} {t('dashboard.vitals.records')}</div>
                    </div>
                    <div className="text-center p-3 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">{getMetricCount('weight')}</div>
                      <div className="text-sm text-green-700">{t('dashboard.vitals.weight')} {t('dashboard.vitals.records')}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Debug Section - Show raw data when no charts display */}
              {healthRecords.length > 0 && (
                <div className="bg-white rounded-lg shadow p-6 mb-8">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Raw Health Data (Debug)</h3>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {healthRecords.slice(0, 5).map((record, index) => (
                      <div key={index} className="p-3 bg-gray-50 rounded text-xs">
                        <div className="font-medium mb-1">Record #{index + 1} - {new Date(record.recordDate || record.createdAt).toLocaleDateString()}</div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <strong>BP:</strong> {record.vitals?.bloodPressure?.systolic || 'N/A'}/{record.vitals?.bloodPressure?.diastolic || 'N/A'}
                          </div>
                          <div>
                            <strong>HR:</strong> {record.vitals?.heartRate || 'N/A'} BPM
                          </div>
                          <div>
                            <strong>Weight:</strong> {record.vitals?.weight || 'N/A'} kg
                          </div>
                          <div>
                            <strong>Height:</strong> {record.vitals?.height || 'N/A'} cm
                          </div>
                          <div>
                            <strong>Sugar:</strong> {record.vitals?.bloodSugar?.fasting || record.vitals?.bloodSugar?.random || 'N/A'} mg/dL
                          </div>
                          <div>
                            <strong>Temp:</strong> {record.vitals?.temperature || 'N/A'}°F
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="text-sm text-gray-500 mt-2">
                    Showing first 5 of {healthRecords.length} total records
                  </div>
                </div>
              )}

              {/* Enhanced Health Charts Section */}
              {healthRecords.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                  {/* Blood Pressure Trend */}
                  {(selectedMetric === 'all' || selectedMetric === 'bloodPressure') && (
                    <div className="bg-white rounded-lg shadow p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        {t('dashboard.vitals.bloodPressure')} ({chartTimeRange === '1d' ? t('dashboard.timeRanges.1d') : chartTimeRange === '7d' ? t('dashboard.charts.last7Days') : chartTimeRange === '30d' ? t('dashboard.charts.last30Days') : t('dashboard.charts.last3Months')})
                      </h3>
                      <div className="h-64">
                        {renderEnhancedBloodPressureChart()}
                      </div>
                    </div>
                  )}

                  {/* Weight & BMI Trend */}
                  {(selectedMetric === 'all' || selectedMetric === 'weight') && (
                    <div className="bg-white rounded-lg shadow p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        Weight & BMI Tracking ({chartTimeRange === '1d' ? 'Last 24 Hours' : chartTimeRange === '7d' ? 'Last 7 Days' : chartTimeRange === '30d' ? 'Last 30 Days' : 'Last 3 Months'})
                      </h3>
                      <div className="h-64">
                        {renderEnhancedWeightChart()}
                      </div>
                    </div>
                  )}

                  {/* Blood Sugar Trend */}
                  {(selectedMetric === 'all' || selectedMetric === 'bloodSugar') && (
                    <div className="bg-white rounded-lg shadow p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        {t('dashboard.charts.bloodSugarLast7Days')} ({chartTimeRange === '1d' ? t('dashboard.charts.last24Hours') : chartTimeRange === '7d' ? t('dashboard.charts.last7Days') : chartTimeRange === '30d' ? t('dashboard.charts.last30Days') : t('dashboard.charts.last3Months')})
                      </h3>
                      <div className="h-64">
                        {renderEnhancedBloodSugarChart()}
                      </div>
                    </div>
                  )}

                  {/* Heart Rate & Temperature */}
                  {(selectedMetric === 'all' || selectedMetric === 'heartRate' || selectedMetric === 'temperature') && (
                    <div className="bg-white rounded-lg shadow p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        {t('dashboard.charts.heartRateTemperatureLast7Days')} ({chartTimeRange === '1d' ? t('dashboard.charts.last24Hours') : chartTimeRange === '7d' ? t('dashboard.charts.last7Days') : chartTimeRange === '30d' ? t('dashboard.charts.last30Days') : t('dashboard.charts.last3Months')})
                      </h3>
                      <div className="h-64">
                        {renderEnhancedVitalSignsChart()}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Health Records Timeline */}
              {healthRecords.length > 0 && (
                <div className="bg-white rounded-lg shadow mb-8">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <h3 className="text-lg font-semibold text-gray-900">{t('dashboard.healthRecords.title')}</h3>
                  </div>
                  <div className="p-6">
                    <div className="space-y-4 max-h-96 overflow-y-auto">
                      {healthRecords.slice(0, 10).map((record, index) => (
                        <div key={record._id} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
                          <div className="flex-shrink-0">
                            <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                              <span className="text-emerald-600 font-medium">{index + 1}</span>
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <p className="text-sm font-medium text-gray-900">
                                {record.recordType === 'vitals' ? t('dashboard.healthRecords.vitalsRecord') : record.recordType.charAt(0).toUpperCase() + record.recordType.slice(1)} {t('dashboard.healthRecords.recordType')}
                              </p>
                              <p className="text-sm text-gray-500">
                                {new Date(record.recordDate).toLocaleDateString('en-IN')}
                              </p>
                            </div>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {record.vitals?.bloodPressure?.systolic && (
                                <span className="inline-flex px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded">
                                  BP: {record.vitals.bloodPressure.systolic}/{record.vitals.bloodPressure.diastolic}
                                </span>
                              )}
                              {record.vitals?.heartRate && (
                                <span className="inline-flex px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                                  HR: {record.vitals.heartRate} BPM
                                </span>
                              )}
                              {record.vitals?.weight && (
                                <span className="inline-flex px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">
                                  Weight: {record.vitals.weight} kg
                                </span>
                              )}
                              {record.vitals?.bloodSugar?.fasting && (
                                <span className="inline-flex px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded">
                                  Sugar: {record.vitals.bloodSugar.fasting} mg/dL
                                </span>
                              )}
                            </div>
                            {record.symptoms?.length > 0 && (
                              <p className="mt-2 text-sm text-gray-600">
                                Symptoms: {record.symptoms.map(s => s.symptom).join(', ')}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white overflow-hidden shadow rounded-lg cursor-pointer hover:shadow-md transition-shadow"
                     onClick={() => setShowHealthForm(true)}>
                  <div className="p-5">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <svg className="h-6 w-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </div>
                      <div className="ml-5 w-0 flex-1">
                        <dl>
                          <dt className="text-sm font-medium text-gray-500 truncate">
                            Health Records
                          </dt>
                          <dd className="text-lg font-medium text-gray-900">
                            {healthRecords.length}
                          </dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                  <div className="bg-emerald-50 px-5 py-3">
                    <div className="text-sm">
                      <button className="font-medium text-emerald-700 hover:text-emerald-900">
                        Add Health Data
                      </button>
                    </div>
                  </div>
                </div>

                <div className="bg-white overflow-hidden shadow rounded-lg">
                  <div className="p-5">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <svg className="h-6 w-6 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3a4 4 0 118 0v4m-4 8l-2-2m2 2l2-2m-2 2v4m-4-4a4 4 0 118 0z" />
                        </svg>
                      </div>
                      <div className="ml-5 w-0 flex-1">
                        <dl>
                          <dt className="text-sm font-medium text-gray-500 truncate">
                            Appointments
                          </dt>
                          <dd className="text-lg font-medium text-gray-900">
                            0
                          </dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white overflow-hidden shadow rounded-lg">
                  <div className="p-5">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <svg className="h-6 w-6 text-emerald-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      </div>
                      <div className="ml-5 w-0 flex-1">
                        <dl>
                          <dt className="text-sm font-medium text-gray-500 truncate">
                            Consultations
                          </dt>
                          <dd className="text-lg font-medium text-gray-900">
                            0
                          </dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white overflow-hidden shadow rounded-lg cursor-pointer hover:shadow-md transition-shadow"
                     onClick={() => navigate('/predictive-analytics')}>
                  <div className="p-5">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <svg className="h-6 w-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                      </div>
                      <div className="ml-5 w-0 flex-1">
                        <dl>
                          <dt className="text-sm font-medium text-gray-500 truncate">
                            {t('dashboard.quickActions.predictiveAnalytics')}
                          </dt>
                          <dd className="text-lg font-medium text-gray-900">
                            🔮 {t('dashboard.quickActions.aiInsights')}
                          </dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                  <div className="bg-purple-50 px-5 py-3">
                    <div className="text-sm">
                      <button className="font-medium text-purple-700 hover:text-purple-900">
                        {t('dashboard.quickActions.viewPredictions')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Latest Health Data Section */}
              {latestVitals && (
                <div className="mt-8">
                  <div className="bg-white shadow rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Latest Health Vitals</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {latestVitals.bloodPressure && (latestVitals.bloodPressure.systolic || latestVitals.bloodPressure.diastolic) && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                          <div className="text-sm font-medium text-red-700">Blood Pressure</div>
                          <div className="text-lg font-semibold text-red-900">
                            {latestVitals.bloodPressure.systolic || '--'}/{latestVitals.bloodPressure.diastolic || '--'} mmHg
                          </div>
                        </div>
                      )}
                      {latestVitals.heartRate && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                          <div className="text-sm font-medium text-blue-700">Heart Rate</div>
                          <div className="text-lg font-semibold text-blue-900">{latestVitals.heartRate} BPM</div>
                        </div>
                      )}
                      {latestVitals.bloodSugar && (latestVitals.bloodSugar.fasting || latestVitals.bloodSugar.random) && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                          <div className="text-sm font-medium text-yellow-700">Blood Sugar</div>
                          <div className="text-lg font-semibold text-yellow-900">
                            {latestVitals.bloodSugar.fasting ? `${latestVitals.bloodSugar.fasting} (F)` :
                             latestVitals.bloodSugar.random ? `${latestVitals.bloodSugar.random} (R)` : '--'} mg/dL
                          </div>
                        </div>
                      )}
                      {latestVitals.weight && (
                        <div className="bg-black-50 border border-green-200 rounded-lg p-4">
                          <div className="text-sm font-medium text-green-700">Weight</div>
                          <div className="text-lg font-semibold text-green-900">{latestVitals.weight} kg</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Enhanced ASHA Worker Connection Section */}
              <div className="mt-8">
                <div className="bg-white shadow rounded-lg p-6">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">ASHA Worker Network</h3>
                      <p className="text-sm   text-black-500">Connect with qualified healthcare workers in your area</p>
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={findNearbyWorkers}
                        disabled={loading}
                        className={`px-4 py-2 rounded-md text-black font-medium flex items-center space-x-2 ${
                          loading
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-emerald-500 hover:bg-emerald-600'
                        }`}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <span>{loading ? 'Finding Workers...' : 'Find Nearby Workers'}</span>
                      </button>

                      {/* Debug Button */}
                      <button
                        onClick={() => {
                          console.log('=== DEBUG INFO ===');
                          console.log('User ID:', user?._id);
                          console.log('Connected Workers State:', connectedWorkers);
                          console.log('Health Records:', healthRecords);
                          console.log('Latest Vitals:', latestVitals);
                          alert(`Debug Info:
User ID: ${user?._id}
Connected Workers: ${connectedWorkers.length}
Health Records: ${healthRecords.length}
Latest Vitals: ${latestVitals ? 'Available' : 'None'}

Check console for detailed logs.`);
                        }}
                        className="px-3 py-2 bg-blue-500 text-black rounded-md hover:bg-blue-600 text-sm"
                      >
                        🔍 Debug
                      </button>
                    </div>
                  </div>

                  {/* Connected Workers - Enhanced Display */}
                  {connectedWorkers.length > 0 ? (
                    <div className="mb-6">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-md font-medium text-gray-900 flex items-center">
                          <div className="w-3 h-3 bg-green-500 rounded-full mr-2 animate-pulse"></div>
                          Your Connected ASHA Workers ({connectedWorkers.length})
                        </h4>
                        <div className="text-sm text-gray-500">
                          Last updated: {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {connectedWorkers.map((worker) => (
                          <div key={worker._id} className="border border-emerald-200 rounded-lg p-4 bg-gradient-to-br from-emerald-50 to-emerald-100 hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-3">
                              <div className="flex items-center space-x-3">
                                <div className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center">
                                  <span className="text-black font-bold text-sm">
                                    {worker.name?.charAt(0).toUpperCase() || 'A'}
                                  </span>
                                </div>
                                <div>
                                  <h5 className="font-semibold text-gray-900">{worker.name || 'ASHA Worker'}</h5>
                                  <p className="text-xs text-gray-600">ID: {worker.ashaId || 'N/A'}</p>
                                </div>
                              </div>
                              <div className="flex flex-col items-end space-y-1">
                                <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-emerald-100 text-emerald-800">
                                  ✓ Connected
                                </span>
                                <div className={`w-2 h-2 rounded-full ${worker.isActive ? 'bg-green-400' : 'bg-gray-400'}`}></div>
                              </div>
                            </div>

                            <div className="space-y-2 text-sm text-gray-700 mb-4">
                              <div className="flex items-center">
                                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span>{worker.district || 'District not specified'}, {worker.state || 'State not specified'}</span>
                              </div>

                              <div className="flex items-center">
                                <svg className="w-4 h-4 mr-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                                </svg>
                                <span>{worker.languages?.map(lang => lang.charAt(0).toUpperCase() + lang.slice(1)).join(', ') || 'Languages not specified'}</span>
                              </div>

                              <div className="flex items-center">
                                <svg className="w-4 h-4 mr-2 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                                </svg>
                                <span>{worker.rating?.toFixed(1) || '0.0'} ({worker.totalRatings || 0} reviews)</span>
                              </div>

                              {worker.specializations?.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {worker.specializations.slice(0, 3).map((spec, index) => (
                                    <span key={index} className="inline-flex px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                                      {spec.replace('_', ' ')}
                                    </span>
                                  ))}
                                  {worker.specializations.length > 3 && (
                                    <span className="inline-flex px-2 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded">
                                      +{worker.specializations.length - 3} more
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="flex space-x-2">
                              <button
                                onClick={() => alert(`Contacting ${worker.name}...`)}
                                className="flex-1 px-3 py-2 text-sm font-medium text-emerald-700 bg-emerald-100 border border-emerald-300 rounded-md hover:bg-emerald-200 flex items-center justify-center"
                              >
                                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                </svg>
                                Contact
                              </button>
                              <button
                                onClick={() => disconnectFromWorker(worker._id)}
                                className="px-3 py-2 text-sm font-medium text-red-700 bg-red-100 border border-red-300 rounded-md hover:bg-red-200"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="mb-6 text-center py-8 bg-gray-50 rounded-lg">
                      <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No Connected ASHA Workers</h3>
                      <p className="text-gray-600 mb-4">Connect with qualified healthcare workers in your area to get personalized health support.</p>
                      <div className="flex justify-center">
                        <button
                          onClick={findNearbyWorkers}
                          disabled={loading}
                          className="px-4 py-2 bg-emerald-500 text-white rounded-md hover:bg-emerald-600 disabled:bg-gray-400"
                        >
                          Find ASHA Workers
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Nearby Workers */}
                  {showWorkers && (
                    <div>
                      <h4 className="text-md font-medium text-gray-900 mb-3">
                        Nearby ASHA Workers
                        {user?.location?.state && (
                          <span className="text-sm font-normal text-gray-600">
                            in {user.location.state}
                            {user.location.district && `, ${user.location.district}`}
                          </span>
                        )}
                      </h4>

                      {nearbyWorkers.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {nearbyWorkers.map((worker) => (
                            <div key={worker._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <h5 className="font-semibold text-gray-900">{worker.name}</h5>
                                  <p className="text-sm text-gray-600">ASHA ID: {worker.ashaId}</p>
                                </div>
                                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                                  worker.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                }`}>
                                  {worker.isActive ? 'Active' : 'Inactive'}
                                </span>
                              </div>
                              <div className="space-y-1 text-sm text-gray-600 mb-3">
                                <p><span className="font-medium">Location:</span> {worker.district || 'Not specified'}, {worker.state}</p>
                                <p><span className="font-medium">Languages:</span> {worker.languages?.map(lang => lang.charAt(0).toUpperCase() + lang.slice(1)).join(', ') || 'Not specified'}</p>
                                <p><span className="font-medium">Rating:</span> ⭐ {worker.rating?.toFixed(1) || '0.0'} ({worker.totalRatings || 0} reviews)</p>
                                <p><span className="font-medium">Available:</span> {worker.availableHours?.start} - {worker.availableHours?.end}</p>
                                {worker.specializations?.length > 0 && (
                                  <p><span className="font-medium">Specializations:</span> {worker.specializations.slice(0, 2).map(spec => spec.replace('_', ' ')).join(', ')}</p>
                                )}
                                {worker.experience && (
                                  <p><span className="font-medium">Experience:</span> {worker.experience}</p>
                                )}
                              </div>
                              <button
                                onClick={() => connectToWorker(worker._id)}
                                disabled={!worker.isActive}
                                className={`w-full px-3 py-2 text-sm font-medium rounded-md ${
                                  worker.isActive
                                    ? 'text-white bg-emerald-500 hover:bg-emerald-600'
                                    : 'text-gray-400 bg-gray-100 cursor-not-allowed'
                                }`}
                              >
                                Connect with ASHA Worker
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                          <h3 className="mt-2 text-sm font-medium text-gray-900">No ASHA workers found</h3>
                          <p className="mt-1 text-sm text-gray-500">
                            No ASHA workers found in your area with matching language preferences.
                            <br />Please ensure your profile has location and language information.
                          </p>
                          <div className="mt-4">
                            <Link
                              to="/profile"
                              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-emerald-700 bg-emerald-100 hover:bg-emerald-200"
                            >
                              Update Profile
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {!showWorkers && !loading && (
                    <div className="text-center py-8">
                      <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      <h3 className="mt-2 text-sm font-medium text-gray-900">Find ASHA Workers</h3>
                      <p className="mt-1 text-sm text-gray-500">
                        Click the button above to find ASHA workers in your area who speak your language.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Health Data Form Modal */}
              {showHealthForm && (
                <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                  <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
                    <div className="mt-3">
                      <HealthDataForm
                        onSave={handleHealthDataSave}
                        onCancel={() => setShowHealthForm(false)}
                        isWorkerEntry={false}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        </div>
      </main>

      {/* Custom CSS for animations */}
      <style jsx>{`
        @keyframes marquee {
          0% {
            transform: translateX(100%);
          }
          100% {
            transform: translateX(-100%);
          }
        }

        @keyframes gradient-x {
          0%, 100% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
        }

        .animate-marquee {
          animation: marquee 20s linear infinite;
        }

        .animate-gradient-x {
          background-size: 200% 200%;
          animation: gradient-x 3s ease infinite;
        }

        .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: .5;
          }
        }

        .hover\:scale-105:hover {
          transform: scale(1.05);
        }

        .transition-all {
          transition: all 0.3s ease;
        }

        .bg-gradient-to-r {
          background-image: linear-gradient(to right, var(--tw-gradient-stops));
        }

        .from-emerald-500 {
          --tw-gradient-from: #10b981;
          --tw-gradient-stops: var(--tw-gradient-from), var(--tw-gradient-to, rgba(16, 185, 129, 0));
        }

        .via-teal-500 {
          --tw-gradient-stops: var(--tw-gradient-from), #14b8a6, var(--tw-gradient-to, rgba(20, 184, 166, 0));
        }

        .to-blue-500 {
          --tw-gradient-to: #3b82f6;
        }

        /* Fix text color issues */
        .text-white {
          color: #ffffff !important;
        }

        .text-gray-900 {
          color: #111827 !important;
        }

        .text-gray-700 {
          color: #374151 !important;
        }

        .text-gray-600 {
          color: #4b5563 !important;
        }

        .text-gray-500 {
          color: #6b7280 !important;
        }

        .text-emerald-600 {
          color: #059669 !important;
        }

        .text-emerald-700 {
          color: #047857 !important;
        }

        .text-emerald-800 {
          color: #065f46 !important;
        }

        .text-blue-600 {
          color: #2563eb !important;
        }

        .text-blue-700 {
          color: #1d4ed8 !important;
        }

        .text-blue-800 {
          color: #1e40af !important;
        }

        .text-purple-100 {
          color: #ede9fe !important;
        }

        .text-purple-200 {
          color: #ddd6fe !important;
        }

        .text-red-600 {
          color: #dc2626 !important;
        }

        .text-red-700 {
          color: #b91c1c !important;
        }

        .text-red-800 {
          color: #991b1b !important;
        }

        .text-yellow-200 {
          color: #fef08a !important;
        }

        .text-yellow-600 {
          color: #ca8a04 !important;
        }

        .text-yellow-700 {
          color: #a16207 !important;
        }

        .text-green-300 {
          color: #86efac !important;
        }

        .text-green-600 {
          color: #16a34a !important;
        }

        .text-green-700 {
          color: #15803d !important;
        }

        .text-orange-600 {
          color: #ea580c !important;
        }

        /* Ensure proper background colors */
        .bg-white {
          background-color: #ffffff !important;
        }

        .bg-gray-50 {
          background-color: #f9fafb !important;
        }

        .bg-emerald-500 {
          background-color: #10b981 !important;
        }

        .bg-emerald-600 {
          background-color: #059669 !important;
        }

        /* Health Reminder Toast Animations */
        @keyframes slide-in-right {
          0% {
            transform: translateX(100%);
            opacity: 0;
          }
          100% {
            transform: translateX(0);
            opacity: 1;
          }
        }

        @keyframes progress-bar {
          0% {
            width: 100%;
          }
          100% {
            width: 0%;
          }
        }

        .animate-slide-in-right {
          animation: slide-in-right 0.5s ease-out;
        }

        .animate-progress-bar {
          animation: progress-bar 7s linear;
        }
      `}</style>

      {/* Health Reminder Toast Notification */}
      {reminderVisible && healthReminder && (
        <div className="fixed top-4 right-4 z-50 animate-slide-in-right">
          <div className="bg-gradient-to-r from-red-500 to-emerald-600 text-black px-6 py-4 rounded-lg shadow-lg max-w-sm border border-green-400">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-green bg-opacity-1 rounded-full flex items-center justify-center">
                    <span className="text-lg">💡</span>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-black mb-1">Health Reminder</p>
                  <p className="text-sm text-black leading-relaxed">{healthReminder}</p>
                </div>
              </div>
              <button
                onClick={hideReminder}
                className="flex-shrink-0 ml-3 text-green-200 hover:text-white transition-colors duration-200"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            {/* Progress bar for auto-dismiss */}
            <div className="mt-3 bg-green-400 bg-opacity-30 rounded-full h-1 overflow-hidden">
              <div className="h-full bg-black bg-opacity-5 rounded-full animate-progress-bar"></div>
            </div>
          </div>
        </div>
      )}

      {/* AI Health Assistant Chatbot */}
      <ChatBot />
    </div>
  );
};

export default Dashboard;
