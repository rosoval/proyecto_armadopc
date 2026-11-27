import { useEffect, useState } from 'react';
import './PcBuilder.css';
import {
  checkCompatibility,
  fetchSavedBuilds,
  getBuildSummary,
  getCategoryProducts,
  getCategoryType,
  getPlatformCpus,
  getSelectedEntries,
  removeSelectedPart,
  saveBuild,
  updateSelectedParts,
  updateSelectedQuantity,
} from './pcBuilderFunctions';
import { useAuth } from '../../context/useAuth';

export default function PcBuilder({ categories = [], onRequestAuth }) {
  // Sesión del usuario y estado local del armador.
  const { user } = useAuth();
  const [selectedPlatform, setSelectedPlatform] = useState(null);
  const [selectedParts, setSelectedParts] = useState({});
  const [buildName, setBuildName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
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
  const visibleSavedBuilds = savedBuildsOwnerId === user?.id ? savedBuilds : [];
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

  // Quita una pieza o modifica su cantidad.
  function handleRemovePart(categoryName, productId) {
    setSelectedParts((previous) => removeSelectedPart(previous, categoryName, productId));
    setSaveMessage('');
  }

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
      const build = await saveBuild(name, selectedEntries);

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
        <div className="categories-selection">
          {safeCategories.length === 0 ? (
            <p className="builder-empty">No se encontraron categorías disponibles.</p>
          ) : safeCategories.map((category) => {
            if (!category || typeof category.name !== 'string') return null;
            const currentParts = selectedParts[category.name] || [];
            const products = getCategoryProducts(
              category,
              selectedCpu,
              selectedMotherboard,
              selectedPlatform,
              platformSockets,
            );
            const type = getCategoryType(category.name);
            const multiple = type === 'ram' || type === 'storage';

            return (
              <section key={category.id || category.name} className="category-slot-card">
                <h3>{category.name}</h3>
                {multiple && (
                  <p className="category-hint">Puedes agregar varios productos y ajustar sus unidades.</p>
                )}
                {currentParts.map(({ product, quantity }) => (
                  <div key={product.id} className="selected-item-info">
                    <span className="item-name">{product.name}</span>
                    <span className="item-price">${Number(product.price).toFixed(2)} USD c/u</span>
                    {multiple && (
                      <label className="quantity-control">
                        Cantidad
                        <input
                          type="number"
                          min="1"
                          max="16"
                          value={quantity}
                          onChange={(event) => handleQuantityChange(
                            category.name,
                            product.id,
                            event.target.value,
                          )}
                        />
                      </label>
                    )}
                    <button
                      className="btn-remove"
                      type="button"
                      onClick={() => handleRemovePart(category.name, product.id)}
                    >
                      Quitar
                    </button>
                  </div>
                ))}
                {(!multiple && currentParts.length > 0) ? null : (
                  <div className="select-dropdown-container">
                    <select
                      value=""
                      onChange={(event) => {
                        const product = products.find((item) => String(item.id) === event.target.value);
                        if (product) handleSelectPart(category, product);
                      }}
                    >
                      <option value="" disabled>
                        {products.length ? '-- Selecciona un componente --' : '-- No hay componentes compatibles --'}
                      </option>
                      {products.map((product) => (
                        <option
                          key={product.id}
                          value={product.id}
                          disabled={currentParts.some((part) => part.product.id === product.id)}
                        >
                          {product.name} (${Number(product.price).toFixed(2)} USD)
                          {product.socket ? ` [Socket: ${product.socket}]` : ''}
                          {product.ramType ? ` [${product.ramType}]` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Totales, acceso, formulario de guardado y armados previos. */}
        <aside className="builder-summary">
          <h3>Resumen de tu PC</h3>
          <ul className="summary-list">
            {selectedEntries.length === 0 ? (
              <li className="empty-summary">Aún no has seleccionado componentes.</li>
            ) : selectedEntries.map(({ categoryName, product, quantity }) => (
              <li key={`${categoryName}-${product.id}`} className="summary-item">
                <span>
                  <strong>{categoryName}:</strong> {product.name}
                  {quantity > 1 ? ` × ${quantity}` : ''}
                </span>
                <span>${(Number(product.price) * quantity).toFixed(2)} USD</span>
              </li>
            ))}
          </ul>

          <div className="summary-total">
            <h3>Total estimado</h3>
            <span className="total-price">${totalPrice.toFixed(2)} USD</span>
          </div>

          <form className="save-build-form" onSubmit={handleSaveBuild}>
            <label htmlFor="build-name">Nombre del armado</label>
            <input
              id="build-name"
              type="text"
              maxLength={80}
              placeholder="Ej. PC para juegos"
              value={buildName}
              onChange={(event) => setBuildName(event.target.value)}
            />
            <button
              className="btn-finish-build"
              type="submit"
              disabled={saving || selectedEntries.length === 0 || !socketMatch || !ramMatch}
            >
              {saving ? 'Guardando...' : 'Guardar armado en mi cuenta'}
            </button>
          </form>
          {!user && (
            <p className="builder-login-hint">
              Necesitas <button type="button" onClick={onRequestAuth}>iniciar sesión</button> para guardar tus armados.
            </p>
          )}
          {saveError && <p className="build-feedback error" role="alert">{saveError}</p>}
          {saveMessage && <p className="build-feedback success" role="status">{saveMessage}</p>}

          {user && (
            <section className="saved-builds-section">
              <button
                type="button"
                className="saved-builds-toggle"
                onClick={() => setShowSavedBuilds((visible) => !visible)}
              >
                {showSavedBuilds ? 'Ocultar mis armados' : `Ver mis armados guardados (${visibleSavedBuilds.length})`}
              </button>
              {showSavedBuilds && (
                <div className="saved-builds-list">
                  {visibleSavedBuildsError && <p className="build-feedback error" role="alert">{visibleSavedBuildsError}</p>}
                  {!visibleSavedBuildsError && visibleSavedBuilds.length === 0 && (
                    <p className="empty-summary">Todavía no tienes armados guardados.</p>
                  )}
                  {visibleSavedBuilds.map((build) => (
                    <article key={build.id} className="saved-build-card">
                      <div className="saved-build-heading">
                        <strong>{build.name}</strong>
                        <span>${Number(build.totalPrice).toFixed(2)} USD</span>
                      </div>
                      <time dateTime={build.createdAt}>
                        {new Date(build.createdAt).toLocaleDateString('es')}
                      </time>
                      <ul>
                        {build.items.map(({ id, product, quantity }) => (
                          <li key={id}>
                            {product.category.name}: {product.name}
                            {quantity > 1 ? ` × ${quantity}` : ''}
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </aside>
      </div>
        </>
      )}
    </div>
  );
}
