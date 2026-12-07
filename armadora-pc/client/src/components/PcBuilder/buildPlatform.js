// Identifica el tipo de una categoría a partir de su nombre.
export function getCategoryType(name) {
  const normalized = name.toLowerCase();
  if (normalized.includes('procesador')) return 'cpu';
  if (normalized.includes('placa madre') || normalized.includes('motherboard')) return 'motherboard';
  if (normalized.includes('ram') || normalized.includes('memoria')) return 'ram';
  if (normalized.includes('almacenamiento') || normalized.includes('storage')) return 'storage';
  return 'single';
}

// Reconoce si el nombre de un procesador corresponde a Intel o AMD.
export function getCpuBrand(name) {
  const normalized = name.trim().toLowerCase();
  if (normalized.startsWith('intel ')) return 'intel';
  if (normalized.startsWith('amd ')) return 'amd';
  return null;
}

// Obtiene la plataforma guardada o la deduce de los componentes de armados antiguos.
export function getSavedBuildPlatform(build) {
  if (build?.platform === 'amd' || build?.platform === 'intel') return build.platform;

  const cpu = build?.items?.find(({ product }) => (
    getCategoryType(product?.category?.name || '') === 'cpu'
  ))?.product;
  const cpuBrand = cpu ? getCpuBrand(cpu.name) : null;
  if (cpuBrand) return cpuBrand;

  const motherboard = build?.items?.find(({ product }) => (
    getCategoryType(product?.category?.name || '') === 'motherboard'
  ))?.product;
  const socket = motherboard?.socket?.toLowerCase() || '';
  if (socket.startsWith('lga')) return 'intel';
  if (socket.startsWith('am')) return 'amd';
  return null;
}
