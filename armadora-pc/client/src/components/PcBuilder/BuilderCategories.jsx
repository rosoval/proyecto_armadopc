import { getCategoryProducts, getCategoryType } from './pcBuilderFunctions';

// Dibuja las categorías y sus selectores, incluyendo las piezas elegidas y sus cantidades.
export default function BuilderCategories({
  categories,
  selectedParts,
  selectedCpu,
  selectedMotherboard,
  selectedPlatform,
  platformSockets,
  onSelectPart,
  onRemovePart,
  onQuantityChange,
}) {
  return (
    <div className="categories-selection">
      {categories.length === 0 ? (
        <p className="builder-empty">No se encontraron categorías disponibles.</p>
      ) : categories.map((category) => {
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
                      onChange={(event) => onQuantityChange(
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
                  onClick={() => onRemovePart(category.name, product.id)}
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
                    if (product) onSelectPart(category, product);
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
  );
}
