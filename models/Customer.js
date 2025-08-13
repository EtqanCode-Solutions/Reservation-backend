// models/Customer.js
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const Customer = sequelize.define('Customer', {
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  secondphone: {
    type: DataTypes.STRING,
    allowNull: false,
  },
});

module.exports = Customer;
