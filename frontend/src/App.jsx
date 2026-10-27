import { BrowserRouter } from 'react-router-dom';
<<<<<<< HEAD
import AppRoutes from './routes/AppRoutes';
=======
import { Toaster } from 'react-hot-toast';
import AppRoutes from './routes/AppRoutes';
import HealthProvider from './components/common/HealthProvider';
import { AuthProvider } from './context/AuthContext';
>>>>>>> staging

function App() {
  return (
    <BrowserRouter>
<<<<<<< HEAD
      <AppRoutes />
=======
      <AuthProvider>
        <HealthProvider>
          <AppRoutes />
          <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
        </HealthProvider>
      </AuthProvider>
>>>>>>> staging
    </BrowserRouter>
  );
}

export default App;
