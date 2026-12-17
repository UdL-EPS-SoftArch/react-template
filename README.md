# VibeCheck Web

Next.js (App Router) frontend for VibeCheck, an event discovery app for international students. It consumes the [`vibecheck-api`](https://github.com/UdL-EPS-SoftArch/vibecheck-api) Spring Data REST backend using HAL+JSON and includes Cucumber + Playwright E2E tests.

[![Open Issues](https://img.shields.io/github/issues-raw/UdL-EPS-SoftArch/vibecheck-web?logo=github)](https://github.com/UdL-EPS-SoftArch/vibecheck-web/issues)
[![CI/CD](https://github.com/UdL-EPS-SoftArch/vibecheck-web/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/UdL-EPS-SoftArch/vibecheck-web/actions)
[![Cucumber Reports](https://img.shields.io/badge/cucumber-reports-brightgreen)](https://UdL-EPS-SoftArch.github.io/vibecheck-web/reports/results.html)

## Vision

**For** Erasmus and international students in Lleida
**who** want to discover activities and meet people
**VibeCheck** is an event discovery app
**that** helps students explore public events and view event details
**Unlike** generic event listings, VibeCheck focuses on helping international students find community.

## Getting Started

### Prerequisites

- Node.js 20.9 or newer and npm
- Java 21 and Maven (for the backend)

### Start the backend

In the `vibecheck-api` repository:

```bash
mvn spring-boot:run
```

The API runs at `http://127.0.0.1:8080`. The local demo account is `demo` / `password`.

The backend uses an in-memory database. Recreate the sample events after each backend restart; the Part A E2E scenarios expect them to exist. In PowerShell, run this once after the backend starts:

```powershell
$auth = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("demo:password"))
$headers = @{ Authorization = "Basic $auth"; Accept = "application/hal+json" }
$events = @(
  @{ title = "Part A Sample: Erasmus Study Meetup"; description = "A study and language exchange meetup for international students at the University of Lleida."; address = "Universitat de Lleida, Plaça de Víctor Siurana 1, Lleida"; dateTime = "2027-01-16T16:00:00Z"; maxParticipants = 20; estimatedCost = 0; subcategory = "/subcategories/16" },
  @{ title = "Part A Sample: Erasmus Running Group"; description = "A casual weekend running meetup for international students at Parc de la Mitjana, Lleida."; address = "Parc de la Mitjana, Lleida"; dateTime = "2027-01-23T09:00:00Z"; maxParticipants = 16; estimatedCost = 0; subcategory = "/subcategories/9" },
  @{ title = "Part A Sample: Weekend Trip to Tarragona"; description = "Join other Erasmus students for a weekend visit to Tarragona; travel from Lleida together."; address = "Plaça de la Font, Tarragona"; dateTime = "2027-02-13T08:00:00Z"; maxParticipants = 12; estimatedCost = 0; subcategory = "/subcategories/5" }
)
foreach ($event in $events) {
  $body = ConvertTo-Json -InputObject $event -Compress
  Invoke-RestMethod -Uri "http://127.0.0.1:8080/events" -Method Post -Headers $headers -ContentType "application/json" -Body ([Text.Encoding]::UTF8.GetBytes($body))
}
```

### Start the frontend

In the `vibecheck-web` repository:

```bash
npm install
npm run dev
```

On Windows, if the npm dev script fails, start Next.js directly:

```powershell
npx next dev
```

Open [http://localhost:3000](http://localhost:3000). If the backend is hosted at another URL, configure `API_BASE_URL` or `NEXT_PUBLIC_API_BASE_URL` in `.env.local`.

## Running E2E BDD Tests

With both the backend (`http://127.0.0.1:8080`) and frontend (`http://localhost:3000`) running:

```bash
npm run test:e2e
# or concise CI output:
npm run test:e2e:ci
# run only the Part A event scenarios:
npm run test:e2e:ci -- --tags @part-a
```

Run the E2E tests with both services running and the sample events created. If Playwright reports that Chromium is missing, install it with `npx playwright install chromium`. Reports are generated in `playwright-report/results.html` and `playwright-report/results.json`.

## Deployment

- **Web (Vercel):** the `deploy-vercel` job in `.github/workflows/ci-cd.yml` deploys `main` after the build and E2E jobs pass.
- **API (Fly.io):** `vibecheck-api`, profile `flyio`.

Configuration:

| Where | Name | Purpose |
|---|---|---|
| Vercel project (build time) | `NEXT_PUBLIC_API_BASE_URL` | Public URL of the API. The browser reads it, so it must be set before the build. |
| GitHub secrets | `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | Used by the deploy job. |
| Fly.io secrets | `DEFAULT_PASSWORD` | Password of the seeded `demo` user. Required by the `flyio` profile. |
| Fly.io env | `ALLOWED_ORIGINS` | Comma-separated origins allowed by CORS (the Vercel URLs of the web). |

Live URLs: web https://vibecheck-web-omega.vercel.app, API https://vibecheck-api-udl.fly.dev.

## AI-Assisted Spec-Driven Development (SDD)

This repository serves as a starter template for **AI-Assisted Spec-Driven Development (SDD)** with **Next.js (App Router)**, **Spring Data REST (HAL)**, and **Cucumber + Playwright BDD**.

It is pre-configured with agent skills (`skills/`), repository instructions (`AGENTS.md`, `CONVENTIONS.md`), and Aider configuration (`.aider.conf.yml`) to support both:
1. **Full-Capability AI Agents** (OpenCode, Claude Code, Cursor, GitHub Copilot, Windsurf).
2. **Token-Constrained APIs** (Aider paired with Groq free tier - 8K token limits).

For complete stage-by-stage instructions and command workflows, see **[AI_DEVELOPMENT_GUIDE.md](AI_DEVELOPMENT_GUIDE.md)**.

### SDD Agent Skills (`skills/`)
- **`skills/sdd-feature-designer/SKILL.md`**: Draft concise Cucumber E2E `.feature` specs in `tests/e2e/`.
- **`skills/sdd-cucumber-steps/SKILL.md`**: Implement Cucumber + Playwright step definitions in `tests/e2e/steps/*.steps.ts`.
- **`skills/nextjs-hal-api/SKILL.md`**: Create TypeScript HAL entity types (`src/types/`) and Spring Data REST API service classes (`src/api/`).
- **`skills/nextjs-ui-pages/SKILL.md`**: Create Next.js App Router Server/Client pages and `react-hook-form` + shadcn/ui forms (`src/app/`).
- **`skills/sdd-bdd-verifier/SKILL.md`**: Run `npm run test:e2e:ci` and `npm run build` and diagnose test failures.

## AI Use Declaration

GitHub Copilot (Copilot SDK in VS Code) was used to inspect repository conventions, assist with the Part A event list and detail pages, search and category filtering, the homepage entry point, E2E scenarios, and setup documentation. It also helped run and diagnose lint, TypeScript, and E2E checks. The student is responsible for reviewing the changes and confirming their correctness before submission. The team, not the AI, will decide what to do with backend PR #11.
