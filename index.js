// index.js
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { connectDB, sequelize } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const { seedAdmin } = require('./Seed/adminSeed');

// تحميل المتغيرات
dotenv.config();

// ====== تسجيل الموديلات ليعرفها Sequelize ======
require('./models/Room');
require('./models/Customer');
require('./models/Employee');
require('./models/Booking');
require('./models/Log');

// ====== الراوتس ======
const roomRoutes = require('./routes/roomRoutes');
const customerRoutes = require('./routes/customerRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const logRoutes = require('./routes/logRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// لو هتشغّل ورا Nginx/Proxy
app.set('trust proxy', 1);

// ====== CORS مضبوط على قائمة السماح من env ======
const ORIGINS = (process.env.FRONTEND_URL || 'http://localhost:4200')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, cb) {
    // السماح لطلبات بدون Origin (مثلاً curl/health) + السماح لو موجود بالقائمة
    if (!origin || ORIGINS.includes(origin)) return cb(null, true);
    return cb(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
  allowedHeaders: 'Content-Type, Authorization, X-Requested-With',
  exposedHeaders: 'X-Total-Count',
};

// ====== Parsers ======
app.use(express.json({ limit: '1mb' }));

// ====== Routes ======
app.get('/', (_req, res) => {
  res.send('Welcome to AtoZ Reservation API');
});

// Health checks
app.get('/health', (_req, res) => res.json({ ok: true }));
app.get('/health/db', async (_req, res) => {
  try {
    await sequelize.query('SELECT 1');
    res.json({ db: 'ok' });
  } catch (e) {
    res.status(500).json({ db: 'fail', error: e.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/logs', logRoutes);

// ====== Connect DB + sync + seed ======
connectDB()
  .then(async () => {
    await sequelize.sync({ alter: true }); // للإنتاج استبدلها بمigrations لاحقًا
    console.log('✅ Database synced');

    await seedAdmin();
    console.log('✅ Admin seeded');

    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`🌐 Allowed origins: ${ORIGINS.join(', ') || '(none)'}`);
    });
  })
  .catch((err) => {
    console.error('❌ Error connecting to DB:', err);
    process.exit(1);
  });

// (اختياري) هندلر أخطاء عام
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal Server Error' });
});
