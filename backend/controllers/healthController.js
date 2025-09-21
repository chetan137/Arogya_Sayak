const HealthRecord = require('../models/HealthRecord');
const Notification = require('../models/Notification');
const User = require('../models/User');
const Worker = require('../models/Worker');

// Helper function to clean empty string values from nested objects
const cleanEmptyStrings = (obj) => {
  if (obj === null || obj === undefined) return obj;

  if (Array.isArray(obj)) {
    return obj.map(cleanEmptyStrings).filter(item => item !== '' && item !== null && item !== undefined);
  }

  if (typeof obj === 'object') {
    const cleaned = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value === '') {
        // Skip empty strings
        continue;
      }
      cleaned[key] = cleanEmptyStrings(value);
    }
    return cleaned;
  }

  return obj;
};

// Create a new health record
const createHealthRecord = async (req, res) => {
  try {
    const userId = req.user._id;
    let recordData = req.body;

    // Clean empty string values to prevent enum validation errors
    recordData = cleanEmptyStrings(recordData);

    // Determine who is entering the data
    const enteredBy = {
      type: req.user.role === 'worker' ? 'worker' : 'user',
      id: req.user._id
    };

    // If entered by worker, get workerId
    let workerId = null;
    if (req.user.role === 'worker') {
      const worker = await Worker.findOne({ userId: req.user._id });
      workerId = worker ? worker._id : null;
    }

    const healthRecord = new HealthRecord({
      ...recordData,
      userId: recordData.userId || userId, // Allow workers to enter data for other users
      workerId,
      enteredBy,
      isVerified: req.user.role === 'worker' // Auto-verify if entered by worker
    });

    await healthRecord.save();

    // Check for health alerts
    const alerts = healthRecord.getVitalAlerts();

    // Create notifications for alerts
    if (alerts.length > 0) {
      for (const alert of alerts) {
        await Notification.create({
          userId: healthRecord.userId,
          workerId,
          type: 'health_alert',
          title: 'Health Alert',
          message: alert.message,
          data: {
            healthRecordId: healthRecord._id,
            urgency: 'high',
            actionRequired: true
          }
        });
      }
    }

    // Create notification for new record
    await Notification.create({
      userId: healthRecord.userId,
      workerId,
      type: 'new_record',
      title: 'New Health Record',
      message: `New ${healthRecord.recordType} record has been added`,
      data: {
        healthRecordId: healthRecord._id,
        urgency: 'low'
      }
    });

    // Populate the response
    const populatedRecord = await HealthRecord.findById(healthRecord._id)
      .populate('userId', 'name email')
      .populate('workerId', 'name ashaId');

    res.status(201).json({
      message: 'Health record created successfully',
      record: populatedRecord,
      alerts,
      bmi: healthRecord.calculateBMI()
    });
  } catch (error) {
    console.error('Error creating health record:', error);

    // Handle validation errors specifically
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message,
        value: err.value
      }));

      return res.status(400).json({
        message: 'Validation error',
        errors: validationErrors
      });
    }

    res.status(500).json({ message: 'Server error while creating health record' });
  }
};

