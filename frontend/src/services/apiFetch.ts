import { API_BASE_URL, IS_DEMO_MODE } from '../config/api';

interface DemoTarefa {
  idTarefa: number;
  texto: string;
  estado: boolean;
}

interface DemoBloco {
  idBloco: number;
  nome: string;
  estado: string;
  tarefas: DemoTarefa[];
}

interface DemoPagina {
  idPagina: number;
  nome: string;
  blocos: DemoBloco[];
  membros: string[];
}

interface DemoUsuario {
  idUsuario: number;
  nome: string;
  email: string;
  senha: string;
}

interface DemoStore {
  nextUserId: number;
  nextPageId: number;
  nextBlockId: number;
  nextTaskId: number;
  usuarios: DemoUsuario[];
  paginas: DemoPagina[];
}

const STORAGE_KEY = 'copyon_kanban_demo_store_v1';
export const DEMO_USER_EMAIL = 'demo@copyon.app';
export const DEMO_USER_PASSWORD = 'demo123';

function createInitialStore(): DemoStore {
  return {
    nextUserId: 2,
    nextPageId: 3,
    nextBlockId: 7,
    nextTaskId: 12,
    usuarios: [
      {
        idUsuario: 1,
        nome: 'Elton Araujo (Demo)',
        email: DEMO_USER_EMAIL,
        senha: DEMO_USER_PASSWORD,
      },
    ],
    paginas: [
      {
        idPagina: 1,
        nome: 'Sprint Q2 — CopyOn Platform',
        membros: [DEMO_USER_EMAIL],
        blocos: [
          {
            idBloco: 1,
            nome: 'Backlog da Sprint',
            estado: 'todo',
            tarefas: [
              { idTarefa: 1, texto: 'Configurar webhooks de notificação por e-mail', estado: false },
              { idTarefa: 2, texto: 'Adicionar exportação de sprint em CSV', estado: false },
              { idTarefa: 3, texto: 'Revisar documentação OpenAPI / Swagger', estado: true },
            ],
          },
          {
            idBloco: 2,
            nome: 'Em Desenvolvimento',
            estado: 'doing',
            tarefas: [
              { idTarefa: 4, texto: 'Drag & Drop fluido entre colunas e blocos', estado: true },
              { idTarefa: 5, texto: 'Filtros rápidos por texto e status no quadro', estado: false },
            ],
          },
          {
            idBloco: 3,
            nome: 'Entregues em Produção',
            estado: 'done',
            tarefas: [
              { idTarefa: 6, texto: 'Autenticação stateless JWT + BCrypt (Spring Security)', estado: true },
              { idTarefa: 7, texto: 'Testes de integração com banco H2 no GitHub Actions', estado: true },
              { idTarefa: 8, texto: 'Orquestração Full-Stack via Docker Compose', estado: true },
            ],
          },
        ],
      },
      {
        idPagina: 2,
        nome: 'Roadmap de Engenharia',
        membros: [DEMO_USER_EMAIL],
        blocos: [
          {
            idBloco: 4,
            nome: 'Próximos Ciclos',
            estado: 'todo',
            tarefas: [
              { idTarefa: 9, texto: 'Permissões granulares por papel (adm / membro)', estado: false },
            ],
          },
          {
            idBloco: 5,
            nome: 'Em Validação',
            estado: 'doing',
            tarefas: [
              { idTarefa: 10, texto: 'Tema Claro & Escuro com persistência local', estado: true },
            ],
          },
          {
            idBloco: 6,
            nome: 'Concluído',
            estado: 'done',
            tarefas: [
              { idTarefa: 11, texto: 'Deploy interativo na Vercel', estado: true },
            ],
          },
        ],
      },
    ],
  };
}

function loadStore(): DemoStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DemoStore;
    }
  } catch {
    // ignore corrupt localStorage
  }
  const initial = createInitialStore();
  saveStore(initial);
  return initial;
}

