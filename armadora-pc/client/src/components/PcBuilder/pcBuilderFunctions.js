const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

// Clasifica categorías y filtra procesadores por plataforma.
export function getCategoryType(name) {
  const normalized = name.toLowerCase();
  if (normalized.includes('procesador')) return 'cpu';
  if (normalized.includes('placa madre') || normalized.includes('motherboard')) return 'motherboard';
  if (normalized.includes('ram') || normalized.includes('memoria')) return 'ram';
  if (normalized.includes('almacenamiento') || normalized.includes('storage')) return 'storage';
  return 'single';
}

function getCpuBrand(name) {
  const normalized = name.trim().toLowerCase();
  if (normalized.startsWith('intel ')) return 'intel';
  if (normalized.startsWith('amd ')) return 'amd';
  return null;
}

export function getPlatformCpus(categories, platform) {
  const cpuCategory = categories.find((category) => getCategoryType(category.name) === 'cpu');
  return (cpuCategory?.products || []).filter((product) => getCpuBrand(product.name) === platform);
}

// Prepara las piezas seleccionadas y calcula precios y compatibilidad.
export function getSelectedEntries(selectedParts) {
  return Object.entries(selectedParts).flatMap(([categoryName, parts]) => (
    parts.map(({ product, quantity }) => ({ categoryName, product, quantity }))
  ));
}

export function getBuildSummary(entries) {
  const totalPrice = entries.reduce(
    (total, { product, quantity }) => total + (Number(product.price) || 0) * quantity,
    0,
  );
  const totalWattage = entries.reduce(
    (total, { categoryName, product, quantity }) => (
      categoryName.toLowerCase().includes('fuente')
        ? total
        : total + (Number(product.wattage) || 0) * quantity
    ),
    0,
  );
  const selectedPsu = entries.find(({ categoryName }) => (
    categoryName.toLowerCase().includes('fuente')
  ))?.product;

  return {
    totalPrice,
    selectedPsu,
    psuSufficient: !selectedPsu?.wattage || Number(selectedPsu.wattage) >= totalWattage,
  };
}

export function checkCompatibility(cpu, motherboard, entries) {
  return {
    socketMatch: !cpu?.socket || !motherboard || cpu.socket === motherboard.socket,
    ramMatch: !motherboard?.ramType || entries.every(({ categoryName, product }) => (
      getCategoryType(categoryName) !== 'ram'
      || !product.ramType
      || product.ramType === motherboard.ramType
    )),
  };
}

export function getCategoryProducts(category, cpu, motherboard, platform, platformSockets) {
  let products = Array.isArray(category.products) ? category.products.filter(Boolean) : [];
  const type = getCategoryType(category.name);

  if (type === 'cpu' && platform) {
    products = products.filter((product) => getCpuBrand(product.name) === platform);
  }
  if (type === 'motherboard' && platform) {
    const compatibleSockets = cpu?.socket ? [cpu.socket] : platformSockets;
    products = products.filter((product) => compatibleSockets.includes(product.socket));
  }
  if (type === 'ram' && motherboard?.ramType) {
    products = products.filter((product) => (
      !product.ramType || product.ramType === motherboard.ramType
    ));
  }
  return products;
}

// Actualiza la selección respetando las reglas de compatibilidad.
export function updateSelectedParts(previous, category, product, motherboardName, categories) {
  const currentParts = previous[category.name] || [];
  const updated = { ...previous };
  const type = getCategoryType(category.name);

  if (type === 'ram' || type === 'storage') {
    if (currentParts.some((part) => part.product.id === product.id)) return previous;
    updated[category.name] = [...currentParts, { product, quantity: 1 }];
  } else {
    updated[category.name] = [{ product, quantity: 1 }];
  }

  if (type === 'cpu' && motherboardName) {
    const board = updated[motherboardName]?.[0]?.product;
    if (board && product.socket && board.socket !== product.socket) {
      delete updated[motherboardName];
    }
  }

  const motherboard = updated[motherboardName]?.[0]?.product;
  if (!motherboard?.ramType) return updated;

  for (const item of categories) {
    if (getCategoryType(item.name) !== 'ram') continue;
    updated[item.name] = (updated[item.name] || []).filter(({ product: ram }) => (
      !ram.ramType || ram.ramType === motherboard.ramType
    ));
    if (updated[item.name].length === 0) delete updated[item.name];
  }
  return updated;
}

export function removeSelectedPart(previous, categoryName, productId) {
  const updated = { ...previous };
  const remaining = (updated[categoryName] || []).filter(
    ({ product }) => product.id !== productId,
  );
  if (remaining.length) updated[categoryName] = remaining;
  else delete updated[categoryName];
  return updated;
}

export function updateSelectedQuantity(previous, categoryName, productId, quantity) {
  const nextQuantity = Number(quantity);
  if (!Number.isInteger(nextQuantity) || nextQuantity < 1 || nextQuantity > 16) {
    return previous;
  }
  return {
    ...previous,
    [categoryName]: previous[categoryName].map((part) => (
      part.product.id === productId ? { ...part, quantity: nextQuantity } : part
    )),
  };
}

// Lee y guarda armados a través de la API con la cookie de sesión.
export async function fetchSavedBuilds(signal) {
  const response = await fetch(`${API_URL}/api/builds`, {
    credentials: 'include',
    signal,
  });
  const data = await response.json();
  if (!response.ok || !data.success || !Array.isArray(data.builds)) {
    throw new Error(data.error || 'No se pudieron cargar tus armados.');
  }
  return data.builds;
}

export async function saveBuild(name, entries) {
  const response = await fetch(`${API_URL}/api/builds`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      name,
      items: entries.map(({ product, quantity }) => ({
        productId: product.id,
        quantity,
      })),
    }),
  });
  const data = await response.json();
  if (!response.ok || !data.success || !data.build) {
    throw new Error(data.error || 'No se pudo guardar el armado.');
  }
  return data.build;
}