// Get health records for a user
const getHealthRecords = async (req, res) => {
  try {
    const userId = req.params.userId || req.user._id;
    const { page = 1, limit = 10, recordType, startDate, endDate } = req.query;

    // Build filter
    const filter = { userId };
    if (recordType) filter.recordType = recordType;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const records = await HealthRecord.find(filter)
      .populate('userId', 'name email')
      .populate('workerId', 'name ashaId')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await HealthRecord.countDocuments(filter);

    // Calculate additional metrics
    const recordsWithMetrics = records.map(record => ({
      ...record.toObject(),
      bmi: record.calculateBMI(),
      alerts: record.getVitalAlerts()
    }));

    res.json({
      message: 'Health records retrieved successfully',
      records: recordsWithMetrics,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Error fetching health records:', error);
    res.status(500).json({ message: 'Server error while fetching health records' });
  }
};

// Get latest vitals for a user
const getLatestVitals = async (req, res) => {
  try {
    const userId = req.params.userId || req.user._id;

    const latestRecord = await HealthRecord.findOne({
      userId,
      recordType: 'vitals',
      'vitals': { $exists: true }
    })
    .populate('userId', 'name email')
    .populate('workerId', 'name ashaId')
    .sort({ createdAt: -1 });

    if (!latestRecord) {
      return res.json({
        message: 'No vitals found',
        vitals: null
      });
    }

    res.json({
      message: 'Latest vitals retrieved successfully',
      record: {
        ...latestRecord.toObject(),
        bmi: latestRecord.calculateBMI(),
        alerts: latestRecord.getVitalAlerts()
      }
    });
  } catch (error) {
    console.error('Error fetching latest vitals:', error);
    res.status(500).json({ message: 'Server error while fetching vitals' });
  }
};

// Update health record
const updateHealthRecord = async (req, res) => {
  try {
    const { recordId } = req.params;
    const updateData = req.body;

    const record = await HealthRecord.findById(recordId);
    if (!record) {
      return res.status(404).json({ message: 'Health record not found' });
    }

    // Check permissions
    const canEdit = record.userId.toString() === req.user._id.toString() ||
                   req.user.role === 'worker' ||
                   req.user.role === 'admin';

    if (!canEdit) {
      return res.status(403).json({ message: 'Permission denied' });
    }

    Object.assign(record, updateData);
    await record.save();

    const populatedRecord = await HealthRecord.findById(recordId)
      .populate('userId', 'name email')
      .populate('workerId', 'name ashaId');

    res.json({
      message: 'Health record updated successfully',
      record: {
        ...populatedRecord.toObject(),
        bmi: populatedRecord.calculateBMI(),
        alerts: populatedRecord.getVitalAlerts()
      }
    });
  } catch (error) {
    console.error('Error updating health record:', error);
    res.status(500).json({ message: 'Server error while updating health record' });
  }
};

// Get health summary for dashboard
const getHealthSummary = async (req, res) => {
  try {
    const userId = req.params.userId || req.user._id;

    // Get latest records
    const latestVitals = await HealthRecord.findOne({
      userId,
      recordType: 'vitals'
    }).sort({ createdAt: -1 });

    // Get records from last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentRecords = await HealthRecord.find({
      userId,
      createdAt: { $gte: thirtyDaysAgo }
    }).sort({ createdAt: -1 });

    // Count records by type
    const recordsByType = await HealthRecord.aggregate([
      { $match: { userId: userId } },
      { $group: { _id: '$recordType', count: { $sum: 1 } } }
    ]);

    // Get user's conditions for recommendations
    const user = await User.findById(userId);
    const conditions = user?.existingConditions || [];

    // Generate summary
    const summary = {
      latestVitals: latestVitals ? {
        ...latestVitals.toObject(),
        bmi: latestVitals.calculateBMI(),
        alerts: latestVitals.getVitalAlerts()
      } : null,
      recentRecordsCount: recentRecords.length,
      recordsByType: recordsByType.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      conditions,
      lastRecordDate: recentRecords[0]?.createdAt || null,
      needsAttention: latestVitals ? latestVitals.getVitalAlerts().length > 0 : false
    };

    res.json({
      message: 'Health summary retrieved successfully',
      summary
    });
  } catch (error) {
    console.error('Error fetching health summary:', error);
    res.status(500).json({ message: 'Server error while fetching health summary' });
  }
};

// Schedule health reminders
const scheduleHealthReminders = async (req, res) => {
  try {
    const userId = req.user._id;
    const { reminderType, scheduleDate, message } = req.body;

    await Notification.create({
      userId,
      type: 'health_reminder',
      title: 'Health Reminder',
      message: message || 'Time for your health check-up',
      scheduledFor: new Date(scheduleDate),
      data: {
        reminderType,
        urgency: 'medium',
        actionRequired: true
      }
    });

    res.json({ message: 'Health reminder scheduled successfully' });
  } catch (error) {
    console.error('Error scheduling reminder:', error);
    res.status(500).json({ message: 'Server error while scheduling reminder' });
  }
};

module.exports = {
  createHealthRecord,
  getHealthRecords,
  getLatestVitals,
  updateHealthRecord,
  getHealthSummary,
  scheduleHealthReminders
};