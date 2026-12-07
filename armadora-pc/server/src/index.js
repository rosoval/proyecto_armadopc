require('dotenv').config();

// Crea el servidor, conecta la base de datos y registra las rutas de la API.
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { randomBytes } = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const registerAuthRoutes = require('./routes/authRoutes');
const registerBuildRoutes = require('./routes/buildRoutes');

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET es obligatorio en producción.');
}

const tokenSecret = process.env.JWT_SECRET || randomBytes(32).toString('hex');
if (!process.env.JWT_SECRET) {
  console.warn('JWT_SECRET no está configurado; las sesiones locales se invalidarán al reiniciar.');
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });
const app = express();
const authCookieName = 'authToken';
const isProduction = process.env.NODE_ENV === 'production';
const authCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? 'none' : 'lax',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('El origen no está permitido por CORS.'));
  },
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json());

registerAuthRoutes(app, {
  prisma,
  tokenSecret,
  authCookieName,
  authCookieOptions,
});
registerBuildRoutes(app, { prisma, tokenSecret });

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
