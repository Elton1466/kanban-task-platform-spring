import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Kanban,
  ArrowUpRight,
  FolderKanban,
  Pencil,
  Trash2,
  Loader2,
  LayoutGrid,
  Sparkles,
} from 'lucide-react';
import { API_BASE_URL } from '../config/api';
import { AppHeader } from '../components/AppHeader';
import { Modal, ConfirmDialog } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import './Home.css';

interface PageSummary {
  id: number;
  title: string;
  path: string;
}

interface UserData {
  id: number;
  name: string;
  email: string;
  pages: PageSummary[];
}

const BOARD_ACCENTS = [
  'linear-gradient(135deg, #6366f1, #8b5cf6)',
  'linear-gradient(135deg, #0ea5e9, #2563eb)',
  'linear-gradient(135deg, #10b981, #059669)',
  'linear-gradient(135deg, #f59e0b, #ea580c)',
  'linear-gradient(135deg, #ec4899, #8b5cf6)',
  'linear-gradient(135deg, #14b8a6, #0284c7)',
];

function getAccent(id: number): string {
  return BOARD_ACCENTS[Math.abs(id) % BOARD_ACCENTS.length];
}

export function Home() {
  const [isLoading, setIsLoading] = useState(true);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newBoardName, setNewBoardName] = useState('');
  const [createStarterBlocks, setCreateStarterBlocks] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Rename modal state
  const [editingBoard, setEditingBoard] = useState<PageSummary | null>(null);
  const [renameValue, setRenameValue] = useState('');

  // Delete dialog state
  const [deletingBoard, setDeletingBoard] = useState<PageSummary | null>(null);

  const navigate = useNavigate();
  const { showToast } = useToast();

  const authHeaders = useCallback(() => {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  const fetchUserData = useCallback(async () => {
    try {
      const email = localStorage.getItem('email');
      const token = localStorage.getItem('token');

      if (!email || !token) {
        navigate('/');
        return;
      }

      const response = await fetch(
        `${API_BASE_URL}/usuario/email/${encodeURIComponent(email)}`,
        { headers: authHeaders() }
      );

      if (response.status === 401 || response.status === 403) {
        localStorage.removeItem('token');
        localStorage.removeItem('email');
        showToast('Sessão expirada. Faça login novamente.', 'info');
        navigate('/');
        return;
      }

      if (!response.ok) throw new Error('Erro ao buscar dados do usuário');

      const data = await response.json();

      localStorage.setItem('userName', data.nome);

      setUserData({
        id: data.idUsuario,
        name: data.nome,
        email: data.email,
        pages: (data.paginas ?? []).map((p: { idPagina: number; nome: string }) => ({
          id: p.idPagina,
          title: p.nome,
          path: `/board/${p.idPagina}`,
        })),
      });
    } catch (err) {
      console.error(err);
      showToast('Não foi possível carregar seus quadros.', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [authHeaders, navigate, showToast]);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);

  const filteredPages = useMemo(() => {
    if (!userData) return [];
    const term = searchQuery.trim().toLowerCase();
    if (!term) return userData.pages;
    return userData.pages.filter((p) => p.title.toLowerCase().includes(term));
  }, [userData, searchQuery]);

  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newBoardName.trim();
    if (!trimmed || !userData) return;

    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/pagina`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ nome: trimmed }),
      });

      if (!response.ok) throw new Error('Erro ao criar quadro');

      const created = await response.json();
      const newPageId: number = created.idPagina;

      await fetch(`${API_BASE_URL}/paginas/${newPageId}/usuarios`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ email: userData.email, papel: 'adm' }),
      });

      if (createStarterBlocks) {
        const starterBlocks = [
          { nome: 'Backlog', estado: 'todo' },
          { nome: 'Em andamento', estado: 'doing' },
          { nome: 'Finalizado', estado: 'done' },
        ];
        await Promise.all(
          starterBlocks.map((block) =>
            fetch(`${API_BASE_URL}/bloco`, {
              method: 'POST',
              headers: authHeaders(),
              body: JSON.stringify({ ...block, idPagina: newPageId }),
            })
          )
        );
      }

      setUserData((prev) =>
        prev
          ? {
              ...prev,
              pages: [
                ...prev.pages,
                { id: newPageId, title: trimmed, path: `/board/${newPageId}` },
              ],
            }
          : prev
      );

      setCreateOpen(false);
      setNewBoardName('');
      showToast(`Quadro "${trimmed}" criado com sucesso!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Não foi possível criar o quadro.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRenameBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBoard) return;
    const trimmed = renameValue.trim();
    if (!trimmed || trimmed === editingBoard.title) {
      setEditingBoard(null);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/pagina/${editingBoard.id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ nome: trimmed }),
      });

      if (!response.ok) throw new Error('Falha ao renomear');

      setUserData((prev) =>
        prev
          ? {
              ...prev,
              pages: prev.pages.map((p) =>
                p.id === editingBoard.id ? { ...p, title: trimmed } : p
              ),
            }
          : prev
      );
      setEditingBoard(null);
      showToast('Quadro renomeado com sucesso.', 'success');
    } catch {
      showToast('Erro ao renomear o quadro.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBoard = async () => {
    if (!deletingBoard) return;
    setSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/pagina/${deletingBoard.id}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!response.ok) throw new Error('Falha ao excluir');

      setUserData((prev) =>
        prev
          ? { ...prev, pages: prev.pages.filter((p) => p.id !== deletingBoard.id) }
          : prev
      );
      showToast(`Quadro "${deletingBoard.title}" excluído.`, 'info');
      setDeletingBoard(null);
    } catch {
      showToast('Erro ao excluir o quadro.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const firstName = userData?.name?.split(' ')[0] || 'Usuário';

  return (
    <div className="home-page">
      <AppHeader userName={userData?.name} userEmail={userData?.email} />

      <main className="home-main">
        <section className="home-hero">
          <div>
            <span className="home-eyebrow">
              <Sparkles size={14} /> Workspace
            </span>
            <h1 className="home-title">Olá, {firstName}</h1>
            <p className="home-subtitle">
              Gerencie seus quadros Kanban, acompanhe sprints e colabore com sua equipe.
            </p>
          </div>

          <button
            type="button"
            className="kb-btn kb-btn-primary"
            onClick={() => {
              setNewBoardName('');
              setCreateStarterBlocks(true);
              setCreateOpen(true);
            }}
          >
            <Plus size={17} />
            Novo Quadro
          </button>
        </section>

        <section className="home-toolbar">
          <div className="home-search-wrap">
            <span className="home-search-icon">
              <Search size={16} />
            </span>
            <input
              type="text"
              className="kb-input home-search-input"
              placeholder="Buscar quadros por nome..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="home-toolbar-meta">
            <span className="home-count-pill">
              <LayoutGrid size={14} />
              {userData?.pages.length ?? 0}{' '}
              {(userData?.pages.length ?? 0) === 1 ? 'quadro' : 'quadros'}
            </span>
          </div>
        </section>

        <section className="boards-grid">
          {isLoading ? (
            <div className="home-state-box">
              <Loader2 size={32} className="kb-spin" style={{ color: 'var(--accent-primary)' }} />
              <h3>Carregando seus quadros...</h3>
              <p>Sincronizando suas páginas com o servidor.</p>
            </div>
          ) : filteredPages.length > 0 ? (
            <>
              {filteredPages.map((page) => (
                <article
                  key={page.id}
                  className="board-card"
                  onClick={() => navigate(page.path)}
                >
                  <div
                    className="board-card-accent"
                    style={{ background: getAccent(page.id) }}
                  />

                  <div className="board-card-body">
                    <div className="board-card-top">
                      <div
                        className="board-card-icon"
                        style={{ background: getAccent(page.id) }}
                      >
                        <Kanban size={18} />
                      </div>

                      <div
                        className="board-card-actions"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="kb-btn-icon"
                          title="Renomear quadro"
                          aria-label={`Renomear ${page.title}`}
                          onClick={() => {
                            setEditingBoard(page);
                            setRenameValue(page.title);
                          }}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="kb-btn-icon"
                          title="Excluir quadro"
                          aria-label={`Excluir ${page.title}`}
                          style={{ color: 'var(--danger)' }}
                          onClick={() => setDeletingBoard(page)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <h3 className="board-card-title">{page.title}</h3>
                    <p className="board-card-desc">
                      Organize blocos e tarefas nas colunas To Do, Doing e Done.
                    </p>
                  </div>

                  <div className="board-card-footer">
                    <span>Quadro #{page.id}</span>
                    <span className="board-card-open">
                      Abrir quadro <ArrowUpRight size={14} />
                    </span>
                  </div>
                </article>
              ))}

              <button
                type="button"
                className="board-card-create"
                onClick={() => {
                  setNewBoardName('');
                  setCreateStarterBlocks(true);
                  setCreateOpen(true);
                }}
              >
                <div className="board-card-create-icon">
                  <Plus size={22} />
                </div>
                <strong style={{ fontSize: '0.94rem' }}>Criar novo quadro</strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Inicie um novo projeto ou sprint
                </span>
              </button>
            </>
          ) : searchQuery.trim() ? (
            <div className="home-state-box">
              <div className="home-state-icon">
                <Search size={24} />
              </div>
              <h3>Nenhum quadro encontrado</h3>
              <p>Nenhum quadro corresponde a "{searchQuery}".</p>
              <button
                type="button"
                className="kb-btn kb-btn-secondary"
                onClick={() => setSearchQuery('')}
              >
                Limpar busca
              </button>
            </div>
          ) : (
            <div className="home-state-box">
              <div className="home-state-icon">
                <FolderKanban size={26} />
              </div>
              <h3>Seu workspace está vazio</h3>
              <p>
                Crie seu primeiro quadro Kanban para organizar tarefas em colunas e acompanhar o
                andamento do projeto.
              </p>
              <button
                type="button"
                className="kb-btn kb-btn-primary"
                onClick={() => {
                  setNewBoardName('');
                  setCreateStarterBlocks(true);
                  setCreateOpen(true);
                }}
              >
                <Plus size={17} />
                Criar primeiro quadro
              </button>
            </div>
          )}
        </section>
      </main>

      <footer className="home-footer">
        CopyOn Kanban &middot; Spring Boot 3 + React 19 + JWT Security
      </footer>

      {/* Modal: Criar Quadro */}
      <Modal
        open={createOpen}
        title="Criar novo quadro"
        icon={<Kanban size={18} style={{ color: 'var(--accent-primary)' }} />}
        onClose={() => !submitting && setCreateOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="kb-btn kb-btn-secondary"
              onClick={() => setCreateOpen(false)}
              disabled={submitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="create-board-form"
              className="kb-btn kb-btn-primary"
              disabled={submitting || !newBoardName.trim()}
            >
              {submitting ? 'Criando...' : 'Criar quadro'}
            </button>
          </>
        }
      >
        <form id="create-board-form" onSubmit={handleCreateBoard} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div className="kb-field">
            <label htmlFor="new-board-name" className="kb-label">
              Nome do quadro
            </label>
            <input
              id="new-board-name"
              type="text"
              className="kb-input"
              placeholder="Ex.: Sprint Q2, App Mobile, Estudos IFSP..."
              value={newBoardName}
              onChange={(e) => setNewBoardName(e.target.value)}
              autoFocus
              required
            />
          </div>

          <label className="home-checkbox-row">
            <input
              type="checkbox"
              checked={createStarterBlocks}
              onChange={(e) => setCreateStarterBlocks(e.target.checked)}
            />
            <span>
              <strong>Criar blocos iniciais automaticamente</strong>
              Adiciona os blocos Backlog (To Do), Em andamento (Doing) e Finalizado (Done) para
              você começar de imediato.
            </span>
          </label>
        </form>
      </Modal>

      {/* Modal: Renomear Quadro */}
      <Modal
        open={Boolean(editingBoard)}
        title="Renomear quadro"
        icon={<Pencil size={17} style={{ color: 'var(--accent-primary)' }} />}
        onClose={() => !submitting && setEditingBoard(null)}
        footer={
          <>
            <button
              type="button"
              className="kb-btn kb-btn-secondary"
              onClick={() => setEditingBoard(null)}
              disabled={submitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="rename-board-form"
              className="kb-btn kb-btn-primary"
              disabled={submitting || !renameValue.trim()}
            >
              {submitting ? 'Salvando...' : 'Salvar nome'}
            </button>
          </>
        }
      >
        <form id="rename-board-form" onSubmit={handleRenameBoard}>
          <div className="kb-field">
            <label htmlFor="rename-board-input" className="kb-label">
              Novo nome
            </label>
            <input
              id="rename-board-input"
              type="text"
              className="kb-input"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              autoFocus
              required
            />
          </div>
        </form>
      </Modal>

      {/* Dialog: Excluir Quadro */}
      <ConfirmDialog
        open={Boolean(deletingBoard)}
        title="Excluir quadro"
        description={`Tem certeza que deseja excluir permanentemente o quadro "${deletingBoard?.title}"? Todos os blocos e tarefas vinculados serão removidos.`}
        confirmLabel="Excluir quadro"
        danger
        loading={submitting}
        onConfirm={handleDeleteBoard}
        onCancel={() => setDeletingBoard(null)}
      />
    </div>
  );
}
