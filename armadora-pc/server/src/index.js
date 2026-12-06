require('dotenv').config();

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { randomBytes } = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { Pool } = require('pg');
const {
  hashPassword,
  isLegacyPasswordHash,
  signToken,
  verifyPassword,
  verifyToken,
} = require('./auth');

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET es obligatorio en producción.');
}

const tokenSecret = process.env.JWT_SECRET || randomBytes(32).toString('hex');
if (!process.env.JWT_SECRET) {
  console.warn('JWT_SECRET no está configurado; las sesiones locales se invalidarán al reiniciar.');
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const app = express();
const AUTH_COOKIE_NAME = 'authToken';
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

const publicUser = ({ id, name, email, createdAt }) => ({
  id,
  name,
  email,
  createdAt,
});

const authError = (res, status, message) => (
  res.status(status).json({ success: false, error: message })
);

function getAuthenticatedUserId(req) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  const tokenData = token ? verifyToken(token, tokenSecret) : null;
  const userId = tokenData ? Number(tokenData.sub) : NaN;
  return Number.isSafeInteger(userId) && userId > 0 ? userId : null;
}

function setAuthCookie(res, userId) {
  res.cookie(AUTH_COOKIE_NAME, signToken(userId, tokenSecret), authCookieOptions);
}

function clearAuthCookie(res) {
  const { maxAge, ...clearOptions } = authCookieOptions;
  res.clearCookie(AUTH_COOKIE_NAME, clearOptions);
}

app.post('/api/auth/register', async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string'
    ? req.body.email.trim().toLowerCase()
    : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!name || name.length > 80) {
    return authError(res, 400, 'Ingresa un nombre de hasta 80 caracteres.');
  }
  if (
    email.length > 254
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return authError(res, 400, 'Ingresa un correo electrónico válido.');
  }
  if (password.length < 8 || password.length > 128) {
    return authError(res, 400, 'La contraseña debe tener entre 8 y 128 caracteres.');
  }

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash: await hashPassword(password),
      },
    });

    setAuthCookie(res, user.id);
    return res.status(201).json({
      success: true,
      user: publicUser(user),
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return authError(res, 409, 'Ya existe una cuenta con ese correo electrónico.');
    }
    console.error('Error al registrar usuario:', error);
    return authError(res, 500, 'No se pudo crear la cuenta. Inténtalo más tarde.');
  }
});

app.post('/api/auth/login', async (req, res) => {
  const email = typeof req.body?.email === 'string'
    ? req.body.email.trim().toLowerCase()
    : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return authError(res, 400, 'Ingresa tu correo y contraseña.');
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return authError(res, 401, 'El correo o la contraseña no son correctos.');
    }

    if (isLegacyPasswordHash(user.passwordHash)) {
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await hashPassword(password) },
      });
    }

    setAuthCookie(res, user.id);
    return res.json({
      success: true,
      user: publicUser(user),
    });
  } catch (error) {
    console.error('Error al iniciar sesión:', error);
    return authError(res, 500, 'No se pudo iniciar sesión. Inténtalo más tarde.');
  }
});

app.post('/api/auth/logout', (req, res) => {
  clearAuthCookie(res);
  return res.json({ success: true });
});

app.get('/api/auth/me', async (req, res) => {
  const userId = getAuthenticatedUserId(req);
  if (!userId) {
    clearAuthCookie(res);
    return authError(res, 401, 'La sesión no es válida. Inicia sesión de nuevo.');
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return authError(res, 401, 'La cuenta ya no existe. Inicia sesión de nuevo.');
    }
    return res.json({ success: true, user: publicUser(user) });
  } catch (error) {
    console.error('Error al consultar la sesión:', error);
    return authError(res, 500, 'No se pudo comprobar la sesión.');
  }
});

app.get('/api/builds', async (req, res) => {
  const userId = getAuthenticatedUserId(req);
  if (!userId) return authError(res, 401, 'Inicia sesión para ver tus armados guardados.');

  try {
    const builds = await prisma.pcBuild.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          include: {
            product: {
              include: { category: true },
            },
          },
        },
      },
    });
    return res.json({ success: true, builds });
  } catch (error) {
    console.error('Error al consultar armados guardados:', error);
    return authError(res, 500, 'No se pudieron cargar tus armados guardados.');
  }
});

