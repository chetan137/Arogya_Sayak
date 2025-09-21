const mongoose = require('mongoose');

const healthRecordSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  workerId: {
    type: String,
    ref: 'Worker',
    required: false // Can be filled by user or ASHA worker
  },
  recordType: {
    type: String,
    enum: ['vitals', 'consultation', 'medication', 'symptoms', 'followup'],
    default: 'vitals'
  },

  // Basic Vitals
  vitals: {
    bloodPressure: {
      systolic: { type: Number, min: 60, max: 250 },
      diastolic: { type: Number, min: 40, max: 150 }
    },
    heartRate: { type: Number, min: 30, max: 220 }, // BPM
    temperature: { type: Number, min: 95, max: 110 }, // Fahrenheit
    oxygenSaturation: { type: Number, min: 70, max: 100 }, // %
    weight: { type: Number, min: 10, max: 500 }, // kg
    height: { type: Number, min: 50, max: 250 }, // cm
    bloodSugar: {
      fasting: { type: Number, min: 50, max: 500 }, // mg/dL
      postMeal: { type: Number, min: 50, max: 500 }, // mg/dL
      random: { type: Number, min: 50, max: 500 } // mg/dL
    }
  },

  // Condition-specific data
  conditionData: {
    diabetes: {
      hba1c: { type: Number, min: 4, max: 15 }, // %
      medicationCompliance: { type: String, enum: ['excellent', 'good', 'fair', 'poor'] },
      dietCompliance: { type: String, enum: ['excellent', 'good', 'fair', 'poor'] },
      exerciseMinutes: { type: Number, min: 0, max: 1440 } // minutes per day
    },
    hypertension: {
      medicationCompliance: { type: String, enum: ['excellent', 'good', 'fair', 'poor'] },
      saltIntake: { type: String, enum: ['low', 'moderate', 'high'] },
      stressLevel: { type: Number, min: 1, max: 10 }
    },
    maternal_health: {
      gestationWeek: { type: Number, min: 1, max: 42 },
      prenatalVisits: { type: Number, min: 0, max: 20 },
      complications: [{ type: String }],
      supplements: [{ type: String }]
    }
  },

  // Symptoms and observations
  symptoms: [{
    symptom: { type: String, required: true },
    severity: { type: String, enum: ['mild', 'moderate', 'severe'] },
    duration: { type: String }, // e.g., "2 days", "1 week"
    notes: { type: String }
  }],

  // Medications
  medications: [{
    name: { type: String, required: true },
    dosage: { type: String },
    frequency: { type: String },
    startDate: { type: Date },
    endDate: { type: Date },
    compliance: { type: String, enum: ['taking', 'missed', 'stopped'] }
  }],

  // General observations
  generalObservations: {
    appetite: { type: String, enum: ['poor', 'normal', 'good', 'excellent'] },
    sleep: { type: String, enum: ['poor', 'fair', 'good', 'excellent'] },
    mobility: { type: String, enum: ['bedridden', 'limited', 'normal', 'active'] },
    mentalState: { type: String, enum: ['depressed', 'anxious', 'normal', 'cheerful'] },
    hydration: { type: String, enum: ['poor', 'adequate', 'good'] }
  },

  // Visit details
  visitInfo: {
    visitType: { type: String, enum: ['home_visit', 'clinic', 'self_reported', 'telemedicine'] },
    visitDuration: { type: Number }, // minutes
    nextVisitDate: { type: Date },
    urgency: { type: String, enum: ['routine', 'urgent', 'emergency'] }
  },

  // Recommendations and notes
  recommendations: [{
    category: { type: String, enum: ['medication', 'lifestyle', 'diet', 'exercise', 'followup'] },
    recommendation: { type: String, required: true },
    priority: { type: String, enum: ['low', 'medium', 'high'] }
  }],

  notes: { type: String },

  // Data entry metadata
  enteredBy: {
    type: { type: String, enum: ['user', 'worker', 'system'] },
    id: { type: mongoose.Schema.Types.ObjectId }
  },

  isVerified: { type: Boolean, default: false }, // Verified by ASHA worker

  // Location where data was recorded
  location: {
    latitude: { type: Number },
    longitude: { type: Number },
    address: { type: String }
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
healthRecordSchema.index({ userId: 1, createdAt: -1 });
healthRecordSchema.index({ workerId: 1, createdAt: -1 });
healthRecordSchema.index({ recordType: 1 });
healthRecordSchema.index({ 'visitInfo.visitType': 1 });

// Calculate BMI automatically
healthRecordSchema.methods.calculateBMI = function() {
  if (this.vitals.weight && this.vitals.height) {
    const heightInMeters = this.vitals.height / 100;
    return (this.vitals.weight / (heightInMeters * heightInMeters)).toFixed(1);
  }
  return null;
};

// Check if vitals are in normal range
healthRecordSchema.methods.getVitalAlerts = function() {
  const alerts = [];

  if (this.vitals.bloodPressure) {
    const { systolic, diastolic } = this.vitals.bloodPressure;
    if (systolic > 140 || diastolic > 90) {
      alerts.push({ type: 'high_bp', message: 'High blood pressure detected' });
    }
    if (systolic < 90 || diastolic < 60) {
      alerts.push({ type: 'low_bp', message: 'Low blood pressure detected' });
    }
  }

  if (this.vitals.bloodSugar) {
    if (this.vitals.bloodSugar.fasting > 126) {
      alerts.push({ type: 'high_sugar', message: 'High fasting blood sugar' });
    }
    if (this.vitals.bloodSugar.random > 200) {
      alerts.push({ type: 'high_sugar', message: 'High random blood sugar' });
    }
  }

  if (this.vitals.temperature > 100.4) {
    alerts.push({ type: 'fever', message: 'Fever detected' });
  }

  if (this.vitals.oxygenSaturation < 95) {
    alerts.push({ type: 'low_oxygen', message: 'Low oxygen saturation' });
  }

  return alerts;
};

module.exports = mongoose.model('HealthRecord', healthRecordSchema);