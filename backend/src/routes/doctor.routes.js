const express = require('express');
const DoctorController = require('../controllers/doctor.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', DoctorController.getAll);
router.get('/:id', DoctorController.getById);

router.post('/', authenticate, authorize(['ADMIN']), DoctorController.create);
router.put('/:id', authenticate, authorize(['ADMIN']), DoctorController.update);
router.delete('/:id', authenticate, authorize(['ADMIN']), DoctorController.delete);

module.exports = router;
