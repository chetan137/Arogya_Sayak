const Notification = require('../models/Notification');
const User = require('../models/User');
const Worker = require('../models/Worker');

// Get notifications for a user
const getNotifications = async (req, res) => {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 20, unreadOnly = false, type } = req.query;

    // Build filter
    const filter = { userId };
    if (unreadOnly === 'true') filter.isRead = false;
    if (type) filter.type = type;

    const notifications = await Notification.find(filter)
      .populate('userId', 'name email')
      .populate('workerId', 'name ashaId')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Notification.countDocuments(filter);
    const unreadCount = await Notification.countDocuments({ userId, isRead: false });

    res.json({
      message: 'Notifications retrieved successfully',
      notifications,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
      unreadCount
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Server error while fetching notifications' });
  }
};

// Mark notification as read
const markAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user._id;

    const notification = await Notification.findOne({
      _id: notificationId,
      userId
    });

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    await notification.markAsRead();

    res.json({ message: 'Notification marked as read' });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ message: 'Server error while updating notification' });
  }
};

// Mark all notifications as read
const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user._id;

    await Notification.updateMany(
      { userId, isRead: false },
      { isRead: true, readAt: new Date() }
    );

    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ message: 'Server error while updating notifications' });
  }
};

// Create notification (for system use)
const createNotification = async (req, res) => {
  try {
    const { userId, workerId, type, title, message, data } = req.body;

    const notification = new Notification({
      userId,
      workerId,
      type,
      title,
      message,
      data
    });

    await notification.save();

    const populatedNotification = await Notification.findById(notification._id)
      .populate('userId', 'name email')
      .populate('workerId', 'name ashaId');

    res.status(201).json({
      message: 'Notification created successfully',
      notification: populatedNotification
    });
  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({ message: 'Server error while creating notification' });
  }
};

// Delete notification
const deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user._id;

    const notification = await Notification.findOneAndDelete({
      _id: notificationId,
      userId
    });

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json({ message: 'Notification deleted successfully' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ message: 'Server error while deleting notification' });
  }
};

// Get notification stats
const getNotificationStats = async (req, res) => {
  try {
    const userId = req.user._id;

    const stats = await Notification.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          unreadCount: {
            $sum: { $cond: [{ $eq: ['$isRead', false] }, 1, 0] }
          }
        }
      }
    ]);

    const totalUnread = await Notification.countDocuments({ userId, isRead: false });

    res.json({
      message: 'Notification stats retrieved successfully',
      stats,
      totalUnread
    });
  } catch (error) {
    console.error('Error fetching notification stats:', error);
    res.status(500).json({ message: 'Server error while fetching notification stats' });
  }
};

// Create connection notification
const createConnectionNotification = async (userId, workerId, type) => {
  try {
    const worker = await Worker.findById(workerId).populate('userId', 'name');
    const user = await User.findById(userId);

    let title, message;

    switch (type) {
      case 'connection_request':
        title = 'New Connection Request';
        message = `${user.name} wants to connect with you for health assistance`;
        break;
      case 'connection_accepted':
        title = 'Connection Established';
        message = `You are now connected with ASHA worker ${worker.name}`;
        break;
      default:
        title = 'Connection Update';
        message = 'Your connection status has been updated';
    }

    // Create notification for user
    await Notification.create({
      userId,
      workerId,
      type,
      title,
      message,
      data: {
        connectionId: workerId,
        urgency: 'medium'
      }
    });

    // Create notification for worker (if connection accepted)
    if (type === 'connection_accepted' && worker.userId) {
      await Notification.create({
        userId: worker.userId._id,
        workerId,
        type,
        title: 'New User Connected',
        message: `${user.name} has connected with you for health assistance`,
        data: {
          connectionId: userId,
          urgency: 'medium'
        }
      });
    }
  } catch (error) {
    console.error('Error creating connection notification:', error);
  }
};

// Create health reminder notifications
const createHealthReminders = async () => {
  try {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Find users who haven't recorded vitals in 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // This would need a more complex query to find users without recent records
    // For now, we'll create a basic reminder system

    console.log('Health reminder system triggered');
  } catch (error) {
    console.error('Error creating health reminders:', error);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  createNotification,
  deleteNotification,
  getNotificationStats,
  createConnectionNotification,
  createHealthReminders
};