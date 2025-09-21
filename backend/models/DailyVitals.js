const mongoose = require('mongoose');

const dailyVitalsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  date: {
    type: Date,
    required: true,
    index: true
  },

  // Blood Pressure readings
  bloodPressure: {
    systolic: {
      type: Number,
      min: 50,
      max: 300
    },
    diastolic: {
      type: Number,
      min: 30,
      max: 200
    },
    pulse: {
      type: Number,
      min: 30,
      max: 200
    },
    recordedAt: Date,
    notes: String
  },

  // Blood Sugar readings
  bloodSugar: {
    fasting: {
      value: {
        type: Number,
        min: 20,
        max: 600
      },
      recordedAt: Date,
      notes: String
    },
    postMeal: {
      value: {
        type: Number,
        min: 20,
        max: 600
      },
      mealType: {
        type: String,
        enum: ['breakfast', 'lunch', 'dinner', 'snack']
      },
      hoursAfterMeal: {
        type: Number,
        min: 0.5,
        max: 6
      },
      recordedAt: Date,
      notes: String
    },
    bedtime: {
      value: {
        type: Number,
        min: 20,
        max: 600
      },
      recordedAt: Date,
      notes: String
    }
  },

  // Weight and BMI
  weight: {
    value: {
      type: Number,
      min: 20,
      max: 500
    },
    unit: {
      type: String,
      enum: ['kg', 'lbs'],
      default: 'kg'
    },
    recordedAt: Date,
    notes: String
  },

  height: {
    value: {
      type: Number,
      min: 50,
      max: 250
    },
    unit: {
      type: String,
      enum: ['cm', 'inches'],
      default: 'cm'
    }
  },

  // Cholesterol readings
  cholesterol: {
    total: {
      type: Number,
      min: 50,
      max: 800
    },
    ldl: {
      type: Number,
      min: 20,
      max: 600
    },
    hdl: {
      type: Number,
      min: 15,
      max: 150
    },
    triglycerides: {
      type: Number,
      min: 30,
      max: 1000
    },
    recordedAt: Date,
    testType: {
      type: String,
      enum: ['fasting', 'non_fasting']
    },
    labName: String,
    notes: String
  },

  // Additional vitals
  temperature: {
    value: {
      type: Number,
      min: 90,
      max: 110
    },
    unit: {
      type: String,
      enum: ['F', 'C'],
      default: 'F'
    },
    recordedAt: Date
  },

  oxygenSaturation: {
    value: {
      type: Number,
      min: 70,
      max: 100
    },
    recordedAt: Date
  },

  // Analysis results (auto-generated)
  analysis: {
    bloodPressureAnalysis: {
      category: String,
      feedback: String,
      suggestions: [String],
      riskLevel: {
        type: String,
        enum: ['normal', 'warning', 'alert', 'danger', 'emergency']
      }
    },
    bloodSugarAnalysis: {
      fasting: {
        category: String,
        feedback: String,
        suggestions: [String],
        riskLevel: String
      },
      postMeal: {
        category: String,
        feedback: String,
        suggestions: [String],
        riskLevel: String
      }
    },
    weightAnalysis: {
      bmi: Number,
      category: String,
      feedback: String,
      suggestions: [String],
      riskLevel: String
    },
    cholesterolAnalysis: {
      overallRisk: String,
      results: [{
        cholesterolType: String,
        value: Number,
        category: String,
        feedback: String,
        suggestions: [String]
      }]
    }
  },

  // Symptoms and notes
  symptoms: [{
    type: String,
    severity: {
      type: Number,
      min: 1,
      max: 10
    },
    duration: String,
    notes: String
  }],

  medications: [{
    name: String,
    dosage: String,
    timesTaken: Number,
    timesSkipped: Number,
    notes: String
  }],

  // Lifestyle factors
  lifestyle: {
    exercise: {
      duration: Number, // minutes
      type: String,
      intensity: {
        type: String,
        enum: ['low', 'moderate', 'high']
      }
    },
    sleep: {
      hours: Number,
      quality: {
        type: String,
        enum: ['poor', 'fair', 'good', 'excellent']
      }
    },
    stress: {
      level: {
        type: Number,
        min: 1,
        max: 10
      },
      factors: [String]
    },
    diet: {
      waterIntake: Number, // glasses
      mealsCount: Number,
      notes: String
    }
  },

  // Metadata
  dataSource: {
    type: String,
    enum: ['manual', 'device', 'lab', 'chatbot'],
    default: 'manual'
  },

  deviceInfo: {
    deviceName: String,
    deviceModel: String,
    accuracy: String
  },

  verified: {
    type: Boolean,
    default: false
  },

  verifiedBy: {
    type: String,
    enum: ['user', 'healthcare_provider', 'system']
  },

  tags: [String],

  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
