// models/Log.js
const { DataTypes } = require('sequelize');
const Employee = require('./Employee'); // نضمن نفس instance بتاع sequelize
const sequelize = Employee.sequelize;

const Log = sequelize.define('Log', {
  id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },

  action: { type: DataTypes.STRING(50), allowNull: false },        // مثال: 'booking.create' | 'booking.update' | 'booking.cancel' | 'auth.login' ...
  entityType: { type: DataTypes.STRING(50), allowNull: true },     // مثال: 'Booking' | 'User' | 'Room' ...
  entityId: { type: DataTypes.INTEGER, allowNull: true },

  message: { type: DataTypes.STRING(500), allowNull: true },       // نص مختصر يوصف الحدث
  meta: { type: DataTypes.JSON, allowNull: true },                 // بيانات إضافية

  userId: { type: DataTypes.INTEGER, allowNull: true },            // صاحب الحدث (لو متاح)
  ip: { type: DataTypes.STRING(64), allowNull: true },
  userAgent: { type: DataTypes.TEXT, allowNull: true },
}, {
  tableName: 'logs',
  timestamps: true,  // createdAt/updatedAt
  updatedAt: false,  // غالباً مش هنحدّث اللوج
});

Log.belongsTo(Employee, { as: 'user', foreignKey: 'userId' });

module.exports = Log;
