const { authError, getAuthenticatedUserId } = require('../routeHelpers');

// Agrupa nombres de categorías para aplicar reglas a CPU, placa, RAM y almacenamiento.
const categoryType = (categoryName) => {
  const normalized = categoryName.toLowerCase();
  if (normalized.includes('procesador')) return 'cpu';
  if (normalized.includes('placa madre') || normalized.includes('motherboard')) return 'motherboard';
  if (normalized.includes('ram') || normalized.includes('memoria')) return 'ram';
  if (normalized.includes('almacenamiento') || normalized.includes('storage')) return 'storage';
  return `category:${normalized}`;
};

// Añade endpoints para listar, validar y guardar armados, y para consultar el catálogo.
module.exports = function registerBuildRoutes(app, { prisma, tokenSecret }) {
  // Devuelve solo los armados guardados por la persona que inició sesión.
  app.get('/api/builds', async (req, res) => {
    const userId = getAuthenticatedUserId(req, tokenSecret);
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

  // Valida piezas y compatibilidad antes de guardar el armado asociado a su usuario.
  app.post('/api/builds', async (req, res) => {
    const userId = getAuthenticatedUserId(req, tokenSecret);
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

      const quantitiesByType = new Map();
      for (const product of products) {
        const type = categoryType(product.category.name);
        const quantity = itemByProductId.get(product.id);
        quantitiesByType.set(type, (quantitiesByType.get(type) || 0) + quantity);
        if (type !== 'ram' && type !== 'storage' && quantity !== 1) {
          return authError(res, 400, 'Solo RAM y almacenamiento permiten varias unidades.');
        }
      }
      if ([...quantitiesByType.entries()].some(([type, quantity]) => (
        !['ram', 'storage'].includes(type) && quantity > 1
      ))) {
        return authError(res, 400, 'Solo puedes elegir un componente por categoría.');
      }

      const cpu = products.find((product) => categoryType(product.category.name) === 'cpu');
      const motherboard = products.find(
        (product) => categoryType(product.category.name) === 'motherboard',
      );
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

  // Envía el catálogo al cliente, ocultando piezas DDR3 y procesadores sin placa compatible.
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
      return res.json({ success: true, categories: filteredCategories });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ success: false, error: error.message });
    }
  });
};
