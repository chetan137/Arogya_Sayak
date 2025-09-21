const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  workerId: {
    type: String,
    ref: 'Worker',
    required: false
  },

  type: {
    type: String,
    enum: [
      'connection_request',
      'connection_accepted',
      'health_reminder',
      'vitals_due',
      'medication_reminder',
      'appointment_reminder',
      'health_alert',
      'new_record',
      'worker_visit',
      'system_message'
    ],
    required: true
  },

  title: {
    type: String,
    required: true
  },

  message: {
    type: String,
    required: true
  },

  // Additional data based on notification type
  data: {
    healthRecordId: { type: mongoose.Schema.Types.ObjectId, ref: 'HealthRecord' },
    connectionId: { type: String },
    reminderType: { type: String },
    urgency: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
    actionRequired: { type: Boolean, default: false },
    expiresAt: { type: Date }
  },

  isRead: {
    type: Boolean,
    default: false
  },

  readAt: {
    type: Date
  },

  // For scheduling notifications
  scheduledFor: {
    type: Date,
    default: Date.now
  },

  isDelivered: {
    type: Boolean,
    default: false
  },

  deliveredAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ workerId: 1, createdAt: -1 });
notificationSchema.index({ type: 1 });
notificationSchema.index({ isRead: 1 });
notificationSchema.index({ scheduledFor: 1, isDelivered: 1 });
notificationSchema.index({ 'data.urgency': 1 });

// Mark notification as read
notificationSchema.methods.markAsRead = function() {
  this.isRead = true;
  this.readAt = new Date();
  return this.save();
};

// Mark notification as delivered
notificationSchema.methods.markAsDelivered = function() {
  this.isDelivered = true;
  this.deliveredAt = new Date();
  return this.save();
};

module.exports = mongoose.model('Notification', notificationSchema);