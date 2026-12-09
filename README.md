# Hospital Pharmaceutical MES

[![CI](https://github.com/wosonwang-beep/hospital-pharma-mes/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/wosonwang-beep/hospital-pharma-mes/actions/workflows/ci.yml)

Hospital Pharmaceutical MES V2.0 is a modular monolith for hospital preparation manufacturing execution, with IAM, master data, WMS, production execution, quality inspection, QA release, and eBR interfaces and pages. Historical baseline acceptance and later supplements are tracked separately.

Current task status and remaining acceptance work are maintained only in [MES_TASKS.md](MES_TASKS.md). Read [AGENTS.md](AGENTS.md) and [MES development rules](docs/development/MES_DEV_RULES.md) before development. Implemented features do not imply complete current-system G5 acceptance; approved bounded supplements govern audit and other behavior.

## Technology baseline

- Java 21, Maven 3.9+, Spring Boot 3.x
- Spring Security, MyBatis-Plus, MariaDB, Flyway, Redis, MinIO Java SDK, springdoc/OpenAPI
- Vue 3, Vite, TypeScript, Ant Design Vue, Pinia, Vue Router, Axios, ECharts
- Native local MariaDB and Redis for development; hosted CI retains its service containers

## Quick start

Prerequisites: Java 21, Maven 3.9+, Node.js 22+, npm, and optionally Docker Compose.

1. Work from `D:\codex\_project\gmp\hospital-pharma-mes`. Keep local credentials in the ignored root `.env`; local and ci profiles load this file from the project root.
2. Use the native Windows MariaDB service at `localhost:3306`, database `hospital_pharma_mes_dev`, for both local development and local database tests. Do not create another local database or start the Compose MariaDB service. Configure Redis and, when needed, licensed MinIO separately.
3. Build the backend with `mvn -B -ntp -pl backend/mes-boot -am -DskipTests package`, then start it with `java -jar backend/mes-boot/target/mes-boot-0.1.0-SNAPSHOT.jar --spring.profiles.active=local`.
4. In `frontend/mes-web`, run `npm ci` and `npm run dev`.

Useful endpoints:

- Foundation status: `http://localhost:8086/api/v1/foundation/status`
- OpenAPI: `http://localhost:8086/v3/api-docs`
- Swagger UI: `http://localhost:8086/swagger-ui.html`
- Health: `http://localhost:8086/actuator/health`
- Frontend: `http://localhost:5173`

## Verification

Run the full local verification from the repository root:

```powershell
pwsh -File scripts/verify.ps1
```

The script runs backend tests, performs a clean frontend install followed by tests, type checking and production build, and validates the Compose, repository, and CI workflow contracts. It does not start containers; real MariaDB and Redis checks run in GitHub Actions or through the separate local integration command.

GitHub Actions runs four jobs on pull requests and pushes to `main`: backend tests, frontend tests/build/audit, real MariaDB and Redis integration tests, and repository contract checks. The integration job verifies Flyway migrations and MyBatis-Plus against MariaDB, plus a Redis round trip. CI validates the MinIO AIStor configuration contract but does not start the licensed service. See `docs/development/local-development.md` for the integration-test command and environment variables.

More detail is available in `docs/development/local-development.md`, [`docs/development/database-and-validation-strategy.md`](docs/development/database-and-validation-strategy.md), `docs/architecture/module-boundaries.md`, and `docs/api/foundation-api.md`.

## IAM database baseline

The current Flyway baseline creates user-role and role-permission relationships as unique current-state pairs. It does not retain assignment history in those tables. This project has no legacy business data to migrate. Minimal security events remain separate from the relationship tables; they are not a complete GMP audit trail.

IAM administration APIs live under `/api/v1/admin/users`, `/api/v1/admin/roles`, and the read-only `/api/v1/admin/permissions` catalog. Menu permissions allow reads; the corresponding module action permission is also required for mutations. Routine role and permission edits become effective on a user's next login. Password reset explicitly revokes that user's sessions.

## License

Apache License 2.0. MinIO AIStor is a separately licensed runtime dependency; see `deploy/docker/README.md`.