function saveStore(store: DemoStore): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function parseBody(init?: RequestInit): Record<string, unknown> {
  if (!init?.body || typeof init.body !== 'string') return {};
  try {
    return JSON.parse(init.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

async function handleDemoRequest(path: string, init?: RequestInit): Promise<Response> {
  const method = (init?.method || 'GET').toUpperCase();
  const body = parseBody(init);
  const store = loadStore();

  // POST /auth/login
  if (method === 'POST' && path === '/auth/login') {
    const email = String(body.email || '').trim().toLowerCase();
    const senha = String(body.senha || '');
    const user = store.usuarios.find(
      (u) => u.email.toLowerCase() === email && u.senha === senha
    );
    if (!user) {
      return jsonResponse({ message: 'E-mail ou senha inválidos.' }, 401);
    }
    return jsonResponse({ token: `demo-jwt-${user.idUsuario}` });
  }

  // POST /usuario
  if (method === 'POST' && path === '/usuario') {
    const nome = String(body.nome || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const senha = String(body.senha || '');
    if (store.usuarios.some((u) => u.email.toLowerCase() === email)) {
      return jsonResponse({ message: 'Este e-mail já está em uso.' }, 409);
    }
    const newUser: DemoUsuario = {
      idUsuario: store.nextUserId++,
      nome,
      email,
      senha,
    };
    store.usuarios.push(newUser);
    store.paginas.push({
      idPagina: store.nextPageId++,
      nome: 'Meu Primeiro Quadro',
      membros: [email],
      blocos: [
        {
          idBloco: store.nextBlockId++,
          nome: 'Backlog',
          estado: 'todo',
          tarefas: [{ idTarefa: store.nextTaskId++, texto: 'Explorar o CopyOn Kanban', estado: false }],
        },
        { idBloco: store.nextBlockId++, nome: 'Em andamento', estado: 'doing', tarefas: [] },
        { idBloco: store.nextBlockId++, nome: 'Finalizado', estado: 'done', tarefas: [] },
      ],
    });
    saveStore(store);
    return jsonResponse({ idUsuario: newUser.idUsuario, nome, email }, 201);
  }

  // GET /usuario/email/:email
  const userEmailMatch = path.match(/^\/usuario\/email\/(.+)$/);
  if (method === 'GET' && userEmailMatch) {
    const email = decodeURIComponent(userEmailMatch[1]).toLowerCase();
    const user = store.usuarios.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      return jsonResponse({ message: 'Usuário não encontrado.' }, 404);
    }
    const userPages = store.paginas
      .filter((p) => p.membros.map((m) => m.toLowerCase()).includes(email))
      .map((p) => ({ idPagina: p.idPagina, nome: p.nome }));

    return jsonResponse({
      idUsuario: user.idUsuario,
      nome: user.nome,
      email: user.email,
      paginas: userPages,
    });
  }

  // POST /pagina
  if (method === 'POST' && path === '/pagina') {
    const nome = String(body.nome || '').trim();
    const currentEmail = (localStorage.getItem('email') || DEMO_USER_EMAIL).toLowerCase();
    const newPage: DemoPagina = {
      idPagina: store.nextPageId++,
      nome,
      blocos: [],
      membros: [currentEmail],
    };
    store.paginas.push(newPage);
    saveStore(store);
    return jsonResponse(newPage, 201);
  }

  // POST /paginas/:id/usuarios
  const pageUserMatch = path.match(/^\/paginas\/(\d+)\/usuarios$/);
  if (method === 'POST' && pageUserMatch) {
    const pageId = Number(pageUserMatch[1]);
    const email = String(body.email || '').trim().toLowerCase();
    const page = store.paginas.find((p) => p.idPagina === pageId);
    if (!page) return jsonResponse({ message: 'Quadro não encontrado.' }, 404);
    if (email && !page.membros.includes(email)) {
      page.membros.push(email);
      saveStore(store);
    }
    return jsonResponse({ ok: true });
  }

  // GET / PUT / DELETE /pagina/:id
  const pageMatch = path.match(/^\/pagina\/(\d+)$/);
  if (pageMatch) {
    const pageId = Number(pageMatch[1]);
    const idx = store.paginas.findIndex((p) => p.idPagina === pageId);
    if (idx === -1) return jsonResponse({ message: 'Quadro não encontrado.' }, 404);

    if (method === 'GET') {
      const page = store.paginas[idx];
      return jsonResponse({ idPagina: page.idPagina, nome: page.nome, blocos: page.blocos });
    }
    if (method === 'PUT') {
      store.paginas[idx].nome = String(body.nome || store.paginas[idx].nome).trim();
      saveStore(store);
      return jsonResponse(store.paginas[idx]);
    }
    if (method === 'DELETE') {
      store.paginas.splice(idx, 1);
      saveStore(store);
      return jsonResponse(undefined, 204);
    }
  }

  // POST /bloco
  if (method === 'POST' && path === '/bloco') {
    const pageId = Number(body.idPagina);
    const page = store.paginas.find((p) => p.idPagina === pageId);
    if (!page) return jsonResponse({ message: 'Quadro não encontrado.' }, 404);
    const newBlock: DemoBloco = {
      idBloco: store.nextBlockId++,
      nome: String(body.nome || '').trim(),
      estado: String(body.estado || 'todo'),
      tarefas: [],
    };
    page.blocos.push(newBlock);
    saveStore(store);
    return jsonResponse(newBlock, 201);
  }

  // PUT / DELETE /bloco/:id
  const blockMatch = path.match(/^\/bloco\/(\d+)$/);
  if (blockMatch) {
    const blockId = Number(blockMatch[1]);
    for (const page of store.paginas) {
      const bIdx = page.blocos.findIndex((b) => b.idBloco === blockId);
      if (bIdx !== -1) {
        if (method === 'PUT') {
          page.blocos[bIdx].nome = String(body.nome ?? page.blocos[bIdx].nome).trim();
          page.blocos[bIdx].estado = String(body.estado ?? page.blocos[bIdx].estado);
          saveStore(store);
          return jsonResponse(page.blocos[bIdx]);
        }
        if (method === 'DELETE') {
          page.blocos.splice(bIdx, 1);
          saveStore(store);
          return jsonResponse(undefined, 204);
        }
      }
    }
    return jsonResponse({ message: 'Bloco não encontrado.' }, 404);
  }

  // POST /tarefa
  if (method === 'POST' && path === '/tarefa') {
    const blockId = Number(body.idBloco);
    for (const page of store.paginas) {
      const block = page.blocos.find((b) => b.idBloco === blockId);
      if (block) {
        const newTask: DemoTarefa = {
          idTarefa: store.nextTaskId++,
          texto: String(body.texto || '').trim(),
          estado: Boolean(body.estado),
        };
        block.tarefas.push(newTask);
        saveStore(store);
        return jsonResponse(newTask, 201);
      }
    }
    return jsonResponse({ message: 'Bloco não encontrado.' }, 404);
  }

  // PUT / DELETE /tarefa/:id
  const taskMatch = path.match(/^\/tarefa\/(\d+)$/);
  if (taskMatch) {
    const taskId = Number(taskMatch[1]);
    for (const page of store.paginas) {
      for (const block of page.blocos) {
        const tIdx = block.tarefas.findIndex((t) => t.idTarefa === taskId);
        if (tIdx !== -1) {
          if (method === 'DELETE') {
            block.tarefas.splice(tIdx, 1);
            saveStore(store);
            return jsonResponse(undefined, 204);
          }
          if (method === 'PUT') {
            const task = block.tarefas[tIdx];
            const updated: DemoTarefa = {
              idTarefa: task.idTarefa,
              texto: String(body.texto ?? task.texto).trim(),
              estado: typeof body.estado === 'boolean' ? body.estado : task.estado,
            };
            const targetBlockId = Number(body.idBloco || block.idBloco);
            if (targetBlockId !== block.idBloco) {
              const targetBlock = page.blocos.find((b) => b.idBloco === targetBlockId);
              if (targetBlock) {
                block.tarefas.splice(tIdx, 1);
                targetBlock.tarefas.push(updated);
              } else {
                block.tarefas[tIdx] = updated;
              }
            } else {
              block.tarefas[tIdx] = updated;
            }
            saveStore(store);
            return jsonResponse(updated);
          }
        }
      }
    }
    return jsonResponse({ message: 'Tarefa não encontrada.' }, 404);
  }

  return jsonResponse({ message: `Endpoint demo não mapeado: ${method} ${path}` }, 404);
}

/**
 * Wrapper unificado: usa a API Spring Boot real em desenvolvimento/produção
 * ou alterna automaticamente para o Modo Demo interativo na Vercel quando
 * VITE_API_BASE_URL não estiver configurada.
 */
export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  if (IS_DEMO_MODE) {
    return handleDemoRequest(path, init);
  }
  return fetch(`${API_BASE_URL}${path}`, init);
}
