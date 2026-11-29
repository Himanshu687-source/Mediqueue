const express = require('express');
const HospitalController = require('../controllers/hospital.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// Publicly readable for patient booking dropdowns
router.get('/', HospitalController.getAll);
router.get('/:id', HospitalController.getById);

// Admin restricted modifications
router.post('/', authenticate, authorize(['ADMIN']), HospitalController.create);
router.put('/:id', authenticate, authorize(['ADMIN']), HospitalController.update);
router.delete('/:id', authenticate, authorize(['ADMIN']), HospitalController.delete);

module.exports = router;
