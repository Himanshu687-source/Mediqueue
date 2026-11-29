const express = require('express');
const PatientController = require('../controllers/patient.controller');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticate, PatientController.getAll);
router.get('/search', authenticate, PatientController.getByPhone);
router.get('/:id', authenticate, PatientController.getById);
router.post('/', authenticate, PatientController.create);

module.exports = router;
