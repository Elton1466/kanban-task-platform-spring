<div align="center">

# Kanban Task Platform (Spring Boot + React)

**Full-stack collaborative Kanban task manager built with Java 17, Spring Boot 3, Spring Security (JWT + BCrypt), MySQL, OpenAPI, and a React 19 + TypeScript SPA.**

[🇺🇸 English](#-english) · [🇧🇷 Português](#-português)

[![CI](https://img.shields.io/github/actions/workflow/status/Elton1466/kanban-task-platform-spring/ci.yml?style=flat-square&label=CI)](https://github.com/Elton1466/kanban-task-platform-spring/actions)
[![Java](https://img.shields.io/badge/Java-17-ED8B00?style=flat-square&logo=openjdk&logoColor=white)](https://adoptium.net/)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.5-6DB33F?style=flat-square&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![React](https://img.shields.io/badge/React-19_%2B_TypeScript-3178C6?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)](#running-with-docker-compose)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)

</div>

---

## 🇺🇸 English

### Problem & Solution

- **Problem:** Teams need a structured way to organize boards, columns (blocks), and tasks with shared member permissions, stateless authentication, and clear API documentation.
- **Solution:** A full-stack Kanban platform combining a layered **Spring Boot 3 REST API** (DTO/Canonical/Entity separation, Spring Security stateless JWT filter, BCrypt password hashing, JPA/Hibernate persistence, OpenAPI 3 Swagger UI) with a **React 19 + TypeScript + Vite SPA** orchestrated via Docker Compose.

### Key Features

- **Stateless JWT & BCrypt Security:** User registration hashes passwords with `BCryptPasswordEncoder`; login issues HS256 JWT tokens validated on protected endpoints via `JwtAuthFilter`.
- **Collaborative Kanban Hierarchy:** Manage Users (`Usuario`), Shared Boards (`Pagina` & `PaginaUsuario`), Columns (`Bloco`), and Tasks (`Tarefa`) with full CRUD operations.
- **Interactive OpenAPI / Swagger Docs:** Auto-generated API reference with Bearer token authorization support at `/swagger-ui/index.html`.
- **Environment-Driven Configuration:** Zero hardcoded database credentials or JWT secrets; configured via `.env` and environment variables.
- **Automated Integration Testing:** JUnit 5 + Spring MockMvc security tests executing against an in-memory H2 database (`test` profile) in GitHub Actions CI.

### System Architecture

```mermaid
flowchart LR
    Browser[React 19 + TypeScript SPA] -->|HTTP + Bearer JWT| Nginx[Nginx Reverse Proxy / Vite Dev]
    Nginx -->|/api/**| Security[Spring Security + JwtAuthFilter]
    Security --> Controllers[REST Controllers + OpenAPI]
    Controllers --> Services[Domain Services + BCrypt]
    Services --> JPA[Spring Data JPA / Hibernate]
    JPA --> DB[(MySQL 8 / H2 Test DB)]
```

### API Endpoints Overview

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/usuario` | Public | Register a new user (BCrypt password hashing) |
| `POST` | `/api/auth/login` | Public | Authenticate credentials and issue JWT Bearer token |
| `GET / PUT / DELETE` | `/api/usuario/{id}` · `/api/usuario/email/{email}` | JWT | Retrieve, update, or remove user profile |
| `GET / POST / PUT / DELETE` | `/api/pagina` · `/api/pagina/{id}` | JWT | Manage Kanban boards |
| `GET / POST` | `/api/paginas/{idPagina}/usuarios` | JWT | Associate collaborators with a board |
| `GET / POST / PUT / DELETE` | `/api/bloco` · `/api/bloco/{id}` | JWT | Manage Kanban columns/blocks |
| `GET / POST / PUT / DELETE` | `/api/tarefa` · `/api/tarefa/{id}` | JWT | Manage Kanban task cards |
| `GET` | `/swagger-ui/index.html` | Public | Interactive OpenAPI 3 documentation |

### Project Structure

```text
kanban-task-platform-spring/
├── .github/workflows/ci.yml      # Java 17 Maven tests, Frontend lint/build & Docker verification
├── backend/
│   ├── src/main/java/br/edu/ifsp/kanban/
│   │   ├── config/               # SecurityConfig, CorsConfig, OpenApiConfig
│   │   ├── controller/           # REST resources & Request/Response DTO factories
│   │   ├── model/                # Canonical models & JPA entities
│   │   ├── repository/           # Spring Data JPA repositories
│   │   ├── security/             # JwtUtil & JwtAuthFilter
│   │   └── service/              # Domain services
│   ├── src/test/java/br/edu/ifsp/kanban/
│   │   ├── KanbanApplicationTests.java
│   │   └── AuthSecurityIntegrationTest.java
│   ├── Dockerfile
│   └── pom.xml
├── frontend/
│   ├── src/{components,config,pages,assets}/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── .env.example
├── docker-compose.yml
├── LICENSE
└── README.md
```

### Getting Started

#### Running with Docker Compose (Recommended)
```bash
git clone https://github.com/Elton1466/kanban-task-platform-spring.git
cd kanban-task-platform-spring
cp .env.example .env
docker compose up --build
```
- **Frontend UI:** `http://localhost:3000`
- **Backend API:** `http://localhost:8080`
- **Swagger Docs:** `http://localhost:8080/swagger-ui/index.html`

#### Running Locally (Development)
```bash
# 1. Backend tests (H2 in-memory, no MySQL required)
cd backend
./mvnw test

# 2. Start Backend API (zero-setup local H2 database — no MySQL required)
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
# (Or run `./mvnw spring-boot:run` with MySQL configured via .env / env vars)

# 3. Start Frontend SPA
cd ../frontend
npm ci
npm run dev
```

#### Deploying to Vercel
Import this repository directly into Vercel (uses the root [`vercel.json`](vercel.json) to build `frontend/` automatically — no Root Directory override required):
- **Interactive Demo Mode (zero-config):** If `VITE_API_BASE_URL` is not set on Vercel, the frontend automatically boots with a pre-seeded `localStorage` demo workspace (`demo@copyon.app` / `demo123`) so visitors can test authentication, boards, blocks, tasks, filters, and drag-and-drop immediately.
- **Full-Stack Production Mode:** Deploy `backend/` (Java 17 Spring Boot `Dockerfile`) to Render/Railway and set `VITE_API_BASE_URL=https://<your-backend>/api` in Vercel Environment Variables.

### Academic Context & Contributors

Developed for **Programming Languages 2** (*Linguagem de Programação 2 — LGP2*) in the B.Sc. in Information Systems program at **IFSP — Campus São Paulo**, in collaboration with:

- **Andrey Gustavo Segantin dos Santos** — [GitHub (@AndreyGustavo267)](https://github.com/AndreyGustavo267) · [LinkedIn](https://linkedin.com/in/andrey-gustavo-s-dos-santos-6691a333a)
- **João Gustavo dos Santos** — [GitHub (@joaogust)](https://github.com/joaogust) · [LinkedIn](https://www.linkedin.com/in/joao-gustavo-dos-santos/)
- **Elton Lima Araujo** — [GitHub (@Elton1466)](https://github.com/Elton1466) · [LinkedIn](https://www.linkedin.com/in/elton-lima-araujo/)

*Original academic team repository:* [joaogust/gerenciador-de-tarefas](https://github.com/joaogust/gerenciador-de-tarefas). This portfolio edition preserves full team Git history while remediating hardcoded secrets, activating stateless JWT + BCrypt security, adding H2 integration tests, Docker Compose orchestration, CI/CD, and bilingual documentation.

### AI Assistance Note

AI coding tools were used as a development assistant during security hardening, test scaffolding, containerization, CI/CD setup, and bilingual documentation. All architectural decisions, code reviews, and validations were conducted and verified by the author.

### License & Contact

Licensed under the [MIT License](LICENSE).  
**Portfolio Maintainer:** Elton Lima Araujo · [LinkedIn](https://www.linkedin.com/in/elton-lima-araujo/) · [Email](mailto:eltonlimaaraujo@outlook.com) · [Portfolio](https://portfolio-elton-araujo.vercel.app/)

---

## 🇧🇷 Português

### Problema & Solução

- **Problema:** Equipes precisam organizar quadros, colunas (blocos) e tarefas com controle de acesso por usuário, autenticação stateless e documentação clara da API.
- **Solução:** Plataforma Kanban full-stack que combina uma **API REST em Spring Boot 3** (arquitetura em camadas com DTOs, filtro JWT stateless com Spring Security, hash de senhas com BCrypt, JPA/Hibernate e Swagger/OpenAPI) com uma **interface SPA em React 19 + TypeScript + Vite**, orquestrada via Docker Compose.

### Principais Funcionalidades

- **Segurança JWT & BCrypt:** Cadastro com senhas protegidas por `BCryptPasswordEncoder` e autenticação via token JWT HS256 validado em todas as rotas protegidas (`JwtAuthFilter`).
- **Gestão Kanban Colaborativa:** CRUD completo para Usuários, Quadros/Páginas compartilhadas, Blocos (colunas) e Tarefas.
- **Documentação OpenAPI / Swagger:** Interface interativa com suporte a Bearer Token em `/swagger-ui/index.html`.
- **Configuração Segura via Variáveis de Ambiente:** Sem credenciais de banco ou segredos JWT hardcoded no repositório.
- **Testes Automatizados com H2:** Testes de integração JUnit 5 + MockMvc validando cadastro, hash BCrypt, login JWT e bloqueio de rotas sem autenticação.

### Como Executar

```bash
# Via Docker Compose (Backend + Frontend + MySQL 8)
git clone https://github.com/Elton1466/kanban-task-platform-spring.git
cd kanban-task-platform-spring
cp .env.example .env
docker compose up --build
```
- **Interface Web:** `http://localhost:3000`
- **Swagger UI:** `http://localhost:8080/swagger-ui/index.html`

```bash
# Execução local sem MySQL (perfil dev com H2 embarcado)
cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# Frontend local (Vite)
cd frontend && npm ci && npm run dev

# Testes do Backend (H2 em memória)
cd backend && ./mvnw test

# Build & Lint do Frontend
cd frontend && npm ci && npm run lint && npm run build
```

### Contexto Acadêmico & Equipe

Projeto desenvolvido para a disciplina **Linguagem de Programação 2 (LGP2)** do Bacharelado em Sistemas de Informação no **IFSP — Campus São Paulo**, em conjunto com:

- **Andrey Gustavo Segantin dos Santos** — [GitHub (@AndreyGustavo267)](https://github.com/AndreyGustavo267) · [LinkedIn](https://linkedin.com/in/andrey-gustavo-s-dos-santos-6691a333a)
- **João Gustavo dos Santos** — [GitHub (@joaogust)](https://github.com/joaogust) · [LinkedIn](https://www.linkedin.com/in/joao-gustavo-dos-santos/)
- **Elton Lima Araujo** — [GitHub (@Elton1466)](https://github.com/Elton1466) · [LinkedIn](https://www.linkedin.com/in/elton-lima-araujo/)

*Repositório acadêmico original da equipe:* [joaogust/gerenciador-de-tarefas](https://github.com/joaogust/gerenciador-de-tarefas).

### Nota sobre Uso de IA

Ferramentas de IA foram utilizadas como apoio no endurecimento de segurança (JWT/BCrypt), criação de testes, containerização, configuração de CI/CD e documentação bilíngue. Todas as decisões arquiteturais, revisões de código e validações foram conduzidas e verificadas pelo autor.

### Licença & Contato

Distribuído sob a licença [MIT](LICENSE).  
**Responsável pelo portfólio:** Elton Lima Araujo · [LinkedIn](https://www.linkedin.com/in/elton-lima-araujo/) · [E-mail](mailto:eltonlimaaraujo@outlook.com) · [Portfólio](https://portfolio-elton-araujo.vercel.app/)

---

<div align="center">

[↑ Back to Top / Voltar ao topo](#kanban-task-platform-spring-boot--react)

</div>
