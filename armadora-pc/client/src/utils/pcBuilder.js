export function getSafeCategories(categories) {
  return Array.isArray(categories) ? categories.filter(Boolean) : [];
}

export function getSelectedPart(categories, selectedParts, keyword) {
  const category = categories.find(
    item => item && typeof item.name === 'string' && item.name.toLowerCase().includes(keyword)
  );

  return category ? selectedParts[category.name] : null;
}

export function getBuildSummary(selectedParts, selectedCpu, selectedMotherboard, selectedRam, selectedPsu) {
  const socketMatch = !(
    selectedCpu?.socket &&
    selectedMotherboard?.socket &&
    selectedCpu.socket !== selectedMotherboard.socket
  );
  const ramMatch = !(
    selectedMotherboard?.ramType &&
    selectedRam?.ramType &&
    selectedMotherboard.ramType !== selectedRam.ramType
  );
  const parts = Object.values(selectedParts);
  const totalWattage = parts.reduce((total, part) => total + (Number(part?.wattage) || 0), 0);
  const psuSufficient = !(
    selectedPsu?.wattage && Number(selectedPsu.wattage) < totalWattage
  );
  const totalPrice = parts.reduce((total, part) => total + (Number(part?.price) || 0), 0);

  return { socketMatch, ramMatch, totalWattage, psuSufficient, totalPrice };
}
