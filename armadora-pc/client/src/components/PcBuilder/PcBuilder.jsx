import { useEffect, useState } from 'react';
import './PcBuilder.css';
import {
  checkCompatibility,
  deleteBuild,
  fetchSavedBuilds,
  getBuildSummary,
  getCategoryType,
  getSavedBuildPlatform,
  getPlatformCpus,
  getSelectedEntries,
  removeSelectedPart,
  saveBuild,
  updateSelectedParts,
  updateSelectedQuantity,
} from './pcBuilderFunctions';
import { useAuth } from '../../context/useAuth';
import BuilderCategories from './BuilderCategories';
import BuilderSummary from './BuilderSummary';

// Controla la selección de piezas, compatibilidad y guardado de armados del usuario.
export default function PcBuilder({ categories = [], onRequestAuth }) {
  // Sesión del usuario y estado local del armador.
  const { user } = useAuth();
  const [selectedPlatform, setSelectedPlatform] = useState(null);
  const [selectedParts, setSelectedParts] = useState({});
  const [buildName, setBuildName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deletingBuildId, setDeletingBuildId] = useState(null);
  const [savedBuilds, setSavedBuilds] = useState([]);
  const [savedBuildsOwnerId, setSavedBuildsOwnerId] = useState(null);
  const [showSavedBuilds, setShowSavedBuilds] = useState(false);
  const [savedBuildsError, setSavedBuildsError] = useState('');
  const [savedBuildsErrorOwnerId, setSavedBuildsErrorOwnerId] = useState(null);

  // Categorías y piezas seleccionadas para calcular compatibilidad y precios.
  const safeCategories = Array.isArray(categories) ? categories.filter(Boolean) : [];
  const motherboardCategory = safeCategories.find((category) => getCategoryType(category.name) === 'motherboard');
  const motherboardName = motherboardCategory?.name;
  const selectedCpuCategory = safeCategories.find((category) => getCategoryType(category.name) === 'cpu');
  const selectedMotherboard = motherboardName ? selectedParts[motherboardName]?.[0]?.product : null;
  const selectedCpu = selectedCpuCategory
    ? selectedParts[selectedCpuCategory.name]?.[0]?.product
    : null;
  const platformCpus = getPlatformCpus(safeCategories, selectedPlatform);
  const platformSockets = [...new Set(platformCpus.map((cpu) => cpu.socket).filter(Boolean))];

  const selectedEntries = getSelectedEntries(selectedParts);
  const { totalPrice, selectedPsu, psuSufficient } = getBuildSummary(selectedEntries);
  const ownedSavedBuilds = savedBuildsOwnerId === user?.id ? savedBuilds : [];
  const visibleSavedBuilds = ownedSavedBuilds.filter(
    (build) => getSavedBuildPlatform(build) === selectedPlatform,
  );
  const visibleSavedBuildsError = savedBuildsErrorOwnerId === user?.id ? savedBuildsError : '';
  const { socketMatch, ramMatch } = checkCompatibility(
    selectedCpu,
    selectedMotherboard,
    selectedEntries,
  );

  // Carga los armados guardados cuando hay una sesión activa.
  useEffect(() => {
    if (!user) return undefined;
    const controller = new AbortController();

    fetchSavedBuilds(controller.signal)
      .then((builds) => {
        setSavedBuilds(builds);
        setSavedBuildsOwnerId(user.id);
        setSavedBuildsError('');
        setSavedBuildsErrorOwnerId(null);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          console.error('Error al cargar armados guardados:', error);
          setSavedBuildsError(error.message);
          setSavedBuildsErrorOwnerId(user.id);
        }
      });

    return () => controller.abort();
  }, [user]);

  // Actualiza la selección según los componentes compatibles.
  function handleSelectPart(category, product) {
    if (!category?.name || !product) return;

    setSelectedParts((previous) => updateSelectedParts(
      previous,
      category,
      product,
      motherboardName,
      safeCategories,
    ));
    setSaveMessage('');
    setSaveError('');
  }

  // Cambia la plataforma y reinicia las selecciones incompatibles.
  function handlePlatformChange(platform) {
    setSelectedPlatform(platform);
    setSelectedParts({});
    setSaveMessage('');
    setSaveError('');
  }

  // Quita del armado actual la pieza indicada por su categoría e identificador.
  function handleRemovePart(categoryName, productId) {
    setSelectedParts((previous) => removeSelectedPart(previous, categoryName, productId));
    setSaveMessage('');
  }

  // Actualiza la cantidad de una pieza, respetando los límites permitidos.
  function handleQuantityChange(categoryName, productId, quantity) {
    setSelectedParts((previous) => updateSelectedQuantity(
      previous,
      categoryName,
      productId,
      quantity,
    ));
    setSaveMessage('');
  }

  // Valida y guarda el armado en la cuenta del usuario.
  async function handleSaveBuild(event) {
    event.preventDefault();
    setSaveError('');
    setSaveMessage('');

    if (!user) {
      onRequestAuth();
      return;
    }
    if (selectedEntries.length === 0) {
      setSaveError('Selecciona componentes antes de guardar tu armado.');
      return;
    }
    if (!socketMatch || !ramMatch) {
      setSaveError('Corrige las incompatibilidades antes de guardar.');
      return;
    }

    setSaving(true);
    try {
      const name = buildName.trim() || `Armado ${new Date().toLocaleDateString('es')}`;
      const build = await saveBuild(name, selectedPlatform, selectedEntries);

      setSavedBuilds((previous) => [build, ...previous]);
      setSavedBuildsOwnerId(user.id);
      setShowSavedBuilds(true);
      setSaveMessage('Armado guardado en tu cuenta.');
      setBuildName('');
    } catch (error) {
      console.error('Error al guardar armado:', error);
      setSaveError(error instanceof TypeError
        ? 'No se pudo conectar con el servidor.'
        : error.message);
    } finally {
      setSaving(false);
    }
  }

  // Pide confirmación, elimina el armado del servidor y actualiza la lista visible.
  async function handleDeleteBuild(build) {
    if (!window.confirm(`¿Seguro que quieres eliminar el armado "${build.name}"? Esta acción no se puede deshacer.`)) {
      return;
    }

    setDeleteError('');
    setDeletingBuildId(build.id);
    try {
      await deleteBuild(build.id);
      setSavedBuilds((previous) => previous.filter((item) => item.id !== build.id));
    } catch (error) {
      console.error('Error al eliminar armado:', error);
      setDeleteError(error instanceof TypeError
        ? 'No se pudo conectar con el servidor.'
        : error.message);
    } finally {
      setDeletingBuildId(null);
    }
  }

  return (
    <div className="pc-builder-container">
      <h2>Asistente de Armado de PC</h2>
      <p className="builder-subtitle">
        Elige componentes compatibles. Puedes agregar varias memorias RAM y unidades de almacenamiento.
      </p>

      {/* Selección inicial de plataforma del procesador. */}
      {!selectedPlatform ? (
        <section className="platform-picker">
          <h3>Elige la plataforma de tu armado</h3>
          <div className="platform-buttons">
            <button type="button" onClick={() => handlePlatformChange('amd')}>
              Armar PC AMD
            </button>
            <button type="button" onClick={() => handlePlatformChange('intel')}>
              Armar PC Intel
            </button>
          </div>
        </section>
      ) : (
        <>
          <div className="selected-platform">
            <span>Plataforma seleccionada: <strong>{selectedPlatform.toUpperCase()}</strong></span>
            <button type="button" onClick={() => handlePlatformChange(null)}>
              Cambiar plataforma
            </button>
          </div>

      {/* Alertas sobre compatibilidad y potencia de la fuente. */}
      <div className="compatibility-alerts">
        {!socketMatch && (
          <div className="alert error" role="alert">
            El socket del procesador ({selectedCpu?.socket}) no coincide con el de la placa madre ({selectedMotherboard?.socket}).
          </div>
        )}
        {!ramMatch && (
          <div className="alert error" role="alert">
            La RAM seleccionada no es compatible con el tipo {selectedMotherboard?.ramType} de la placa madre.
          </div>
        )}
        {selectedPsu && !psuSufficient && (
          <div className="alert warning" role="status">
            La fuente seleccionada puede quedarse corta para los requerimientos del sistema.
          </div>
        )}
        {socketMatch && ramMatch && psuSufficient && selectedEntries.length > 0 && (
          <div className="alert success" role="status">
            Los componentes seleccionados son compatibles hasta el momento.
          </div>
        )}
      </div>

      {/* Selector de piezas y resumen del armado actual. */}
      <div className="builder-grid">
        <BuilderCategories
          categories={safeCategories}
          selectedParts={selectedParts}
          selectedCpu={selectedCpu}
          selectedMotherboard={selectedMotherboard}
          selectedPlatform={selectedPlatform}
          platformSockets={platformSockets}
          onSelectPart={handleSelectPart}
          onRemovePart={handleRemovePart}
          onQuantityChange={handleQuantityChange}
        />
        <BuilderSummary
          entries={selectedEntries}
          totalPrice={totalPrice}
          user={user}
          onRequestAuth={onRequestAuth}
          buildName={buildName}
          onBuildNameChange={setBuildName}
          onSubmit={handleSaveBuild}
          saving={saving}
          socketMatch={socketMatch}
          ramMatch={ramMatch}
          saveError={saveError}
          saveMessage={saveMessage}
          savedBuilds={visibleSavedBuilds}
          selectedPlatform={selectedPlatform}
          showSavedBuilds={showSavedBuilds}
          onToggleSavedBuilds={() => setShowSavedBuilds((visible) => !visible)}
          savedBuildsError={visibleSavedBuildsError}
          deleteError={deleteError}
          deletingBuildId={deletingBuildId}
          onDeleteBuild={handleDeleteBuild}
        />
      </div>
        </>
      )}
    </div>
  );
}
