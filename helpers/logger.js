// helpers/logger.js
const Log = require('../models/Log');

const getClientIp = (req) =>
  (req.headers['x-forwarded-for']?.split(',').shift()?.trim())
  || req.connection?.remoteAddress
  || req.socket?.remoteAddress
  || req.ip
  || null;

/**
 * logEvent(req, { action, entityType, entityId, message, meta, userId })
 * - action: مثال 'booking.create' | 'booking.update' | 'booking.cancel' | 'auth.login'
 * - entityType: مثال 'Booking'
 * - entityId: رقم السجل (إن توفر)
 * - message: نص مختصر
 * - meta: بيانات إضافية (object)
 * - userId: اختياري؛ لو مش مرسل بناخده من req.user?.id
 */
exports.logEvent = async (req, {
  action, entityType = null, entityId = null, message = null, meta = null, userId = null
}) => {
  try {
    await Log.create({
      action,
      entityType,
      entityId,
      message,
      meta,
      userId: userId ?? req.user?.id ?? null,
      ip: getClientIp(req),
      userAgent: req.headers['user-agent'] || null,
    });
  } catch (e) {
    // ما نكسرش الطلب علشان اللوج فشل — فقط سجّل في السيرفر
    console.error('logEvent error:', e.message);
  }
};