# Nous: Memoria Semántica Persistente para el Desarrollo con IA

Permite que las herramientas de codificación con IA (Claude Code, Cursor, OpenClaw/Claw Bot, etc.) compartan el mismo contexto del proyecto en tiempo real, cerrando la brecha entre "codificar" e "ingeniería".

Nous está especialmente optimizado para **Agentes Autónomos Móviles** (como OpenClaw) que operan mediante canales de mensajería donde la continuidad del proyecto es crítica.

---

## 🚀 Características Principales

- **Contexto Persistente:** Comparte decisiones arquitectónicas y convenciones de código entre diferentes herramientas de IA.
- **Indexación Automática:** Construye automáticamente un grafo de conocimiento semántico de tu repositorio.
- **Interfaz MCP Estandarizada:** Compatible con cualquier herramienta que soporte el Model Context Protocol.
- **Seguimiento de Decisiones:** Registra el "por qué" detrás de tu código, no solo el "qué".
- **Local-First:** Almacenamiento enfocado en la privacidad usando SQLite.

---

## 🛠️ Instalación

```bash
# Inicializa Nous en tu proyecto
npx nous init

# Indexa tu repositorio
npx nous index
```

---

## 📖 Comandos de la CLI

- `nous init`: Inicializa el directorio `.nous` y la base de datos.
- `nous index`: Escanea el repositorio para construir el contexto de módulos y archivos.
- `nous status`: Muestra el estado actual de la base de conocimiento.
- `nous decisions`: Lista todas las decisiones arquitectónicas registradas.
- `nous serve`: Inicia el servidor MCP (transporte stdio).

---

## 🤖 Lista de Herramientas MCP

Nous expone varias herramientas a tu agente de IA:
- `get_project_context`: Recupera el contexto completo.
- `record_decision`: Registra elecciones arquitectónicas.
- `list_decisions`: Filtra y visualiza el historial de decisiones.
- `get_module_overview`: Obtiene metadatos de módulos específicos.
- `record_convention`: Almacena patrones de codificación.
- `search_context`: Búsqueda rápida por palabras clave.

---

## 🗺️ Hoja de Ruta (Roadmap)

- [x] **Fase 1:** Servidor MCP Core y Esquema SQLite.
- [ ] **Fase 2 (En Progreso):** Indexación a nivel de archivo, hooks de Git y Búsqueda Semántica (Embeddings).
- [ ] **Fase 3:** Exportaciones estáticas (`CLAUDE.md`, `.cursorrules`) y anclaje a commits de Git.

---

## 📄 Licencia

Open-core. Licencia MIT para el servidor local.
