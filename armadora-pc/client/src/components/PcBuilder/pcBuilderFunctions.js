const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
import { getCategoryType, getCpuBrand, getSavedBuildPlatform } from './buildPlatform.js';

export { getCategoryType, getSavedBuildPlatform };

/**
 * Obtiene los procesadores de las categorías de productos que coinciden con la plataforma indicada.
 */
export function getPlatformCpus(categories, platform) {
  const cpuCategory = categories.find((category) => getCategoryType(category.name) === 'cpu');
  return (cpuCategory?.products || []).filter((product) => getCpuBrand(product.name) === platform);
}

/**
 * Convierte las piezas agrupadas por categoría en una lista plana con categoría, producto y cantidad.
 */
export function getSelectedEntries(selectedParts) {
  return Object.entries(selectedParts).flatMap(([categoryName, parts]) => (
    parts.map(({ product, quantity }) => ({ categoryName, product, quantity }))
  ));
}

/**
 * Calcula el costo total, el consumo estimado y si la fuente seleccionada alcanza para el armado.
 */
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

/**
 * Comprueba que el procesador use el socket de la placa y que la memoria coincida con su tipo de RAM.
 */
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

/**
 * Filtra productos de una categoría según la plataforma, el socket y el tipo de RAM seleccionados.
 */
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

/**
 * Agrega o reemplaza un producto seleccionado y elimina componentes incompatibles con la nueva selección.
 */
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

/**
 * Quita de una categoría el producto cuyo identificador coincide y conserva los demás seleccionados.
 */
export function removeSelectedPart(previous, categoryName, productId) {
  const updated = { ...previous };
  const remaining = (updated[categoryName] || []).filter(
    ({ product }) => product.id !== productId,
  );
  if (remaining.length) updated[categoryName] = remaining;
  else delete updated[categoryName];
  return updated;
}

/**
 * Cambia la cantidad de un producto si es un entero entre 1 y 16; si no, conserva la selección actual.
 */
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

/**
 * Solicita a la API los armados guardados y permite cancelar la solicitud mediante un AbortSignal.
 */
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

/**
 * Envía a la API un armado con su nombre, plataforma y productos con sus cantidades.
 */
export async function saveBuild(name, platform, entries) {
  const response = await fetch(`${API_URL}/api/builds`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      name,
      platform,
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

/**
 * Solicita al servidor eliminar un armado de la cuenta actual.
 */
export async function deleteBuild(buildId) {
  const response = await fetch(`${API_URL}/api/builds/${buildId}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.error || 'No se pudo eliminar el armado.');
  }
}
