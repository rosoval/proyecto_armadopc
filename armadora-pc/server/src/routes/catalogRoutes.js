const { getAvailableCategories } = require('../services/catalogService');

// Añade el endpoint que entrega al cliente el catálogo de componentes disponible.
module.exports = function registerCatalogRoutes(app, { prisma }) {
  app.get('/api/categories', async (req, res) => {
    try {
      const categories = await getAvailableCategories(prisma);
      return res.json({ success: true, categories });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });
};
