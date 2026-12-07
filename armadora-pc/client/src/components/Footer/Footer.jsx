import './Footer.css';

// Muestra el pie de página y el año actual.
export default function Footer() {
  return (
    <footer className="main-footer">
      {/* Descripción de la aplicación y año actual. */}
      <div className="footer-container">
        <p>🛠️ <strong>PC Builder Pro</strong> — Tu asistente inteligente de armado de PC.</p>
        <p className="footer-copy">© {new Date().getFullYear()} — Todos los derechos reservados.</p>
      </div>
    </footer>
  );
}