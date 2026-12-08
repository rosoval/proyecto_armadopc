const { randomBytes } = require('node:crypto');

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET es obligatorio en producción.');
}

const tokenSecret = process.env.JWT_SECRET || randomBytes(32).toString('hex');
if (!process.env.JWT_SECRET) {
  console.warn('JWT_SECRET no está configurado; las sesiones locales se invalidarán al reiniciar.');
}

const isProduction = process.env.NODE_ENV === 'production';

module.exports = {
  tokenSecret,
  authCookieName: 'authToken',
  authCookieOptions: {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  },
};
