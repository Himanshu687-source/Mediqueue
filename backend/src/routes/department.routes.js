const express = require('express');
const DepartmentController = require('../controllers/department.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', DepartmentController.getAll);
router.get('/:id', DepartmentController.getById);

router.post('/', authenticate, authorize(['ADMIN']), DepartmentController.create);
router.put('/:id', authenticate, authorize(['ADMIN']), DepartmentController.update);
router.delete('/:id', authenticate, authorize(['ADMIN']), DepartmentController.delete);

module.exports = router;
