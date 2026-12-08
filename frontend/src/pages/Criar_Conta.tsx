import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Sparkles,
  Users,
  Kanban,
  Moon,
  Sun,
} from 'lucide-react';
import logo from '../assets/logo_copyon_fundo_transparente.png';
import { API_BASE_URL } from '../config/api';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import './Login.css';

export function Criar_Conta() {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmSenha, setConfirmSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (senha.length < 6) {
      setError('A senha deve conter pelo menos 6 caracteres.');
      return;
    }

    if (senha !== confirmSenha) {
      setError('As senhas não coincidem.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/usuario`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: nome.trim(),
          email: email.trim(),
          senha,
        }),
      });

      if (!response.ok) {
        let message = 'Não foi possível criar a conta. Verifique se o e-mail já está em uso.';
        try {
          const data = await response.json();
          if (data?.message) message = data.message;
        } catch {
          // resposta sem JSON
        }
        throw new Error(message);
      }

      setSuccess('Conta criada com sucesso! Redirecionando para o login...');
      showToast('Conta criada com sucesso!', 'success');
      window.setTimeout(() => navigate('/'), 1300);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erro ao criar conta.');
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
          <span className="auth-showcase-badge">
            <Sparkles size={14} />
            Comece em segundos
          </span>
          <h2 className="auth-showcase-title">
            Crie seu espaço de trabalho ágil e convide sua equipe.
          </h2>
          <p className="auth-showcase-subtitle">
            Estruture seus projetos em quadros, blocos e checklists com autenticação protegida por
            BCrypt e tokens JWT stateless.
          </p>

          <div className="auth-mini-board" aria-hidden="true">
            <div className="auth-mini-col">
              <div className="auth-mini-col-head">
                <span className="auth-mini-dot" style={{ background: '#f59e0b' }} />
                To Do
              </div>
              <div className="auth-mini-card">Criar primeiro quadro</div>
              <div className="auth-mini-card">Convidar colaboradores</div>
            </div>
            <div className="auth-mini-col">
              <div className="auth-mini-col-head">
                <span className="auth-mini-dot" style={{ background: '#3b82f6' }} />
                Doing
              </div>
              <div className="auth-mini-card">Priorizar entregas</div>
            </div>
            <div className="auth-mini-col">
              <div className="auth-mini-col-head">
                <span className="auth-mini-dot" style={{ background: '#10b981' }} />
                Done
              </div>
              <div className="auth-mini-card done">Cadastro seguro</div>
            </div>
          </div>
        </div>

        <div className="auth-showcase-footer">
          <span className="auth-showcase-feature">
            <ShieldCheck size={15} /> Senha criptografada
          </span>
          <span className="auth-showcase-feature">
            <Kanban size={15} /> Quadros ilimitados
          </span>
          <span className="auth-showcase-feature">
            <Users size={15} /> Colaboração por e-mail
          </span>
        </div>
      </aside>

      {/* Formulário de Cadastro */}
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
            <h1>Crie sua conta</h1>
            <p>Preencha seus dados para começar a organizar suas tarefas.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {error && (
              <div className="auth-alert auth-alert-error" role="alert">
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="auth-alert auth-alert-success" role="status">
                <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{success}</span>
              </div>
            )}

            <div className="kb-field">
              <label htmlFor="reg-name" className="kb-label">
                Nome completo
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon">
                  <User size={16} />
                </span>
                <input
                  id="reg-name"
                  type="text"
                  className="kb-input auth-input-with-icon"
                  placeholder="Seu nome completo"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            </div>

            <div className="kb-field">
              <label htmlFor="reg-email" className="kb-label">
                E-mail
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon">
                  <Mail size={16} />
                </span>
                <input
                  id="reg-email"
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
              <label htmlFor="reg-password" className="kb-label">
                Senha
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon">
                  <Lock size={16} />
                </span>
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  className="kb-input auth-input-with-icon auth-input-with-toggle"
                  placeholder="Mínimo de 6 caracteres"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  autoComplete="new-password"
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

            <div className="kb-field">
              <label htmlFor="reg-confirm" className="kb-label">
                Confirmar senha
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon">
                  <Lock size={16} />
                </span>
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  className="kb-input auth-input-with-icon"
                  placeholder="Repita sua senha"
                  value={confirmSenha}
                  onChange={(e) => setConfirmSenha(e.target.value)}
                  autoComplete="new-password"
                  required
                />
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
                  Criando conta...
                </>
              ) : (
                <>
                  Criar conta
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="auth-footer-link">
            Já possui uma conta? <Link to="/">Entrar agora</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