app.post('/api/builds', async (req, res) => {
  const userId = getAuthenticatedUserId(req);
  if (!userId) return authError(res, 401, 'Inicia sesión para guardar tu armado.');

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const requestedPlatform = req.body?.platform;
  if (requestedPlatform !== undefined && !['amd', 'intel'].includes(requestedPlatform)) {
    return authError(res, 400, 'La plataforma debe ser AMD o Intel.');
  }
  const items = req.body?.items;
  if (!name || name.length > 80) {
    return authError(res, 400, 'El nombre del armado debe tener entre 1 y 80 caracteres.');
  }
  if (!Array.isArray(items) || items.length < 1 || items.length > 50) {
    return authError(res, 400, 'Selecciona entre 1 y 50 componentes para guardar el armado.');
  }

  const itemByProductId = new Map();
  for (const item of items) {
    if (
      !Number.isSafeInteger(item?.productId)
      || item.productId < 1
      || !Number.isSafeInteger(item?.quantity)
      || item.quantity < 1
      || item.quantity > 16
      || itemByProductId.has(item.productId)
    ) {
      return authError(res, 400, 'Hay componentes o cantidades inválidos en el armado.');
    }
    itemByProductId.set(item.productId, item.quantity);
  }

  try {
    const products = await prisma.product.findMany({
      where: { id: { in: [...itemByProductId.keys()] } },
      include: { category: true },
    });
    if (products.length !== itemByProductId.size) {
      return authError(res, 400, 'Uno o más componentes ya no están disponibles.');
    }

    const categoryType = (categoryName) => {
      const normalized = categoryName.toLowerCase();
      if (normalized.includes('procesador')) return 'cpu';
      if (normalized.includes('placa madre') || normalized.includes('motherboard')) return 'motherboard';
      if (normalized.includes('ram') || normalized.includes('memoria')) return 'ram';
      if (normalized.includes('almacenamiento') || normalized.includes('storage')) return 'storage';
      return `category:${normalized}`;
    };

    const quantitiesByType = new Map();
    for (const product of products) {
      const type = categoryType(product.category.name);
      quantitiesByType.set(type, (quantitiesByType.get(type) || 0) + itemByProductId.get(product.id));
      if (type !== 'ram' && type !== 'storage' && itemByProductId.get(product.id) !== 1) {
        return authError(res, 400, 'Solo RAM y almacenamiento permiten varias unidades.');
      }
    }
    if ([...quantitiesByType.entries()].some(([type, quantity]) => (
      !['ram', 'storage'].includes(type) && quantity > 1
    ))) {
      return authError(res, 400, 'Solo puedes elegir un componente por categoría.');
    }

    const cpu = products.find((product) => categoryType(product.category.name) === 'cpu');
    const motherboard = products.find((product) => categoryType(product.category.name) === 'motherboard');
    if (cpu && motherboard && cpu.socket && cpu.socket !== motherboard.socket) {
      return authError(res, 400, 'El procesador y la placa madre deben tener el mismo socket.');
    }
    const inferredPlatform = cpu?.name.toLowerCase().startsWith('intel ')
      ? 'intel'
      : cpu?.name.toLowerCase().startsWith('amd ')
        ? 'amd'
        : motherboard?.socket?.toLowerCase().startsWith('lga')
          ? 'intel'
          : motherboard?.socket?.toLowerCase().startsWith('am')
            ? 'amd'
            : null;
    if (requestedPlatform && inferredPlatform && requestedPlatform !== inferredPlatform) {
      return authError(res, 400, 'La plataforma seleccionada no coincide con los componentes.');
    }
    if (motherboard?.ramType) {
      const incompatibleRam = products.some((product) => (
        categoryType(product.category.name) === 'ram'
        && product.ramType
        && product.ramType !== motherboard.ramType
      ));
      if (incompatibleRam) {
        return authError(res, 400, 'La memoria RAM debe ser compatible con la placa madre.');
      }
    }

    const totalPrice = products.reduce(
      (total, product) => total + product.price * itemByProductId.get(product.id),
      0,
    );
    const build = await prisma.pcBuild.create({
      data: {
        name,
        platform: requestedPlatform || inferredPlatform,
        totalPrice,
        userId,
        items: {
          create: products.map((product) => ({
            productId: product.id,
            quantity: itemByProductId.get(product.id),
          })),
        },
      },
      include: {
        items: {
          include: {
            product: { include: { category: true } },
          },
        },
      },
    });
    return res.status(201).json({ success: true, build });
  } catch (error) {
    console.error('Error al guardar armado:', error);
    return authError(res, 500, 'No se pudo guardar el armado. Inténtalo más tarde.');
  }
});

app.get('/api/categories', async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      include: { products: true },
    });
    const withoutDdr3 = (product) => ![
      product.name,
      product.description,
      product.ramType,
    ].some((value) => typeof value === 'string' && /ddr\s*3/i.test(value));
    const availableCategories = categories.map((category) => ({
      ...category,
      products: category.products.filter(withoutDdr3),
    }));
    const supportedSockets = new Set(
      availableCategories
        .filter((category) => (
          category.name.toLowerCase().includes('placa madre')
          || category.name.toLowerCase().includes('motherboard')
        ))
        .flatMap((category) => category.products.map((product) => product.socket))
        .filter(Boolean),
    );
    const filteredCategories = availableCategories.map((category) => (
      category.name.toLowerCase().includes('procesador')
        ? {
          ...category,
          products: category.products.filter((product) => supportedSockets.has(product.socket)),
        }
        : category
    ));
    res.json({ success: true, categories: filteredCategories });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});