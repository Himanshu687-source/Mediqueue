const { Server } = require('socket.io');

let ioInstance = null;

const initSocket = (httpServer, allowedOrigin) => {
  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigin || '*',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    // Join room for specific doctor queue
    socket.on('join:doctor', (doctorId) => {
      if (doctorId) {
        socket.join(`doctor:${doctorId}`);
        console.log(`[Socket.IO] ${socket.id} joined room doctor:${doctorId}`);
      }
    });

    // Leave doctor room
    socket.on('leave:doctor', (doctorId) => {
      if (doctorId) {
        socket.leave(`doctor:${doctorId}`);
        console.log(`[Socket.IO] ${socket.id} left room doctor:${doctorId}`);
      }
    });

    // Join room for hospital displays
    socket.on('join:hospital', (hospitalId) => {
      if (hospitalId) {
        socket.join(`hospital:${hospitalId}`);
        console.log(`[Socket.IO] ${socket.id} joined room hospital:${hospitalId}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });

  ioInstance = io;
  return io;
};

const getIO = () => {
  return ioInstance;
};

/**
 * Emit queue update to doctor room and hospital room
 */
const emitQueueUpdate = (doctorId, hospitalId, data) => {
  if (!ioInstance) return;

  const payload = {
    doctorId,
    hospitalId,
    timestamp: new Date().toISOString(),
    ...data,
  };

  if (doctorId) {
    ioInstance.to(`doctor:${doctorId}`).emit('queue:updated', payload);
  }
  if (hospitalId) {
    ioInstance.to(`hospital:${hospitalId}`).emit('queue:updated', payload);
  }
  // Global broadcast as fallback for wide-screen monitors
  ioInstance.emit('queue:updated', payload);
};

/**
 * Emit token called alert (triggers audio gong / visual pulse on display & patient devices)
 */
const emitTokenCalled = (doctorId, hospitalId, appointment) => {
  if (!ioInstance) return;

  const payload = {
    doctorId,
    hospitalId,
    appointmentId: appointment.id,
    tokenNumber: appointment.tokenNumber,
    patientName: appointment.patient ? appointment.patient.name : 'Patient',
    doctorName: appointment.doctor ? appointment.doctor.name : 'Doctor',
    timestamp: new Date().toISOString(),
  };

  if (doctorId) {
    ioInstance.to(`doctor:${doctorId}`).emit('token:called', payload);
  }
  if (hospitalId) {
    ioInstance.to(`hospital:${hospitalId}`).emit('token:called', payload);
  }
  ioInstance.emit('token:called', payload);
};

module.exports = {
  initSocket,
  getIO,
  emitQueueUpdate,
  emitTokenCalled,
};
