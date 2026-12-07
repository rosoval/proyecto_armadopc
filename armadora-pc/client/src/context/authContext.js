import { createContext } from 'react';

// Espacio compartido donde AuthProvider publica los datos de la cuenta.
const AuthContext = createContext(null);

export default AuthContext;
