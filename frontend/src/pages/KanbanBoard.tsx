import { useEffect, useState, useCallback, useMemo, type DragEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Plus,
  MoreHorizontal,
  Pencil,
  Trash2,
  Check,
  GripVertical,
  Search,
  UserPlus,
  ArrowRightLeft,
  Loader2,
  AlertCircle,
  X,
} from 'lucide-react';
import { API_BASE_URL } from '../config/api';
import { AppHeader } from '../components/AppHeader';
import { Modal, ConfirmDialog } from '../components/Modal';
import { useToast } from '../context/ToastContext';
import './KanbanBoard.css';

interface Tarefa {
  idTarefa: number;
  texto: string;
  estado: boolean;
}

interface Bloco {
  idBloco: number;
  nome: string;
  estado: string; // todo | doing | done
  tarefas: Tarefa[];
}

interface Pagina {
  idPagina: number;
  nome: string;
  blocos: Bloco[];
}

type ColumnKey = 'todo' | 'doing' | 'done';
type StatusFilter = 'all' | 'pending' | 'completed';

interface ColumnMeta {
  key: ColumnKey;
  label: string;
  dotColor: string;
  badgeBg: string;
  badgeColor: string;
}

const COLUMNS: ColumnMeta[] = [
  {
    key: 'todo',
    label: 'To Do',
    dotColor: 'var(--status-todo)',
    badgeBg: 'var(--status-todo-soft)',
    badgeColor: 'var(--status-todo)',
  },
  {
    key: 'doing',
    label: 'Doing',
    dotColor: 'var(--status-doing)',
    badgeBg: 'var(--status-doing-soft)',
    badgeColor: 'var(--status-doing)',
  },
  {
    key: 'done',
    label: 'Done',
    dotColor: 'var(--status-done)',
    badgeBg: 'var(--status-done-soft)',
    badgeColor: 'var(--status-done)',
  },
];

