// Clasifica categorías para aplicar reglas específicas de compatibilidad y cantidad.
const categoryType = (categoryName) => {
  const normalized = categoryName.toLowerCase();
  if (normalized.includes('procesador')) return 'cpu';
  if (normalized.includes('placa madre') || normalized.includes('motherboard')) return 'motherboard';
  if (normalized.includes('ram') || normalized.includes('memoria')) return 'ram';
  if (normalized.includes('almacenamiento') || normalized.includes('storage')) return 'storage';
  return `category:${normalized}`;
};

class BuildValidationError extends Error {}

// Busca armados guardados por el usuario en orden de creación descendente.
function getUserBuilds(prisma, userId) {
  return prisma.pcBuild.findMany({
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
}

// Elimina el armado solo dentro del conjunto de registros del propietario.
function deleteUserBuild(prisma, userId, buildId) {
  return prisma.pcBuild.deleteMany({
    where: { id: buildId, userId },
  });
}

// Valida componentes, compatibilidad, precio y guarda el armado completo.
async function createUserBuild(prisma, userId, body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const requestedPlatform = body?.platform;
  if (requestedPlatform !== undefined && !['amd', 'intel'].includes(requestedPlatform)) {
    throw new BuildValidationError('La plataforma debe ser AMD o Intel.');
  }
  const items = body?.items;
  if (!name || name.length > 80) {
    throw new BuildValidationError('El nombre del armado debe tener entre 1 y 80 caracteres.');
  }
  if (!Array.isArray(items) || items.length < 1 || items.length > 50) {
    throw new BuildValidationError('Selecciona entre 1 y 50 componentes para guardar el armado.');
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
      throw new BuildValidationError('Hay componentes o cantidades inválidos en el armado.');
    }
    itemByProductId.set(item.productId, item.quantity);
  }

  const products = await prisma.product.findMany({
    where: { id: { in: [...itemByProductId.keys()] } },
    include: { category: true },
  });
  if (products.length !== itemByProductId.size) {
    throw new BuildValidationError('Uno o más componentes ya no están disponibles.');
  }

  const quantitiesByType = new Map();
  for (const product of products) {
    const type = categoryType(product.category.name);
    const quantity = itemByProductId.get(product.id);
    quantitiesByType.set(type, (quantitiesByType.get(type) || 0) + quantity);
    if (type !== 'ram' && type !== 'storage' && quantity !== 1) {
      throw new BuildValidationError('Solo RAM y almacenamiento permiten varias unidades.');
    }
  }
  if ([...quantitiesByType.entries()].some(([type, quantity]) => (
    !['ram', 'storage'].includes(type) && quantity > 1
  ))) {
    throw new BuildValidationError('Solo puedes elegir un componente por categoría.');
  }

  const cpu = products.find((product) => categoryType(product.category.name) === 'cpu');
  const motherboard = products.find(
    (product) => categoryType(product.category.name) === 'motherboard',
  );
  if (cpu && motherboard && cpu.socket && cpu.socket !== motherboard.socket) {
    throw new BuildValidationError('El procesador y la placa madre deben tener el mismo socket.');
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
    throw new BuildValidationError('La plataforma seleccionada no coincide con los componentes.');
  }
  if (motherboard?.ramType) {
    const incompatibleRam = products.some((product) => (
      categoryType(product.category.name) === 'ram'
      && product.ramType
      && product.ramType !== motherboard.ramType
    ));
    if (incompatibleRam) {
      throw new BuildValidationError('La memoria RAM debe ser compatible con la placa madre.');
    }
  }

  const totalPrice = products.reduce(
    (total, product) => total + product.price * itemByProductId.get(product.id),
    0,
  );
  return prisma.pcBuild.create({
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
}

module.exports = {
  BuildValidationError,
  createUserBuild,
  deleteUserBuild,
  getUserBuilds,
};
