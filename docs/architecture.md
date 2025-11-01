## Архитектура проекта WB-OOO

Ниже — компактная схема структуры репозитория, компоненты и потоки данных. Документ даёт обзор для разработчиков и для подготовки к контейнеризации/CI/CD.

### Дерево проекта (ключевые директории и файлы)

```
/
├─ controllers/                # API-обёртки для внешних сервисов (WB API и т.д.)
│  ├─ API/
│  │  └─ WBAPI.js              # Обёртка вызовов Wildberries API
│  └─ Cabinets.js
│  └─ Goods.js
│  └─ WbContent.js
│  └─ WbOrders.js

├─ src/ (частично интегрировано в корень проекта)
│  ├─ services/                # Основная бизнес-логика
│  │  ├─ google-sheets.service.js
│  │  ├─ stocks-monitor.service.js
│  │  ├─ config.service.js
│  │  ├─ health-check.service.js
│  │  └─ ...
│  ├─ utils/                   # Вспомогательные утилиты
│  │  ├─ shutdown-handler.js
│  │  └─ logger.js
│  ├─ server.js                # Express сервер: /, /health, /stats
│  └─ index.js                 # Точка входа: инициализация сервисов + старт сервера

├─ tests/                      # Пользовательский тест-раннер и тесты
│  ├─ run-all-tests.js         # Исполняемый раннер для всех тестов
│  ├─ test-framework.js        # Мини-тестовый фреймворк с покрытием
│  ├─ test-01...test-17.js     # Набор unit/integration/e2e тестов
│  └─ e2e/docker-smoke.test.js # Smoke тесты для контейнера

├─ docker/
│  ├─ Dockerfile               # Многоступенчатая сборка образа
│  ├─ docker-compose.yml       # Локальный стек: app, postgres, redis, prometheus
│  └─ .dockerignore

├─ package.json
├─ .env.example
├─ .dockerignore
└─ README.md
```

### Компонентная диаграмма (текст + mermaid)

```mermaid
graph LR
  A[WBAPI (controllers/API/WBAPI.js)] -->|REST/API| B[services/stocks-monitor]
  B --> C[google-sheets.service]
  B --> D[config.service]
  B --> E[health-check.service]
  B --> F[server (Express)]
  F --> |GET /health| E
  F --> |GET /stats| B
  subgraph infra
    G[Postgres] 
    H[Redis]
    I[Prometheus]
  end
  F --> infra
```

### Потоки данных
- Источник данных: Wildberries API (через `controllers/API/WBAPI.js`) — используются эндпоинты для остатков, заказов, отчётов.
- Конфигурация: `config.service.js` загружает `.env` через `dotenv`.
- Мониторинг: `stocks-monitor.service.js` периодически запрашивает остатки, анализирует (через `stocks-analyzer`), и при необходимости триггерит переключение на FBS (через `fbs-switcher.service.js` / WBAPI).
- Хранение / очередь: на локальном dev-стеке есть Postgres/Redis, но сам проект сейчас не требует БД для базовой работы — compose добавлен для интеграционных сценариев.

### Операционная конфигурация и health
- `/health` — краткий статус доступности внешних интеграций.
- `/health/full` — агрегированный статус всех внутренних сервисов.
- HEALTHCHECK в Dockerfile указывает на `curl --fail http://localhost:3000/health || exit 1`.

### CI / CD — рекомендованная следующая итерация
- Добавить job в GitHub Actions для: `npm test`, `docker build` (канонический образ), `docker-compose` smoke test (опционально в self-host runner с docker доступом).

### Замечания и потенциальные улучшения
- Убедиться, что корневой `.dockerignore` не содержит просто `*` (исключающий весь контент) — иначе контекст сборки может быть пуст.
- Разнести код по src/ и controllers/ в единую структуру (если нужно) для однозначности.
- Добавить health-probes и readiness для сервисов в compose.

### Как читать эту схему
- Быстрая проверка: откройте `docs/architecture.md` в корне репозитория — вверху перечислены ключевые файлы.
- При подготовке к деплою/CI: используйте `docker/Dockerfile` и `docker/docker-compose.yml` как базу.

---

Документ создан автоматически. Могу расширить: добавить секцию с диаграммой развёртывания Kubernetes (manifests), примеры GitHub Actions для билда/сканирования образа и smoke-тестов.
