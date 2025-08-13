const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { connectDB, sequelize } = require('./config/db'); // استيراد اتصال قاعدة البيانات وsequelize
const authRoutes = require('./routes/authRoutes');

// استيراد جميع الموديلات
const Room = require('./models/Room');
const Customer = require('./models/Customer');
const Employee = require('./models/Employee');
const Booking = require('./models/Booking');
const roomRoutes = require('./routes/roomRoutes'); 
const customerRoutes = require('./routes/customerRoutes'); 
const bookingRoutes = require('./routes/bookingRoutes'); 




dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());


// Routes
app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes); 
app.use('/api/customers', customerRoutes); 
app.use('/api/bookings', bookingRoutes);




// Connect to the database
connectDB();

// مزامنة الجداول مع قاعدة البيانات (sync)
sequelize.sync({ alter: true }).then(() => {
  console.log('Database synced');
}).catch((error) => {
  console.error('Error syncing database:', error);
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
