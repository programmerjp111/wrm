import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import AppRoutes from './routes/AppRoutes';
import HealthProvider from './components/common/HealthProvider';

function App() {
  return (
    <BrowserRouter>
      <HealthProvider>
        <AppRoutes />
        <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      </HealthProvider>
    </BrowserRouter>
  );
}

export default App;
