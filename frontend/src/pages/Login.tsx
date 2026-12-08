import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Users,
  Kanban,
  Moon,
  Sun,
} from 'lucide-react';
import logo from '../assets/logo_copyon_fundo_transparente.png';
import { IS_DEMO_MODE } from '../config/api';
import { apiFetch, DEMO_USER_EMAIL, DEMO_USER_PASSWORD } from '../services/apiFetch';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import './Login.css';

export function Login() {
  const [email, setEmail] = useState(IS_DEMO_MODE ? DEMO_USER_EMAIL : '');
  const [senha, setSenha] = useState(IS_DEMO_MODE ? DEMO_USER_PASSWORD : '');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await apiFetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), senha }),
      });

      if (!response.ok) {
        throw new Error('E-mail ou senha inválidos. Verifique suas credenciais.');
      }

      const data = await response.json();
      localStorage.setItem('token', data.token);
      localStorage.setItem('email', email.trim());

      showToast(
        IS_DEMO_MODE ? 'Modo Demo iniciado com quadros de exemplo!' : 'Login realizado com sucesso!',
        'success'
      );
      navigate('/home');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao conectar com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <button
        type="button"
        className="kb-btn-icon auth-theme-toggle"
        onClick={toggleTheme}
        title={theme === 'dark' ? 'Alternar para tema claro' : 'Alternar para tema escuro'}
        aria-label="Alternar tema"
      >
        {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
      </button>

      {/* Painel Visual Lateral */}
      <aside className="auth-showcase">
        <div className="auth-showcase-brand">
          <div className="auth-showcase-logo">
            <img src={logo} alt="CopyOn Logo" />
          </div>
          <span className="auth-showcase-brand-name">CopyOn Kanban</span>
        </div>

        <div className="auth-showcase-hero">
          <h2 className="auth-showcase-title">
            Organize sprints, blocos e entregas em um só fluxo.
          </h2>
          <p className="auth-showcase-subtitle">
            Gerencie quadros colaborativos, arraste tarefas entre colunas e acompanhe o progresso da
            equipe em tempo real.
          </p>

          <div className="auth-mini-board" aria-hidden="true">
            <div className="auth-mini-col">
              <div className="auth-mini-col-head">
                <span className="auth-mini-dot" style={{ background: '#f59e0b' }} />
                To Do
              </div>
              <div className="auth-mini-card">Definir backlog da sprint</div>
              <div className="auth-mini-card">Revisar documentação API</div>
            </div>
            <div className="auth-mini-col">
              <div className="auth-mini-col-head">
                <span className="auth-mini-dot" style={{ background: '#3b82f6' }} />
                Doing
              </div>
              <div className="auth-mini-card">Implementar filtros Kanban</div>
              <div className="auth-mini-card">Testes de integração JWT</div>
            </div>
            <div className="auth-mini-col">
              <div className="auth-mini-col-head">
                <span className="auth-mini-dot" style={{ background: '#10b981' }} />
                Done
              </div>
              <div className="auth-mini-card done">Setup Spring Security</div>
              <div className="auth-mini-card done">Pipeline Docker CI</div>
            </div>
          </div>
        </div>

        <div className="auth-showcase-footer">
          <span className="auth-showcase-feature">
            <ShieldCheck size={15} /> JWT + BCrypt
          </span>
          <span className="auth-showcase-feature">
            <Kanban size={15} /> Drag &amp; Drop
          </span>
          <span className="auth-showcase-feature">
            <Users size={15} /> Quadros compartilhados
          </span>
        </div>
      </aside>

      {/* Formulário de Login */}
      <main className="auth-form-panel">
        <div className="auth-card">
          <div className="auth-mobile-brand">
            <div className="auth-showcase-logo">
              <img src={logo} alt="CopyOn Logo" />
            </div>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.1rem' }}>
              CopyOn Kanban
            </span>
          </div>

          <div className="auth-card-header">
            <h1>Bem-vindo de volta</h1>
            <p>
              {IS_DEMO_MODE
                ? 'Demonstração interativa: credenciais preenchidas — clique em Entrar para testar.'
                : 'Acesse sua conta para gerenciar seus quadros Kanban.'}
            </p>
          </div>

          <form className="auth-form" onSubmit={handleLogin}>
            {error && (
              <div className="auth-alert auth-alert-error" role="alert">
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}

            <div className="kb-field">
              <label htmlFor="login-email" className="kb-label">
                E-mail
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon">
                  <Mail size={16} />
                </span>
                <input
                  id="login-email"
                  type="email"
                  className="kb-input auth-input-with-icon"
                  placeholder="voce@exemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="kb-field">
              <label htmlFor="login-password" className="kb-label">
                Senha
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon">
                  <Lock size={16} />
                </span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="kb-input auth-input-with-icon auth-input-with-toggle"
                  placeholder="Digite sua senha"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="kb-btn-icon auth-password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="kb-btn kb-btn-primary auth-submit-btn"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="kb-spin" />
                  Entrando...
                </>
              ) : (
                <>
                  Entrar
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="auth-footer-link">
            Ainda não tem conta? <Link to="/criar-conta">Criar conta gratuitamente</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