dailyVitalsSchema.index({ userId: 1, date: -1 });
dailyVitalsSchema.index({ userId: 1, createdAt: -1 });
dailyVitalsSchema.index({ date: -1 });

// Virtual for calculated BMI
dailyVitalsSchema.virtual('calculatedBMI').get(function() {
  if (this.weight?.value && this.height?.value) {
    const weightInKg = this.weight.unit === 'lbs' ? this.weight.value * 0.453592 : this.weight.value;
    const heightInM = this.height.unit === 'inches' ? this.height.value * 0.0254 : this.height.value / 100;
    return (weightInKg / (heightInM ** 2)).toFixed(1);
  }
  return null;
});

// Virtual for today's readings
dailyVitalsSchema.virtual('isToday').get(function() {
  const today = new Date();
  const recordDate = new Date(this.date);
  return today.toDateString() === recordDate.toDateString();
});

// Pre-save middleware to calculate BMI and analysis
dailyVitalsSchema.pre('save', async function(next) {
  // Set date to start of day if not specified
  if (!this.date) {
    this.date = new Date();
  }

  // Ensure date is start of day for consistency
  this.date.setHours(0, 0, 0, 0);

  // Auto-calculate BMI if weight and height are provided
  if (this.weight?.value && this.height?.value) {
    const weightInKg = this.weight.unit === 'lbs' ? this.weight.value * 0.453592 : this.weight.value;
    const heightInM = this.height.unit === 'inches' ? this.height.value * 0.0254 : this.height.value / 100;
    this.calculatedBMI = (weightInKg / (heightInM ** 2)).toFixed(1);
  }

  next();
});

// Static methods for common queries
dailyVitalsSchema.statics.findByUserAndDateRange = function(userId, startDate, endDate) {
  return this.find({
    userId,
    date: { $gte: startDate, $lte: endDate },
    isDeleted: false
  }).sort({ date: -1 });
};

dailyVitalsSchema.statics.findTodaysVitals = function(userId) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  return this.findOne({
    userId,
    date: { $gte: today, $lt: tomorrow },
    isDeleted: false
  });
};

dailyVitalsSchema.statics.getVitalsHistory = function(userId, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  return this.find({
    userId,
    date: { $gte: startDate },
    isDeleted: false
  }).sort({ date: -1 });
};

dailyVitalsSchema.statics.getVitalsTrends = function(userId, vitalType, days = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const projection = { date: 1, userId: 1 };
  projection[vitalType] = 1;

  return this.find({
    userId,
    date: { $gte: startDate },
    isDeleted: false,
    [vitalType]: { $exists: true }
  }, projection).sort({ date: 1 });
};

// Instance methods
dailyVitalsSchema.methods.addBloodPressure = function(systolic, diastolic, pulse, notes) {
  this.bloodPressure = {
    systolic,
    diastolic,
    pulse,
    recordedAt: new Date(),
    notes
  };
  return this;
};

dailyVitalsSchema.methods.addBloodSugar = function(type, value, options = {}) {
  if (type === 'fasting') {
    this.bloodSugar.fasting = {
      value,
      recordedAt: new Date(),
      notes: options.notes
    };
  } else if (type === 'postMeal') {
    this.bloodSugar.postMeal = {
      value,
      mealType: options.mealType,
      hoursAfterMeal: options.hoursAfterMeal,
      recordedAt: new Date(),
      notes: options.notes
    };
  }
  return this;
};

dailyVitalsSchema.methods.addWeight = function(value, unit = 'kg', notes) {
  this.weight = {
    value,
    unit,
    recordedAt: new Date(),
    notes
  };
  return this;
};

dailyVitalsSchema.methods.addCholesterol = function(values, options = {}) {
  this.cholesterol = {
    ...values,
    recordedAt: new Date(),
    testType: options.testType || 'fasting',
    labName: options.labName,
    notes: options.notes
  };
  return this;
};

const DailyVitals = mongoose.model('DailyVitals', dailyVitalsSchema);

module.exports = DailyVitals;