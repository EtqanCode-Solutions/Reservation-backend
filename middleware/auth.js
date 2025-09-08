// middleware/auth.js
const jwt = require('jsonwebtoken');
const Log = require('../models/Log'); // استورد نموذج اللوج

/** استخراج التوكن من الطلب */
const getTokenFromReq = (req) => {
  // 1) Authorization: Bearer <token>
  const auth = req.headers['authorization'] || req.headers['Authorization'];
  if (auth && typeof auth === 'string') {
    const parts = auth.trim().split(/\s+/);
    if (parts.length === 2 && parts[0].toLowerCase() === 'bearer' && parts[1]) {
      return parts[1].trim();
    }
  }
  // 2) x-access-token
  if (req.headers['x-access-token']) return String(req.headers['x-access-token']).trim();
  // 3) Cookie "token" (يتطلب cookie-parser)
  if (req.cookies?.token) return req.cookies.token;
  return null;
};

/** فكّ JWT وتعبئة req.user */
const decodeToken = (token) => {
  const secret = process.env.JWT_SECRET || 'your_secret_key';
  const decoded = jwt.verify(token, secret); // قد يرمي TokenExpiredError/JsonWebTokenError
  // تأكيد الحقول الأساسية
  const { id, name, role, exp, iat } = decoded || {};
  return { id, name, role, exp, iat, token };
};

/** ملحقات مفيدة على الطلب */
const attachUserHelpers = (req) => {
  req.userId   = req.user?.id ?? null;
  req.userRole = req.user?.role ?? null;
  req.isAdmin  = () => req.userRole === 'admin';
  req.hasRole  = (r) => Array.isArray(r) ? r.includes(req.userRole) : req.userRole === r;
};

/** حارس أساسي: يحتاج توكن صالح */
const requireAuth = (req, res, next) => {
  try {
    const token = getTokenFromReq(req);
    if (!token) {
      return res.status(401).json({ message: 'غير مصرح: لا يوجد توكن' });
    }
    req.user = decodeToken(token);
    attachUserHelpers(req);
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'انتهت صلاحية التوكن' });
    }
    return res.status(401).json({ message: 'توكن غير صالح' });
  }
};

/** اختياري: لو فيه توكن هيعدّي ويملأ req.user، لو مفيش يكمل عادي */
const optionalAuth = (req, _res, next) => {
  try {
    const token = getTokenFromReq(req);
    if (token) {
      req.user = decodeToken(token);
      attachUserHelpers(req);
    }
  } catch {
    // تجاهل أي خطأ، وكمّل بدون user
  }
  return next();
};

/** السماح لأدوار محددة فقط */
const authorizeRoles = (...allowed) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'غير مصرح: لا يوجد مستخدم' });
  }
  if (!allowed || allowed.length === 0) return next();
  if (!req.user.role || !allowed.includes(req.user.role)) {
    return res.status(403).json({ message: 'ممنوع: لا تملك صلاحية الوصول' });
  }
  return next();
};

/** مختصر لمدير فقط */
const authorizeAdmin = authorizeRoles('admin');

/** استرجاع قيمة من path نصّي داخل req (مثال: 'params.id' أو 'body.userId') */
const getByPath = (obj, path) => {
  if (!path || typeof path !== 'string') return undefined;
  return path.split('.').reduce((acc, key) => (acc ? acc[key] : undefined), obj);
};

/**
 * السماح لصاحب المورد (self) أو أدوار معينة.
 * selector: دالة (req)=>ownerId أو نص path مثل 'params.id' / 'body.userId'
 * مثال: authorizeSelfOrRoles((req)=>req.params.userId,'admin')
 * أو:   authorizeSelfOrRoles('params.userId','admin')
 */
const authorizeSelfOrRoles = (selector, ...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'غير مصرح' });

  let ownerId = null;
  if (typeof selector === 'function') ownerId = selector(req);
  else if (typeof selector === 'string') ownerId = getByPath(req, selector);

  if (ownerId != null && String(ownerId) === String(req.user.id)) {
    return next();
  }
  if (roles?.length && roles.includes(req.user.role)) {
    return next();
  }
  return res.status(403).json({ message: 'ممنوع: لا تملك صلاحية الوصول' });

  
};


const safeCreate = async (payload) => {
  try { await Log.create(payload); } catch (e) { /* ما نكسرش الريكوست */ }
};

/**
 * logAction(req, { action, entityType, entityId, message, meta })
 * - استخدمها جوه أي كنترولر بعد ما تتم العملية
 */
const logAction = async (req, opts = {}) => {
  const { action, entityType = null, entityId = null, message = null, meta = null } = opts;
  const userId = req?.user?.id ?? null;

  await safeCreate({
    action,
    entityType,
    entityId,
    message,
    meta,
    userId,
    ip: req.ip,
    userAgent: req.headers['user-agent'] || null,
  });
};



module.exports = {
  requireAuth,
  optionalAuth,
  authorizeRoles,
  authorizeAdmin,
  logAction,
  authorizeSelfOrRoles,
  requireAdmin: authorizeAdmin,
};
;
