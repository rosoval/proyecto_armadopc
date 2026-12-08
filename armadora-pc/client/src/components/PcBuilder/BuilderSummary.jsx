// Muestra el costo, permite guardar el armado y presenta los armados anteriores de la plataforma.
export default function BuilderSummary({
  entries,
  totalPrice,
  user,
  onRequestAuth,
  buildName,
  onBuildNameChange,
  onSubmit,
  saving,
  socketMatch,
  ramMatch,
  saveError,
  saveMessage,
  savedBuilds,
  selectedPlatform,
  showSavedBuilds,
  onToggleSavedBuilds,
  savedBuildsError,
  deleteError,
  deletingBuildId,
  onDeleteBuild,
}) {
  return (
    <aside className="builder-summary">
      <h3>Resumen de tu PC</h3>
      <ul className="summary-list">
        {entries.length === 0 ? (
          <li className="empty-summary">Aún no has seleccionado componentes.</li>
        ) : entries.map(({ categoryName, product, quantity }) => (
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

      <form className="save-build-form" onSubmit={onSubmit}>
        <label htmlFor="build-name">Nombre del armado</label>
        <input
          id="build-name"
          type="text"
          maxLength={80}
          placeholder="Ej. PC para juegos"
          value={buildName}
          onChange={(event) => onBuildNameChange(event.target.value)}
        />
        <button
          className="btn-finish-build"
          type="submit"
          disabled={saving || entries.length === 0 || !socketMatch || !ramMatch}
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
            onClick={onToggleSavedBuilds}
          >
            {showSavedBuilds
              ? 'Ocultar mis armados'
              : `Ver mis armados ${selectedPlatform.toUpperCase()} (${savedBuilds.length})`}
          </button>
          {showSavedBuilds && (
            <div className="saved-builds-list">
              {savedBuildsError && <p className="build-feedback error" role="alert">{savedBuildsError}</p>}
              {deleteError && <p className="build-feedback error" role="alert">{deleteError}</p>}
              {!savedBuildsError && savedBuilds.length === 0 && (
                <p className="empty-summary">Todavía no tienes armados guardados para {selectedPlatform.toUpperCase()}.</p>
              )}
              {savedBuilds.map((build) => (
                <article key={build.id} className="saved-build-card">
                  <div className="saved-build-heading">
                    <strong>{build.name}</strong>
                    <span>${Number(build.totalPrice).toFixed(2)} USD</span>
                  </div>
                  <button
                    className="saved-build-delete"
                    type="button"
                    disabled={deletingBuildId === build.id}
                    onClick={() => onDeleteBuild(build)}
                  >
                    {deletingBuildId === build.id ? 'Eliminando...' : 'Eliminar armado'}
                  </button>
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
  );
}
