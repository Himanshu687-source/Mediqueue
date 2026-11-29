const express = require('express');
const AnalyticsController = require('../controllers/analytics.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/daily', authenticate, authorize(['ADMIN', 'RECEPTIONIST', 'DOCTOR']), AnalyticsController.getDaily);

module.exports = router;
