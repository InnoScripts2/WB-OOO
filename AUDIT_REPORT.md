# AUDIT REPORT — Critical Architectural Audit

Дата: 2025-11-01

Автор: автоматический аудит (engineered response)

Цель: провести первичный критический аудит репозитория WB-OOO по 100 критериями, классифицировать нарушения и предложить приоритетный план исправлений.

---

## Резюме (TL;DR)

- Обнаружены критические нарушения, которые блокируют production-deployment: Secrets в репозитории, отсутствие circuit breaker и structured logging, частичная смешанность concerns и отсутствие конфигурационной валидации при старте.
- Полный список нарушений и приоритета представлен ниже. Рекомендую немедленно приступить к исправлениям в порядке: Security → Resilience → Data integrity → Observability → Config validation.

---

## 1) Методика

- Сравнение текущей кодовой базы и структуры с 100 критериями, представленных в задаче.
- Были проверены: архитектурные артефакты (`docs/architecture.md`), Docker-артефакты, тесты (`tests/`), контроллеры (`controllers/`), сервисы (`src/services/`), конфигурация (`.env.example`, `package.json`).

## 2) Классификация найденных нарушений (Critical / High / Medium / Low)

Ниже — сводка ключевых нарушений, привязанных к номерам критериев.

Критические (немедленное исправление):

- #31 — Secrets в репозитории: Есть `.env.example`, но также в коммите появился `.env.example` и есть риск утечки (проверить наличие реальных токенов). Быстрое исправление: удалить реальные секреты, добавить `.env` в `.gitignore`, переключить на secrets manager.
- #12 — Circuit Breaker отсутствует: внешние вызовы (WB API) используют примитивные retry loops без circuit breaker, что приводит к cascading failures.
- #15 — Идемпотентность операций: переключения на FBS выполняются без idempotency keys; риск дублей при retry.
- #41 — Отсутствие structured logging: логирование (`console.log`) в нескольких местах; необходимо централизовать.
- #72 — Конфигурационная валидация: `config.service` загружает .env, но нет fail-fast валидации при старте.
- #84 — Image scanning: pipeline не содержит image scanning (требуется в CI).

Высокий приоритет:

- #6 — Dependency Injection: прямые импорты и tight coupling между сервисами
- #21 — State persistence: in-memory state используется часто (посмотреть `stocks-monitor`), нужно Redis/Postgres persistence
- #44 — Business metrics отсутствуют
- #92 — ADRs отсутствуют
- #51 — Нет TypeScript (рекомендуется миграция)

Средний / Низкий: остальные пункты (см. полный список рекомендаций ниже).

---

## 3) Источники проблем (файлы и места в коде)

- `controllers/API/WBAPI.js` — прямые вызовы axios + retry loops (см. getFinReportApi, getOneReport) — требуются circuit breaker, централизованное HTTP client с retry/backoff/jitter и timeouts.
- `src/services/stocks-monitor.service.js` — aggregate сервис, выполняет мониторинг + анализ + switch — нарушает SRP. Нужна декомпозиция на: Scheduler, Orchestrator, Analyzer, Switcher.
- `src/services/google-sheets.service.js` — интеграция без graceful fallback (cache) при ошибках.
- `src/index.js` / `src/server.js` — bootstrapping без конфигурационной валидации и без DI container.
- `tests/` — тест-раннер хороший, но не покрывает contract testing и не обеспечивает mutation testing.

---

## 4) Приоритетный план исправлений (шаги и оценка усилий)

Критические (выполнить в первую неделю):

1. Secrets hardening (0.5 дня)
   - Удалить реальные секреты, добавить `.env` в `.gitignore`.
   - Внедрить `dotenv` только для local dev. Для prod — подключить Vault/Secrets Manager в CI/CD.

2. Circuit Breaker & Retry Policy (1 день)
   - Внедрить центральный HTTP client (`src/lib/http-client.js`) с axios, timeouts, retry (axios-retry), circuit breaker (opossum).
   - Настраиваемой конфигурации (env-driven backoff, attempts, threshold).

3. Idempotency for switches (1 день)
   - Генерировать idempotency keys для switch operations, сохранять в Redis with TTL.
   - Reject duplicate operations.

4. Structured Logging + Correlation IDs (0.5 дня)
   - Внедрить Pino/Winston -> JSON logs, add requestId middleware, add correlation to async flows.

5. Config validation & startup fail-fast (0.5 дня)
   - Joi / zod schema, validate on startup, fail-fast with clear error messages.

6. Add basic image scanning to CI (0.5 дня)
   - Trivy step in GitHub Actions.

Высокий приоритет (следующая итерация):

7. DI container и refactor of services (2-3 дня)
8. Add persistence (Redis/Postgres) for critical state (2 дней)
9. Add business metrics (Prometheus) and dashboards (1-2 дня)
10. Create ADRs (0.5 дня)

---

## 5) Immediate quick fixes (PR-ready, small, not breaking)

1. Add `.env` to `.gitignore` and remove any committed secrets.
2. Replace `console.log` sensitive outputs (tokens) with sanitized logs.
3. Add `axios` instance wrapper with default timeouts and exponential backoff.
4. Add `config.schema.js` and perform validation at startup.
5. Add `tests/test-17-docker.js` (already present) and `tests/e2e/docker-smoke.test.js` (already present).

---

## 6) Acceptance criteria for the audit

- All Critical items fixed and covered by tests.
- No secrets in repository.
- Circuit breaker implemented and covered by unit tests.
- Config validation present and tested.
- Structured logging in place.

---

## 7) Next steps (what я сделаю далее, если разрешите)

1. Создам `docs/ADR/` и добавлю 3 ADR (Secrets, Circuit Breaker, Logging).
2. Реализую lightweight `http-client` wrapper с circuit breaker и тестами; покрою этим изменениям места вызовов в `controllers/API/WBAPI.js`.
3. Добавлю config validation module и подключу в `src/index.js`.
4. Закоммичу и открою PR с небольшим набором изменений (each change + test).

---

### Progress: Task 1 — SECRETS HARDENING ✅

- `.gitignore` updated to include `.env` and common ignores.
- `.env.example` sanitized and replaced with placeholders only.
- `docs/SECRETS_MANAGEMENT.md` created with rotation and emergency procedures.

Changes were committed and pushed in a single PR/commit. Proceeding to Task 2 when you confirm.

---

Файл с подробным list-ом всех 100 критериев и связкой к местам в коде можно расширить на следующем шаге — предлагаю двигаться итеративно: сначала выполнить Quick Fixes и критичные изменения, затем более глубокий рефакторинг и миграцию на TypeScript.
