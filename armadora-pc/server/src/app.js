const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const prisma = require('./config/database');
const {
  tokenSecret,
  authCookieName,
  authCookieOptions,
} = require('./config/session');
const registerAuthRoutes = require('./routes/authRoutes');
const registerBuildRoutes = require('./routes/buildRoutes');
const registerCatalogRoutes = require('./routes/catalogRoutes');

const app = express();
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// Configura el acceso del cliente, las cookies y el formato de las solicitudes.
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

// Conecta a la aplicación las rutas de cuenta, armados y catálogo.
registerAuthRoutes(app, {
  prisma,
  tokenSecret,
  authCookieName,
  authCookieOptions,
});
registerBuildRoutes(app, { prisma, tokenSecret });
registerCatalogRoutes(app, { prisma });

module.exports = app;
