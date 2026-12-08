// Obtiene categorías y oculta piezas DDR3 y procesadores sin una placa compatible.
async function getAvailableCategories(prisma) {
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

  return availableCategories.map((category) => (
    category.name.toLowerCase().includes('procesador')
      ? {
        ...category,
        products: category.products.filter((product) => supportedSockets.has(product.socket)),
      }
      : category
  ));
}

module.exports = { getAvailableCategories };
