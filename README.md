# RapoPilot AI

RapoPilot AI is a local repository analysis project built with TypeScript and the Future AGI Omega SDK.

It scans a project directory, detects configured code-quality patterns, generates JSON reports, and maintains scan history.

## Features

- Local repository scanning
- Code-quality pattern detection
- Severity-based findings
- JSON report generation
- Timestamped scan history
- Dashboard for findings
- Search and filtering
- CSV export
- TypeScript validation
- Automated tests

## Requirements

- Node.js
- npm
- Future AGI Omega CLI for Omega-specific commands

## Installation

Clone the repository:

    git clone https://github.com/DimpleChaudhari19/RapoPilot-AI.git
    cd RapoPilot-AI

Install dependencies:

    npm install

## Run Scanner

    npm start

Generated reports:

- reports/scan-report.json
- reports/history/
- reports/history/index.json

## Run Dashboard

Start the server:

    npx http-server . -p 8081

Open in your browser:

    http://127.0.0.1:8081/public/index.html

Run npm start before opening the dashboard to refresh the report.

## Development Checks

TypeScript check:

    npm run typecheck

Automated tests:

    npm test

Omega validation:

    npm run validate

Omega workflow:

    npm run workflow

## Project Structure

    RapoPilot-AI/
    ├── public/
    │   └── index.html
    ├── scripts/
    │   └── check-scaffold.ts
    ├── tests/
    │   └── scanner.test.ts
    ├── tools.ts
    ├── quickstart.ts
    ├── skills.ts
    ├── omega.agent.json
    ├── omega.capabilities.json
    ├── omega.workflow.json
    ├── package.json
    └── README.md

## Omega Integration and Limitations

The project includes an Omega agent specification and a local SDK runtime.

Configured model ID: echo.

A hosted AI model provider is not configured in this version.

The local scanner executes through the SDK entrypoint. Generated capability declarations may contain stubs and should not be considered fully implemented integrations.

Scanner findings are heuristic indicators and require developer review. They are not definitive security vulnerability reports.

## Security

- Never commit API keys or passwords.
- Keep credentials in environment variables.
- Review findings before making code changes.
- Automated scanning does not replace code review.

## License

MIT License
## Code Quality Analysis
This repository is analyzed using SonarQube Cloud.
