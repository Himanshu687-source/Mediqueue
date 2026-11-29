const express = require('express');
const AppointmentController = require('../controllers/appointment.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Public online booking
router.post('/online', AppointmentController.bookOnline);

// Authenticated offline booking (receptionists/admin)
router.post('/offline', authenticate, authorize(['ADMIN', 'RECEPTIONIST']), AppointmentController.bookOffline);

// Management routes
router.get('/', authenticate, AppointmentController.getAll);
router.get('/:id', AppointmentController.getById); // Allow patient to view their own token details
router.put('/:id', authenticate, AppointmentController.update);
router.post('/:id/cancel', authenticate, AppointmentController.cancel);

module.exports = router;
