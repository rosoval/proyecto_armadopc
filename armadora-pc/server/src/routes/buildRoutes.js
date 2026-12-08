const { authError, getAuthenticatedUserId } = require('../routeHelpers');
const {
  BuildValidationError,
  createUserBuild,
  deleteUserBuild,
  getUserBuilds,
} = require('../services/buildService');

// Añade endpoints HTTP para consultar, guardar y eliminar armados del usuario.
module.exports = function registerBuildRoutes(app, { prisma, tokenSecret }) {
  // Devuelve solo los armados guardados por la persona que inició sesión.
  app.get('/api/builds', async (req, res) => {
    const userId = getAuthenticatedUserId(req, tokenSecret);
    if (!userId) return authError(res, 401, 'Inicia sesión para ver tus armados guardados.');

    try {
      const builds = await getUserBuilds(prisma, userId);
      return res.json({ success: true, builds });
    } catch (error) {
      console.error('Error al consultar armados guardados:', error);
      return authError(res, 500, 'No se pudieron cargar tus armados guardados.');
    }
  });

  // Elimina un armado solo si pertenece al usuario autenticado.
  app.delete('/api/builds/:id', async (req, res) => {
    const userId = getAuthenticatedUserId(req, tokenSecret);
    if (!userId) return authError(res, 401, 'Inicia sesión para eliminar un armado.');

    const buildId = Number(req.params.id);
    if (!Number.isSafeInteger(buildId) || buildId < 1) {
      return authError(res, 400, 'El identificador del armado no es válido.');
    }

    try {
      const result = await deleteUserBuild(prisma, userId, buildId);
      if (result.count === 0) {
        return authError(res, 404, 'No se encontró ese armado en tu cuenta.');
      }
      return res.json({ success: true });
    } catch (error) {
      console.error('Error al eliminar armado:', error);
      return authError(res, 500, 'No se pudo eliminar el armado. Inténtalo más tarde.');
    }
  });

  // Comprueba las reglas del armado y devuelve la respuesta creada por el servicio.
  app.post('/api/builds', async (req, res) => {
    const userId = getAuthenticatedUserId(req, tokenSecret);
    if (!userId) return authError(res, 401, 'Inicia sesión para guardar tu armado.');

    try {
      const build = await createUserBuild(prisma, userId, req.body);
      return res.status(201).json({ success: true, build });
    } catch (error) {
      if (error instanceof BuildValidationError) {
        return authError(res, 400, error.message);
      }
      console.error('Error al guardar armado:', error);
      return authError(res, 500, 'No se pudo guardar el armado. Inténtalo más tarde.');
    }
  });
};
