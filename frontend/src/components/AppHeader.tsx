import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Moon, Sun, ArrowLeft } from 'lucide-react';
import logo from '../assets/logo_copyon_fundo_transparente.png';
import { IS_DEMO_MODE } from '../config/api';
import { useTheme } from '../context/ThemeContext';
import './AppHeader.css';

interface AppHeaderProps {
  userName?: string;
  userEmail?: string;
  backTo?: string;
  backLabel?: string;
  centerContent?: React.ReactNode;
  rightActions?: React.ReactNode;
}

function getInitials(name?: string, email?: string): string {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AppHeader({
  userName,
  userEmail,
  backTo,
  backLabel = 'Meus Quadros',
  centerContent,
  rightActions,
}: AppHeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('email');
    localStorage.removeItem('userName');
    navigate('/');
  };

  const displayName = userName || localStorage.getItem('userName') || '';
  const displayEmail = userEmail || localStorage.getItem('email') || '';

  return (
    <header className="app-header">
      <div className="app-header-left">
        {backTo ? (
          <Link to={backTo} className="app-back-link">
            <ArrowLeft size={16} />
            <span>{backLabel}</span>
          </Link>
        ) : (
          <Link to="/home" className="app-brand">
            <div className="app-brand-mark">
              <img src={logo} alt="CopyOn Logo" />
            </div>
            <div className="app-brand-text">
              <span className="app-brand-name">CopyOn</span>
              <span className="app-brand-tag">Kanban</span>
            </div>
          </Link>
        )}
      </div>

      {centerContent && <div className="app-header-center">{centerContent}</div>}

      <div className="app-header-right">
        {IS_DEMO_MODE && (
          <span
            title="Modo de demonstração interativo usando localStorage (sem backend conectado)"
            style={{
              fontSize: '0.72rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              padding: '0.28rem 0.6rem',
              borderRadius: '999px',
              background: 'var(--status-doing-soft)',
              color: 'var(--status-doing)',
            }}
          >
            Demo
          </span>
        )}

        {rightActions}

        <button
          type="button"
          className="kb-btn-icon app-header-icon-btn"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
          aria-label="Alternar tema"
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        <div
          className={`app-user-chip ${displayName ? '' : 'compact'}`}
          title={displayEmail}
        >
          <div className="app-avatar">{getInitials(displayName, displayEmail)}</div>
          {displayName && <span className="app-user-name">{displayName}</span>}
        </div>

        <button
          type="button"
          className="kb-btn-icon app-logout-btn"
          onClick={handleLogout}
          title="Sair da conta"
          aria-label="Sair da conta"
        >
          <LogOut size={17} />
        </button>
      </div>
    </header>
  );
}
