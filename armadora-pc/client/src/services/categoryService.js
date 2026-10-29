const CATEGORIES_URL = 'http://localhost:4000/api/categories';

export async function fetchCategories() {
  const response = await fetch(CATEGORIES_URL);

  if (!response.ok) {
    throw new Error(`El servidor respondió con el estado ${response.status}.`);
  }

  const data = await response.json();

  if (!Array.isArray(data?.categories)) {
    throw new Error('La respuesta del servidor no contiene una lista de categorías.');
  }

  return data.categories;
}
