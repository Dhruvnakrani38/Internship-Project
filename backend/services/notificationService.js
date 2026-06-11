import Notification from '../models/Notification.js';

let ioInstance = null;

// Initialize the socket instance in the service
export const initNotificationSocket = (io) => {
  ioInstance = io;
  console.log('Socket.io integrated with Notification Service.');
};

// Create a notification and dispatch it in real-time
export const createNotification = async (userId, message, type) => {
  try {
    const notification = await Notification.create({
      userId,
      message,
      type,
      read: false
    });

    if (ioInstance) {
      // Emit to the user's specific socket room (room name = userId)
      ioInstance.to(userId.toString()).emit('new_notification', {
        _id: notification._id,
        message: notification.message,
        type: notification.type,
        read: notification.read,
        createdAt: notification.createdAt
      });
      
      // Also broadcast to admins/managers for tracking
      ioInstance.emit('global_activity', {
        message,
        type,
        timestamp: notification.createdAt
      });
    }

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

// Auto triggers for specific conditions (can be called by cron jobs or API endpoints)
export const checkAutoAlerts = async () => {
  // Mock alerts for hackathon showcase
  console.log('Running auto-triggered notification scanner...');
};
