const express = require('express');
const AuthController = require('../controllers/auth.controller');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/login', AuthController.login);
router.post('/register', authenticate, authorize(['ADMIN']), AuthController.register);
router.get('/me', authenticate, AuthController.getMe);

module.exports = router;
