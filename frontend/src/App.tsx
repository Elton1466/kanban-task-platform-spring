import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { Login } from './pages/Login';
import { Criar_Conta } from './pages/Criar_Conta';
import { Home } from './pages/Home';
import KanbanBoard from './pages/KanbanBoard';

function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <Router>
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/criar-conta" element={<Criar_Conta />} />
            <Route path="/home" element={<Home />} />
            <Route path="/board/:id" element={<KanbanBoard />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
