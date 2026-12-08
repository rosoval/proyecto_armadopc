require('dotenv').config();

const app = require('./app');
const PORT = process.env.PORT || 4000;

// Inicia el servidor HTTP en el puerto configurado.
app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
