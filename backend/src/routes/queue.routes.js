const express = require('express');
const QueueController = require('../controllers/queue.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Publicly readable for TV displays and patient apps
router.get('/:doctorId', QueueController.getQueue);
router.get('/:doctorId/status', QueueController.getQueueStatus);

// Doctor & Staff Queue Controls
router.post('/:doctorId/call', authenticate, authorize(['DOCTOR', 'ADMIN']), QueueController.call);
router.post('/:doctorId/start', authenticate, authorize(['DOCTOR', 'ADMIN']), QueueController.start);
router.post('/:doctorId/complete', authenticate, authorize(['DOCTOR', 'ADMIN']), QueueController.complete);
router.post('/:doctorId/skip', authenticate, authorize(['DOCTOR', 'ADMIN']), QueueController.skip);
router.post('/:doctorId/cancel', authenticate, authorize(['DOCTOR', 'RECEPTIONIST', 'ADMIN']), QueueController.cancel);
router.post('/:doctorId/recall', authenticate, authorize(['DOCTOR', 'RECEPTIONIST', 'ADMIN']), QueueController.recall);

module.exports = router;
