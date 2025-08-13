// models/Employee.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');
const bcrypt = require('bcryptjs');  // مكتبة لتشفير كلمة المرور

const Employee = sequelize.define('Employee', {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
  },
});

// قبل حفظ الموظف، نقوم بتشفير كلمة المرور
Employee.beforeCreate(async (employee) => {
  const hashedPassword = await bcrypt.hash(employee.password, 10); // تشفير كلمة المرور
  employee.password = hashedPassword;
});

Employee.prototype.validatePassword = async function (password) {
  return await bcrypt.compare(password, this.password); // للتحقق من كلمة المرور عند تسجيل الدخول
};

module.exports = Employee;
