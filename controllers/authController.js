// controllers/authController.js
const Employee = require('../models/Employee');
const jwt = require('jsonwebtoken');  // لتوليد توكن JWT
const bcrypt = require('bcryptjs');

// تسجيل الدخول
const login = async (req, res) => {
  const { phone, password } = req.body;

  try {
    // التحقق من وجود الموظف
    const employee = await Employee.findOne({ where: { phone } });

    if (!employee) {
      return res.status(400).json({ message: 'Employee not found' });
    }

    // التحقق من كلمة المرور
    const isPasswordValid = await employee.validatePassword(password);

    if (!isPasswordValid) {
      return res.status(400).json({ message: 'Invalid password' });
    }

    // إنشاء توكن JWT
    const token = jwt.sign({ id: employee.id, name: employee.name }, 'your_secret_key', { expiresIn: '7d' });

    res.status(200).json({ message: 'Login successful', token });
  } catch (error) {
    res.status(500).json({ message: 'Error logging in', error });
  }
};

// إنشاء موظف جديد
const register = async (req, res) => {
  const { name, phone, password } = req.body;
  console.log(req.body);  // طباعة البيانات المستلمة للتأكد من أنها صحيحة

  try {
    const existingEmployee = await Employee.findOne({ where: { phone } });

    if (existingEmployee) {
      return res.status(400).json({ message: 'Employee with this phone number already exists' });
    }

    const newEmployee = await Employee.create({
      name,
      phone,
      password,
    });

    res.status(201).json({ message: 'Employee created successfully', employee: newEmployee });
  } catch (error) {
    res.status(500).json({ message: 'Error creating employee', error });
  }
};

module.exports = { login, register };
