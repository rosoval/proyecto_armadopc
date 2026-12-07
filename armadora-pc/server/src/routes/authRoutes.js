const {
  hashPassword,
  isLegacyPasswordHash,
  signToken,
  verifyPassword,
} = require('../auth');
const { authError, getAuthenticatedUserId } = require('../routeHelpers');

// Quita la contraseña y su hash antes de devolver un usuario al navegador.
const publicUser = ({ id, name, email, createdAt }) => ({
  id,
  name,
  email,
  createdAt,
});

// Añade los endpoints para crear cuenta, iniciar sesión, comprobar sesión y salir.
module.exports = function registerAuthRoutes(app, {
  prisma,
  tokenSecret,
  authCookieName,
  authCookieOptions,
}) {
  // Crea la cookie de sesión firmada que el navegador enviará en futuras solicitudes.
  const setAuthCookie = (res, userId) => {
    res.cookie(authCookieName, signToken(userId, tokenSecret), authCookieOptions);
  };
  // Elimina la cookie de sesión con las mismas opciones con las que se creó.
  const clearAuthCookie = (res) => {
    const { maxAge, ...clearOptions } = authCookieOptions;
    res.clearCookie(authCookieName, clearOptions);
  };

  // Valida los datos nuevos, guarda la contraseña como hash y crea la cuenta.
  app.post('/api/auth/register', async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string'
      ? req.body.email.trim().toLowerCase()
      : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!name || name.length > 80) {
      return authError(res, 400, 'Ingresa un nombre de hasta 80 caracteres.');
    }
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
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
      return res.status(201).json({ success: true, user: publicUser(user) });
    } catch (error) {
      if (error.code === 'P2002') {
        return authError(res, 409, 'Ya existe una cuenta con ese correo electrónico.');
      }
      console.error('Error al registrar usuario:', error);
      return authError(res, 500, 'No se pudo crear la cuenta. Inténtalo más tarde.');
    }
  });

  // Comprueba las credenciales y, si coinciden, inicia una sesión.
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
      return res.json({ success: true, user: publicUser(user) });
    } catch (error) {
      console.error('Error al iniciar sesión:', error);
      return authError(res, 500, 'No se pudo iniciar sesión. Inténtalo más tarde.');
    }
  });

  // Cierra la sesión borrando la cookie del navegador.
  app.post('/api/auth/logout', (req, res) => {
    clearAuthCookie(res);
    return res.json({ success: true });
  });

  // Comprueba la cookie y devuelve los datos públicos del usuario conectado.
  app.get('/api/auth/me', async (req, res) => {
    const userId = getAuthenticatedUserId(req, tokenSecret);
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
};
