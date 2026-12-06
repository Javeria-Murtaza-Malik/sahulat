import Notification from '../models/Notification.js';
import { emitToUser } from './socket.js';

// Stores the notification in MongoDB, then pushes it live with the new unread count.
export async function notify(userId, { type, title, body, booking }) {
  const doc = await Notification.create({ user: userId, type, title, body, booking });
  const unread = await Notification.countDocuments({ user: userId, read: false });
  emitToUser(userId, 'notification', { notification: doc, unread });
  return doc;
}