export default function KanbanBoard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [pagina, setPagina] = useState<Pagina | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // Popover menus
  const [pageMenuOpen, setPageMenuOpen] = useState(false);
  const [openBlockMenuId, setOpenBlockMenuId] = useState<number | null>(null);
  const [openTaskMenuId, setOpenTaskMenuId] = useState<number | null>(null);

  // Inline creation state
  const [addingBlockInCol, setAddingBlockInCol] = useState<ColumnKey | null>(null);
  const [newBlockName, setNewBlockName] = useState('');
  const [addingTaskInBlock, setAddingTaskInBlock] = useState<number | null>(null);
  const [newTaskText, setNewTaskText] = useState('');

  // Drag & Drop state
  const [draggedBlockId, setDraggedBlockId] = useState<number | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<ColumnKey | null>(null);
  const [draggedTask, setDraggedTask] = useState<{ task: Tarefa; fromBlockId: number } | null>(null);
  const [dragOverBlockId, setDragOverBlockId] = useState<number | null>(null);

  // Modals state
  const [renamePageOpen, setRenamePageOpen] = useState(false);
  const [renamePageValue, setRenamePageValue] = useState('');
  const [deletePageOpen, setDeletePageOpen] = useState(false);

  const [editingBlock, setEditingBlock] = useState<Bloco | null>(null);
  const [renameBlockValue, setRenameBlockValue] = useState('');
  const [deletingBlock, setDeletingBlock] = useState<Bloco | null>(null);

  const [editingTask, setEditingTask] = useState<{ task: Tarefa; blockId: number } | null>(null);
  const [editTaskValue, setEditTaskValue] = useState('');
  const [deletingTask, setDeletingTask] = useState<Tarefa | null>(null);

  const [shareOpen, setShareOpen] = useState(false);
  const [shareEmail, setShareEmail] = useState('');
  const [shareRole, setShareRole] = useState<'membro' | 'adm'>('membro');

  const [busy, setBusy] = useState(false);

  const closeAllMenus = useCallback(() => {
    setPageMenuOpen(false);
    setOpenBlockMenuId(null);
    setOpenTaskMenuId(null);
  }, []);

  useEffect(() => {
    const handleWindowClick = () => closeAllMenus();
    window.addEventListener('click', handleWindowClick);
    return () => window.removeEventListener('click', handleWindowClick);
  }, [closeAllMenus]);

  const authHeaders = useCallback((json = true) => {
    const token = localStorage.getItem('token');
    return {
      ...(json ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  const carregarPagina = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        setErro(null);

        const response = await fetch(`${API_BASE_URL}/pagina/${id}`, {
          method: 'GET',
          headers: authHeaders(),
        });

        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem('token');
          localStorage.removeItem('email');
          showToast('Sessão expirada. Faça login novamente.', 'info');
          navigate('/');
          return;
        }

        if (!response.ok) {
          setErro(`Não foi possível carregar o quadro (${response.status}).`);
          return;
        }

        const data: Pagina = await response.json();
        setPagina({
          ...data,
          blocos: (data.blocos ?? []).map((b) => ({ ...b, tarefas: b.tarefas ?? [] })),
        });
      } catch {
        setErro('Erro ao conectar ao servidor. Verifique se o backend está ativo.');
      } finally {
        if (!silent) setLoading(false);
        closeAllMenus();
      }
    },
    [id, authHeaders, navigate, showToast, closeAllMenus]
  );

  useEffect(() => {
    carregarPagina();
  }, [carregarPagina]);

  // Progress Stats
  const stats = useMemo(() => {
    if (!pagina) return { total: 0, done: 0, pct: 0 };
    const allTasks = pagina.blocos.flatMap((b) => b.tarefas);
    const total = allTasks.length;
    const done = allTasks.filter((t) => t.estado).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, pct };
  }, [pagina]);

  const filterTask = useCallback(
    (task: Tarefa) => {
      if (statusFilter === 'pending' && task.estado) return false;
      if (statusFilter === 'completed' && !task.estado) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q && !task.texto.toLowerCase().includes(q)) return false;
      return true;
    },
    [searchQuery, statusFilter]
  );

  // ======================== CRUD PÁGINA ========================

  const handleRenamePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pagina) return;
    const trimmed = renamePageValue.trim();
    if (!trimmed || trimmed === pagina.nome) {
      setRenamePageOpen(false);
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(`${API_BASE_URL}/pagina/${id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ nome: trimmed }),
      });

      if (!response.ok) throw new Error();
      setPagina({ ...pagina, nome: trimmed });
      setRenamePageOpen(false);
      showToast('Quadro renomeado com sucesso.', 'success');
    } catch {
      showToast('Erro ao renomear quadro.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePage = async () => {
    if (!pagina) return;
    setBusy(true);
    try {
      const response = await fetch(`${API_BASE_URL}/pagina/${id}`, {
        method: 'DELETE',
        headers: authHeaders(false),
      });

      if (!response.ok) throw new Error();
      showToast(`Quadro "${pagina.nome}" excluído.`, 'info');
      navigate('/home');
    } catch {
      showToast('Erro ao excluir quadro.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleShareBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pagina || !shareEmail.trim()) return;
    setBusy(true);
    try {
      const response = await fetch(`${API_BASE_URL}/paginas/${pagina.idPagina}/usuarios`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ email: shareEmail.trim(), papel: shareRole }),
      });

      if (!response.ok) {
        throw new Error('Usuário não encontrado ou já vinculado ao quadro.');
      }

      showToast(`Colaborador ${shareEmail.trim()} adicionado ao quadro!`, 'success');
      setShareEmail('');
      setShareOpen(false);
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : 'Erro ao convidar colaborador.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  // ======================== CRUD BLOCOS ========================

  const handleCreateBlock = async (e: React.FormEvent, estado: ColumnKey) => {
    e.preventDefault();
    if (!pagina || !newBlockName.trim()) return;

    setBusy(true);
    try {
      const response = await fetch(`${API_BASE_URL}/bloco`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          nome: newBlockName.trim(),
          estado,
          idPagina: pagina.idPagina,
        }),
      });

      if (!response.ok) throw new Error();
      setNewBlockName('');
      setAddingBlockInCol(null);
      await carregarPagina(true);
      showToast('Bloco criado com sucesso.', 'success');
    } catch {
      showToast('Erro ao criar bloco.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRenameBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pagina || !editingBlock) return;
    const trimmed = renameBlockValue.trim();
    if (!trimmed || trimmed === editingBlock.nome) {
      setEditingBlock(null);
      return;
    }

    setBusy(true);
    try {
      const response = await fetch(`${API_BASE_URL}/bloco/${editingBlock.idBloco}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          nome: trimmed,
          estado: editingBlock.estado,
          idPagina: pagina.idPagina,
        }),
      });

      if (!response.ok) throw new Error();
      setEditingBlock(null);
      await carregarPagina(true);
      showToast('Bloco renomeado.', 'success');
    } catch {
      showToast('Erro ao renomear bloco.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleMoveBlock = async (bloco: Bloco, novoEstado: ColumnKey) => {
    if (!pagina || bloco.estado === novoEstado) return;

    try {
      const response = await fetch(`${API_BASE_URL}/bloco/${bloco.idBloco}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({
          nome: bloco.nome,
          estado: novoEstado,
          idPagina: pagina.idPagina,
        }),
      });

      if (!response.ok) throw new Error();
      await carregarPagina(true);
      const colLabel = COLUMNS.find((c) => c.key === novoEstado)?.label ?? novoEstado;
      showToast(`Bloco "${bloco.nome}" movido para ${colLabel}.`, 'info');
    } catch {
      showToast('Erro ao mover bloco.', 'error');
    }
  };

  const handleDeleteBlock = async () => {
    if (!deletingBlock) return;
    setBusy(true);
    try {
      const response = await fetch(`${API_BASE_URL}/bloco/${deletingBlock.idBloco}`, {
        method: 'DELETE',
        headers: authHeaders(false),
      });

      if (!response.ok) throw new Error();
      setDeletingBlock(null);
      await carregarPagina(true);
      showToast('Bloco excluído.', 'info');
    } catch {
      showToast('Erro ao excluir bloco.', 'error');
    } finally {
      setBusy(false);
    }
  };

  // ======================== CRUD TAREFAS ========================

  const handleCreateTask = async (e: React.FormEvent, idBloco: number) => {
    e.preventDefault();
    const trimmed = newTaskText.trim();
    if (!trimmed) return;

    setBusy(true);
    try {
      const response = await fetch(`${API_BASE_URL}/tarefa`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ texto: trimmed, estado: false, idBloco }),
      });

      if (!response.ok) throw new Error();
      setNewTaskText('');
      setAddingTaskInBlock(null);
      await carregarPagina(true);
      showToast('Tarefa adicionada.', 'success');
    } catch {
      showToast('Erro ao criar tarefa.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const updateTask = async (
    idTarefa: number,
    payload: { texto: string; estado: boolean; idBloco: number }
  ) => {
    const response = await fetch(`${API_BASE_URL}/tarefa/${idTarefa}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error();
    await carregarPagina(true);
  };

  const handleToggleTask = async (tarefa: Tarefa, idBloco: number) => {
    try {
      await updateTask(tarefa.idTarefa, {
        texto: tarefa.texto,
        estado: !tarefa.estado,
        idBloco,
      });
    } catch {
      showToast('Erro ao atualizar status da tarefa.', 'error');
    }
  };

  const handleSaveTaskEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    const trimmed = editTaskValue.trim();
    if (!trimmed || trimmed === editingTask.task.texto) {
      setEditingTask(null);
      return;
    }

    setBusy(true);
    try {
      await updateTask(editingTask.task.idTarefa, {
        texto: trimmed,
        estado: editingTask.task.estado,
        idBloco: editingTask.blockId,
      });
      setEditingTask(null);
      showToast('Tarefa atualizada.', 'success');
    } catch {
      showToast('Erro ao atualizar tarefa.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleMoveTaskToBlock = async (
    tarefa: Tarefa,
    fromBlockId: number,
    targetBlockId: number
  ) => {
    if (fromBlockId === targetBlockId) return;
    try {
      await updateTask(tarefa.idTarefa, {
        texto: tarefa.texto,
        estado: tarefa.estado,
        idBloco: targetBlockId,
      });
      const destName = pagina?.blocos.find((b) => b.idBloco === targetBlockId)?.nome;
      showToast(`Tarefa movida${destName ? ` para "${destName}"` : ''}.`, 'info');
    } catch {
      showToast('Erro ao mover tarefa.', 'error');
    }
  };

  const handleDeleteTask = async () => {
    if (!deletingTask) return;
    setBusy(true);
    try {
      const response = await fetch(`${API_BASE_URL}/tarefa/${deletingTask.idTarefa}`, {
        method: 'DELETE',
        headers: authHeaders(false),
      });

      if (!response.ok) throw new Error();
      setDeletingTask(null);
      await carregarPagina(true);
      showToast('Tarefa excluída.', 'info');
    } catch {
      showToast('Erro ao excluir tarefa.', 'error');
    } finally {
      setBusy(false);
    }
  };

  // ======================== DRAG & DROP ========================

  const onColumnDragOver = (e: DragEvent, colKey: ColumnKey) => {
    if (draggedBlockId !== null) {
      e.preventDefault();
      setDragOverColumn(colKey);
    }
  };

  const onColumnDrop = (e: DragEvent, colKey: ColumnKey) => {
    e.preventDefault();
    setDragOverColumn(null);
    if (draggedBlockId !== null && pagina) {
      const bloco = pagina.blocos.find((b) => b.idBloco === draggedBlockId);
      setDraggedBlockId(null);
      if (bloco && bloco.estado !== colKey) {
        void handleMoveBlock(bloco, colKey);
      }
    }
  };

  const onBlockDragOverForTask = (e: DragEvent, blockId: number) => {
    if (draggedTask && draggedTask.fromBlockId !== blockId) {
      e.preventDefault();
      e.stopPropagation();
      setDragOverBlockId(blockId);
    }
  };

  const onBlockDropForTask = (e: DragEvent, targetBlockId: number) => {
    if (!draggedTask) return;
    e.preventDefault();
    e.stopPropagation();
    const { task, fromBlockId } = draggedTask;
    setDraggedTask(null);
    setDragOverBlockId(null);
    if (fromBlockId !== targetBlockId) {
      void handleMoveTaskToBlock(task, fromBlockId, targetBlockId);
    }
  };

  // ======================== RENDER STATES ========================

  if (loading) {
    return (
      <div className="kb-board-page">
        <AppHeader backTo="/home" />
        <div className="kb-board-centered">
          <Loader2 size={32} className="kb-spin" style={{ color: 'var(--accent-primary)' }} />
          <h3>Carregando quadro...</h3>
        </div>
      </div>
    );
  }

  if (erro || !pagina) {
    return (
      <div className="kb-board-page">
        <AppHeader backTo="/home" />
        <div className="kb-board-centered">
          <AlertCircle size={36} style={{ color: 'var(--danger)' }} />
          <h3>Ops! Algo deu errado</h3>
          <p>{erro || 'Não foi possível localizar este quadro.'}</p>
          <div style={{ display: 'flex', gap: '0.65rem' }}>
            <button type="button" className="kb-btn kb-btn-secondary" onClick={() => navigate('/home')}>
              Voltar aos Quadros
            </button>
            <button type="button" className="kb-btn kb-btn-primary" onClick={() => carregarPagina()}>
              Tentar novamente
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="kb-board-page">
      <AppHeader
        backTo="/home"
        centerContent={
          <div className="kb-board-title-group" onClick={(e) => e.stopPropagation()}>
            <h1 className="kb-board-title">{pagina.nome}</h1>
            <div className="kb-menu-anchor">
              <button
                type="button"
                className="kb-btn-icon"
                aria-label="Opções do quadro"
                onClick={() => {
                  setOpenBlockMenuId(null);
                  setOpenTaskMenuId(null);
                  setPageMenuOpen((prev) => !prev);
                }}
              >
                <MoreHorizontal size={18} />
              </button>

              {pageMenuOpen && (
                <div className="kb-dropdown" style={{ right: 'auto', left: 0 }}>
                  <button
                    type="button"
                    className="kb-dropdown-item"
                    onClick={() => {
                      setRenamePageValue(pagina.nome);
                      setRenamePageOpen(true);
                      setPageMenuOpen(false);
                    }}
                  >
                    <Pencil size={14} /> Renomear quadro
                  </button>
                  <button
                    type="button"
                    className="kb-dropdown-item"
                    onClick={() => {
                      setShareOpen(true);
                      setPageMenuOpen(false);
                    }}
                  >
                    <UserPlus size={14} /> Convidar colaborador
                  </button>
                  <hr className="kb-dropdown-divider" />
                  <button
                    type="button"
                    className="kb-dropdown-item danger"
                    onClick={() => {
                      setDeletePageOpen(true);
                      setPageMenuOpen(false);
                    }}
                  >
                    <Trash2 size={14} /> Excluir quadro
                  </button>
                </div>
              )}
            </div>
          </div>
        }
        rightActions={
          <button
            type="button"
            className="kb-btn kb-btn-secondary"
            style={{ padding: '0.45rem 0.8rem', fontSize: '0.82rem' }}
            onClick={() => setShareOpen(true)}
          >
            <UserPlus size={15} />
            <span>Compartilhar</span>
          </button>
        }
      />

      {/* Subbar: Progresso + Busca + Filtro */}
      <div className="kb-board-subbar">
        <div className="kb-progress-group">
          <div className="kb-progress-bar-track" aria-label={`Progresso: ${stats.pct}%`}>
            <div className="kb-progress-bar-fill" style={{ width: `${stats.pct}%` }} />
          </div>
          <span className="kb-progress-label">
            <strong>{stats.done}</strong> de <strong>{stats.total}</strong> concluídas ({stats.pct}%)
          </span>
        </div>

        <div className="kb-subbar-controls">
          <div className="kb-search-box">
            <span className="kb-search-box-icon">
              <Search size={15} />
            </span>
            <input
              type="text"
              className="kb-input"
              placeholder="Filtrar tarefas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="kb-filter-pills" role="group" aria-label="Filtrar por status">
            {(
              [
                { key: 'all', label: 'Todas' },
                { key: 'pending', label: 'Pendentes' },
                { key: 'completed', label: 'Concluídas' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                className={`kb-filter-pill ${statusFilter === opt.key ? 'active' : ''}`}
                onClick={() => setStatusFilter(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3 Colunas Kanban */}
      <main className="kb-columns-canvas">
        {COLUMNS.map((col) => {
          const colBlocks = pagina.blocos.filter((b) => b.estado === col.key);
          const colTaskCount = colBlocks.reduce((acc, b) => acc + b.tarefas.length, 0);

          return (
            <section
              key={col.key}
              className={`kb-column ${dragOverColumn === col.key ? 'drag-over' : ''}`}
              onDragOver={(e) => onColumnDragOver(e, col.key)}
              onDragLeave={() => dragOverColumn === col.key && setDragOverColumn(null)}
              onDrop={(e) => onColumnDrop(e, col.key)}
            >
              <div className="kb-column-head">
                <div className="kb-column-title-wrap">
                  <span className="kb-column-dot" style={{ background: col.dotColor }} />
                  <h2 className="kb-column-title">{col.label}</h2>
                  <span
                    className="kb-column-badge"
                    style={{ background: col.badgeBg, color: col.badgeColor }}
                  >
                    {colTaskCount}
                  </span>
                </div>

                <button
                  type="button"
                  className="kb-btn-icon"
                  title={`Novo bloco em ${col.label}`}
                  onClick={() => {
                    setAddingBlockInCol(col.key);
                    setNewBlockName('');
                  }}
                >
                  <Plus size={16} />
                </button>
              </div>

              <div className="kb-column-body">
                {colBlocks.map((bloco) => {
                  const visibleTasks = bloco.tarefas.filter(filterTask);
                  const otherBlocks = pagina.blocos.filter((b) => b.idBloco !== bloco.idBloco);

                  return (
                    <div
                      key={bloco.idBloco}
                      className={`kb-block ${draggedBlockId === bloco.idBloco ? 'dragging' : ''} ${
                        dragOverBlockId === bloco.idBloco ? 'drag-over-task' : ''
                      }`}
                      draggable
                      onDragStart={(e) => {
                        if (draggedTask) return;
                        setDraggedBlockId(bloco.idBloco);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onDragEnd={() => {
                        setDraggedBlockId(null);
                        setDragOverColumn(null);
                      }}
                      onDragOver={(e) => onBlockDragOverForTask(e, bloco.idBloco)}
                      onDragLeave={() =>
                        dragOverBlockId === bloco.idBloco && setDragOverBlockId(null)
                      }
                      onDrop={(e) => onBlockDropForTask(e, bloco.idBloco)}
                    >
                      <div className="kb-block-header">
                        <div className="kb-block-drag-title" title="Arraste para mover este bloco de coluna">
                          <span className="kb-block-grip">
                            <GripVertical size={14} />
                          </span>
                          <h3 className="kb-block-title">{bloco.nome}</h3>
                          <span className="kb-block-count">{bloco.tarefas.length}</span>
                        </div>

                        <div className="kb-menu-anchor" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="kb-btn-icon"
                            style={{ width: 28, height: 28 }}
                            aria-label={`Opções do bloco ${bloco.nome}`}
                            onClick={() => {
                              setPageMenuOpen(false);
                              setOpenTaskMenuId(null);
                              setOpenBlockMenuId((prev) =>
                                prev === bloco.idBloco ? null : bloco.idBloco
                              );
                            }}
                          >
                            <MoreHorizontal size={15} />
                          </button>

                          {openBlockMenuId === bloco.idBloco && (
                            <div className="kb-dropdown">
                              <button
                                type="button"
                                className="kb-dropdown-item"
                                onClick={() => {
                                  setEditingBlock(bloco);
                                  setRenameBlockValue(bloco.nome);
                                  setOpenBlockMenuId(null);
                                }}
                              >
                                <Pencil size={14} /> Renomear bloco
                              </button>

                              <hr className="kb-dropdown-divider" />
                              <span className="kb-dropdown-label">Mover coluna</span>
                              {COLUMNS.filter((c) => c.key !== bloco.estado).map((dest) => (
                                <button
                                  key={dest.key}
                                  type="button"
                                  className="kb-dropdown-item"
                                  onClick={() => {
                                    setOpenBlockMenuId(null);
                                    void handleMoveBlock(bloco, dest.key);
                                  }}
                                >
                                  <span
                                    className="kb-column-dot"
                                    style={{ background: dest.dotColor, width: 8, height: 8 }}
                                  />
                                  {dest.label}
                                </button>
                              ))}

                              <hr className="kb-dropdown-divider" />
                              <button
                                type="button"
                                className="kb-dropdown-item danger"
                                onClick={() => {
                                  setDeletingBlock(bloco);
                                  setOpenBlockMenuId(null);
                                }}
                              >
                                <Trash2 size={14} /> Excluir bloco
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="kb-task-list">
                        {visibleTasks.length > 0 ? (
                          visibleTasks.map((t) => (
                            <div
                              key={t.idTarefa}
                              className={`kb-task-card ${t.estado ? 'done' : ''}`}
                              draggable
                              onDragStart={(e) => {
                                e.stopPropagation();
                                setDraggedTask({ task: t, fromBlockId: bloco.idBloco });
                                e.dataTransfer.effectAllowed = 'move';
                              }}
                              onDragEnd={() => {
                                setDraggedTask(null);
                                setDragOverBlockId(null);
                              }}
                            >
                              <button
                                type="button"
                                className={`kb-task-check ${t.estado ? 'checked' : ''}`}
                                aria-label={
                                  t.estado ? 'Marcar como pendente' : 'Marcar como concluída'
                                }
                                onClick={() => handleToggleTask(t, bloco.idBloco)}
                              >
                                {t.estado && <Check size={13} strokeWidth={3} />}
                              </button>

                              <span className={`kb-task-text ${t.estado ? 'done' : ''}`}>
                                {t.texto}
                              </span>

                              <div className="kb-menu-anchor" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  className={`kb-btn-icon kb-task-menu-btn ${
                                    openTaskMenuId === t.idTarefa ? 'open' : ''
                                  }`}
                                  aria-label="Opções da tarefa"
                                  onClick={() => {
                                    setPageMenuOpen(false);
                                    setOpenBlockMenuId(null);
                                    setOpenTaskMenuId((prev) =>
                                      prev === t.idTarefa ? null : t.idTarefa
                                    );
                                  }}
                                >
                                  <MoreHorizontal size={14} />
                                </button>

                                {openTaskMenuId === t.idTarefa && (
                                  <div className="kb-dropdown">
                                    <button
                                      type="button"
                                      className="kb-dropdown-item"
                                      onClick={() => {
                                        setEditingTask({ task: t, blockId: bloco.idBloco });
                                        setEditTaskValue(t.texto);
                                        setOpenTaskMenuId(null);
                                      }}
                                    >
                                      <Pencil size={14} /> Editar tarefa
                                    </button>

                                    {otherBlocks.length > 0 && (
                                      <>
                                        <hr className="kb-dropdown-divider" />
                                        <span className="kb-dropdown-label">Mover para bloco</span>
                                        {otherBlocks.map((destBlock) => (
                                          <button
                                            key={destBlock.idBloco}
                                            type="button"
                                            className="kb-dropdown-item"
                                            onClick={() => {
                                              setOpenTaskMenuId(null);
                                              void handleMoveTaskToBlock(
                                                t,
                                                bloco.idBloco,
                                                destBlock.idBloco
                                              );
                                            }}
                                          >
                                            <ArrowRightLeft size={13} /> {destBlock.nome}
                                          </button>
                                        ))}
                                      </>
                                    )}

                                    <hr className="kb-dropdown-divider" />
                                    <button
                                      type="button"
                                      className="kb-dropdown-item danger"
                                      onClick={() => {
                                        setDeletingTask(t);
                                        setOpenTaskMenuId(null);
                                      }}
                                    >
                                      <Trash2 size={14} /> Excluir tarefa
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="kb-empty-tasks">
                            {bloco.tarefas.length > 0
                              ? 'Nenhuma tarefa corresponde ao filtro.'
                              : 'Arraste uma tarefa para cá ou crie abaixo.'}
                          </div>
                        )}
                      </div>

                      {addingTaskInBlock === bloco.idBloco ? (
                        <form
                          className="kb-inline-form"
                          onSubmit={(e) => handleCreateTask(e, bloco.idBloco)}
                        >
                          <input
                            type="text"
                            className="kb-input"
                            placeholder="Descreva a tarefa..."
                            value={newTaskText}
                            onChange={(e) => setNewTaskText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                setAddingTaskInBlock(null);
                                setNewTaskText('');
                              }
                            }}
                            autoFocus
                            required
                          />
                          <div className="kb-inline-form-actions">
                            <button
                              type="submit"
                              className="kb-btn kb-btn-primary"
                              style={{ padding: '0.42rem 0.78rem', fontSize: '0.8rem' }}
                              disabled={busy || !newTaskText.trim()}
                            >
                              Adicionar
                            </button>
                            <button
                              type="button"
                              className="kb-btn-icon"
                              onClick={() => {
                                setAddingTaskInBlock(null);
                                setNewTaskText('');
                              }}
                              aria-label="Cancelar"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          className="kb-add-trigger"
                          onClick={() => {
                            setAddingTaskInBlock(bloco.idBloco);
                            setNewTaskText('');
                          }}
                        >
                          <Plus size={14} /> Nova tarefa
                        </button>
                      )}
                    </div>
                  );
                })}

                {colBlocks.length === 0 && addingBlockInCol !== col.key && (
                  <div className="kb-empty-tasks" style={{ padding: '1.25rem 0.75rem' }}>
                    Nenhum bloco em <strong>{col.label}</strong>. Arraste um bloco para cá ou crie
                    um novo abaixo.
                  </div>
                )}
              </div>

              <div className="kb-column-footer">
                {addingBlockInCol === col.key ? (
                  <form
                    className="kb-inline-form"
                    onSubmit={(e) => handleCreateBlock(e, col.key)}
                  >
                    <input
                      type="text"
                      className="kb-input"
                      placeholder={`Nome do bloco em ${col.label}...`}
                      value={newBlockName}
                      onChange={(e) => setNewBlockName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setAddingBlockInCol(null);
                          setNewBlockName('');
                        }
                      }}
                      autoFocus
                      required
                    />
                    <div className="kb-inline-form-actions">
                      <button
                        type="submit"
                        className="kb-btn kb-btn-primary"
                        style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
                        disabled={busy || !newBlockName.trim()}
                      >
                        Criar bloco
                      </button>
                      <button
                        type="button"
                        className="kb-btn-icon"
                        onClick={() => {
                          setAddingBlockInCol(null);
                          setNewBlockName('');
                        }}
                        aria-label="Cancelar"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    className="kb-add-trigger"
                    onClick={() => {
                      setAddingBlockInCol(col.key);
                      setNewBlockName('');
                    }}
                  >
                    <Plus size={15} /> Adicionar bloco
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </main>

      {/* Modal: Renomear Quadro */}
      <Modal
        open={renamePageOpen}
        title="Renomear quadro"
        icon={<Pencil size={17} style={{ color: 'var(--accent-primary)' }} />}
        onClose={() => !busy && setRenamePageOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="kb-btn kb-btn-secondary"
              onClick={() => setRenamePageOpen(false)}
              disabled={busy}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="kb-rename-page-form"
              className="kb-btn kb-btn-primary"
              disabled={busy || !renamePageValue.trim()}
            >
              {busy ? 'Salvando...' : 'Salvar'}
            </button>
          </>
        }
      >
        <form id="kb-rename-page-form" onSubmit={handleRenamePage}>
          <div className="kb-field">
            <label htmlFor="kb-rename-page-input" className="kb-label">
              Nome do quadro
            </label>
            <input
              id="kb-rename-page-input"
              type="text"
              className="kb-input"
              value={renamePageValue}
              onChange={(e) => setRenamePageValue(e.target.value)}
              autoFocus
              required
            />
          </div>
        </form>
      </Modal>

      {/* Modal: Renomear Bloco */}
      <Modal
        open={Boolean(editingBlock)}
        title="Renomear bloco"
        icon={<Pencil size={17} style={{ color: 'var(--accent-primary)' }} />}
        onClose={() => !busy && setEditingBlock(null)}
        footer={
          <>
            <button
              type="button"
              className="kb-btn kb-btn-secondary"
              onClick={() => setEditingBlock(null)}
              disabled={busy}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="kb-rename-block-form"
              className="kb-btn kb-btn-primary"
              disabled={busy || !renameBlockValue.trim()}
            >
              {busy ? 'Salvando...' : 'Salvar'}
            </button>
          </>
        }
      >
        <form id="kb-rename-block-form" onSubmit={handleRenameBlock}>
          <div className="kb-field">
            <label htmlFor="kb-rename-block-input" className="kb-label">
              Nome do bloco
            </label>
            <input
              id="kb-rename-block-input"
              type="text"
              className="kb-input"
              value={renameBlockValue}
              onChange={(e) => setRenameBlockValue(e.target.value)}
              autoFocus
              required
            />
          </div>
        </form>
      </Modal>

      {/* Modal: Editar Tarefa */}
      <Modal
        open={Boolean(editingTask)}
        title="Editar tarefa"
        icon={<Pencil size={17} style={{ color: 'var(--accent-primary)' }} />}
        onClose={() => !busy && setEditingTask(null)}
        footer={
          <>
            <button
              type="button"
              className="kb-btn kb-btn-secondary"
              onClick={() => setEditingTask(null)}
              disabled={busy}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="kb-edit-task-form"
              className="kb-btn kb-btn-primary"
              disabled={busy || !editTaskValue.trim()}
            >
              {busy ? 'Salvando...' : 'Salvar'}
            </button>
          </>
        }
      >
        <form id="kb-edit-task-form" onSubmit={handleSaveTaskEdit}>
          <div className="kb-field">
            <label htmlFor="kb-edit-task-input" className="kb-label">
              Descrição da tarefa
            </label>
            <input
              id="kb-edit-task-input"
              type="text"
              className="kb-input"
              value={editTaskValue}
              onChange={(e) => setEditTaskValue(e.target.value)}
              autoFocus
              required
            />
          </div>
        </form>
      </Modal>

      {/* Modal: Compartilhar Quadro */}
      <Modal
        open={shareOpen}
        title="Compartilhar quadro"
        icon={<UserPlus size={18} style={{ color: 'var(--accent-primary)' }} />}
        onClose={() => !busy && setShareOpen(false)}
        footer={
          <>
            <button
              type="button"
              className="kb-btn kb-btn-secondary"
              onClick={() => setShareOpen(false)}
              disabled={busy}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="kb-share-form"
              className="kb-btn kb-btn-primary"
              disabled={busy || !shareEmail.trim()}
            >
              {busy ? 'Adicionando...' : 'Adicionar colaborador'}
            </button>
          </>
        }
      >
        <form
          id="kb-share-form"
          onSubmit={handleShareBoard}
          style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Informe o e-mail de um usuário cadastrado para conceder acesso ao quadro{' '}
            <strong style={{ color: 'var(--text-primary)' }}>{pagina.nome}</strong>.
          </p>

          <div className="kb-field">
            <label htmlFor="kb-share-email" className="kb-label">
              E-mail do colaborador
            </label>
            <input
              id="kb-share-email"
              type="email"
              className="kb-input"
              placeholder="colega@exemplo.com"
              value={shareEmail}
              onChange={(e) => setShareEmail(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="kb-field">
            <span className="kb-label">Permissão</span>
            <div className="kb-role-grid">
              <button
                type="button"
                className={`kb-role-option ${shareRole === 'membro' ? 'selected' : ''}`}
                onClick={() => setShareRole('membro')}
              >
                <strong>Membro</strong>
                <span>Visualiza e gerencia blocos e tarefas</span>
              </button>
              <button
                type="button"
                className={`kb-role-option ${shareRole === 'adm' ? 'selected' : ''}`}
                onClick={() => setShareRole('adm')}
              >
                <strong>Administrador</strong>
                <span>Controle total sobre o quadro</span>
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Dialogs de Confirmação */}
      <ConfirmDialog
        open={deletePageOpen}
        title="Excluir quadro"
        description={`Tem certeza que deseja excluir permanentemente o quadro "${pagina.nome}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir quadro"
        danger
        loading={busy}
        onConfirm={handleDeletePage}
        onCancel={() => setDeletePageOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(deletingBlock)}
        title="Excluir bloco"
        description={`Tem certeza que deseja excluir o bloco "${deletingBlock?.nome}"? Todas as tarefas dentro dele também serão removidas.`}
        confirmLabel="Excluir bloco"
        danger
        loading={busy}
        onConfirm={handleDeleteBlock}
        onCancel={() => setDeletingBlock(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        title="Excluir tarefa"
        description={`Deseja remover a tarefa "${deletingTask?.texto}"?`}
        confirmLabel="Excluir tarefa"
        danger
        loading={busy}
        onConfirm={handleDeleteTask}
        onCancel={() => setDeletingTask(null)}
      />
    </div>
  );
}
