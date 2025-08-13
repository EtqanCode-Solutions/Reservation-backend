// routes/authRoutes.js
const express = require('express');
const router = express.Router();
const { login, register } = require('../controllers/authController');

// تسجيل الدخول
router.post('/login', login);

// تسجيل موظف جديد
router.post('/register', register);

module.exports = router;
