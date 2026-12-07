const { verifyToken } = require('./auth');

// Devuelve errores de API con un formato uniforme.
const authError = (res, status, message) => (
  res.status(status).json({ success: false, error: message })
);

// Lee y valida la cookie de sesión para obtener el identificador del usuario.
function getAuthenticatedUserId(req, tokenSecret) {
  const token = req.cookies?.authToken;
  const tokenData = token ? verifyToken(token, tokenSecret) : null;
  const userId = tokenData ? Number(tokenData.sub) : NaN;
  return Number.isSafeInteger(userId) && userId > 0 ? userId : null;
}

module.exports = { authError, getAuthenticatedUserId };
