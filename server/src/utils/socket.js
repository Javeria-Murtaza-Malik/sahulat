import { Server } from 'socket.io';
import User from '../models/User.js';
import Provider from '../models/Provider.js';
import { verifyToken } from './token.js';

let io;

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true },
  });

  // Every socket must present a valid JWT in the handshake.
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));
      const { id } = verifyToken(token);
      const user = await User.findById(id);
      if (!user) return next(new Error('Authentication failed'));
      socket.user = user;
      next();
    } catch {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', async (socket) => {
    const { user } = socket;
    socket.join(`user:${user._id}`); // personal room: status changes + notifications
    if (user.role === 'provider') {
      const profile = await Provider.findOne({ user: user._id, status: 'verified' });
      if (profile) socket.join(`category:${profile.category}`); // new-job alerts
    }
    if (user.role === 'admin') socket.join('admins');
  });

  return io;
}

export const getIO = () => io;
export const emitToUser = (userId, event, payload) => io?.to(`user:${userId}`).emit(event, payload);
