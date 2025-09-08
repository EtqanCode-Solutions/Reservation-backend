// models/Employee.js
const { DataTypes, Model } = require('sequelize');
const bcrypt = require('bcryptjs');
const sequelize = require('../config/db').sequelize;

class Employee extends Model {
  async validatePassword(plain) {
    return bcrypt.compare(plain, this.password);
  }
  async setPassword(plain) {
    this.password = await bcrypt.hash(plain, 10);
  }
}

Employee.init({
  name:  { type: DataTypes.STRING, allowNull: false },
  phone: { type: DataTypes.STRING, unique: true, allowNull: false },
  password: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.ENUM('admin','user'), defaultValue: 'user' },
  mustChangePassword: { type: DataTypes.BOOLEAN, defaultValue: false }, // ⬅️ جديد
}, {
  sequelize,
  modelName: 'Employee',
  tableName: 'Employees',
  hooks: {
    beforeCreate: async (emp) => {
      if (emp.password && !emp.password.startsWith('$2')) {
        emp.password = await bcrypt.hash(emp.password, 10);
      }
      // لو أدمن بـ seed نخلّيه يغيّر الباسوورد أول مرّة
      if (emp.role === 'admin' && emp.mustChangePassword == null) {
        emp.mustChangePassword = true;
      }
    },
    beforeUpdate: async (emp) => {
      if (emp.changed('password') && !emp.password.startsWith('$2')) {
        emp.password = await bcrypt.hash(emp.password, 10);
      }
    }
  }
});

module.exports = Employee;
