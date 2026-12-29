<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Arise UI

Arise UI is a work-in-progress React interface library and Vite showcase. The System UI composition brings together angular panels, status, objectives and notifications.

## Run the showcase

Use Node.js 24 and npm. This checkout uses `package-lock.json` for the locked dependency install. No API keys or `.env` file are required.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
```

Only start the dev server after installation succeeds. If npm reports an integrity error, stop rather than changing the lockfile or bypassing the check.

Open [the gallery](http://localhost:3000/ui) or [System UI](http://localhost:3000/ui/system). The existing `dev` script listens on all interfaces on port 3000, so use it on a trusted network.

## Private SDK and registry

`@arise-ui/ui` is an in-repo source entry configured by the TypeScript and Vite aliases. The System UI showcase uses that entry. It is not a published package.

Inspect the starter registry from the repository root with Node.js 24, without starting the app:

```sh
node packages/cli/src/cli.ts list
node packages/cli/src/cli.ts doctor
```

`doctor` checks registry metadata, not a consumer install or production build.

## Verification

```sh
npm run test:sdk-boundary
npm run lint
npm run test:ui-colors
npm run build
```

The SDK boundary test runs with Node.js only. Type checks, rendering tests and builds require a successful dependency install.

See the [workspace architecture](docs/superpowers/specs/2026-12-29-arise-ui-workspace-architecture.md) for the migration plan and release gates. The [prior setup summary](SETUP_SUMMARY.md) is archived for context.

[Original AI Studio prototype](https://ai.studio/apps/da174c63-cb5d-4b0e-b6a8-2665a253e32e)
