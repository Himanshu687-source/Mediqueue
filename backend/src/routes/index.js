const express = require('express');
const authRoutes = require('./auth.routes');
const hospitalRoutes = require('./hospital.routes');
const departmentRoutes = require('./department.routes');
const doctorRoutes = require('./doctor.routes');
const patientRoutes = require('./patient.routes');
const appointmentRoutes = require('./appointment.routes');
const queueRoutes = require('./queue.routes');
const analyticsRoutes = require('./analytics.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/hospitals', hospitalRoutes);
router.use('/departments', departmentRoutes);
router.use('/doctors', doctorRoutes);
router.use('/patients', patientRoutes);
router.use('/appointments', appointmentRoutes);
router.use('/queues', queueRoutes);
router.use('/analytics', analyticsRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'healthy',
      service: 'MediQueue API',
      timestamp: new Date().toISOString(),
    },
  });
});

module.exports = router;
