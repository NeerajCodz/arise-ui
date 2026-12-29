import {
  CATALOG, REGISTRY_CATEGORIES, WEB_STATUSES, filterCatalog, validateCatalogConsistency,
  type CatalogEntry, type RegistryCategory, type WebStatus,
} from '../../registry/src/index.ts';
import { planSourceInspection } from './plan.ts';

export interface CliResult {
  readonly exitCode: 0 | 1;
  readonly stdout: readonly string[];
  readonly stderr: readonly string[];
}

function ok(stdout: readonly string[]): CliResult {
  return { exitCode: 0, stdout, stderr: [] };
}

function fail(message: string): CliResult {
  return { exitCode: 1, stdout: [], stderr: [message, 'Run help for usage.'] };
}

function help(): CliResult {
  return ok([
    'Arise UI — private offline registry CLI',
    'Usage: arise-ui-preview <command> (source checkout: node packages/cli/src/cli.ts <command>)',
    '  help | --help | -h',
    '  list [--query <text>] [--category <name>] [--status <source-present|verified>]',
    '  doctor',
    '  plan <slug> --target <relative-file.tsx> [--version <source-family>] [--platform web] [--dry-run]',
    '  plan is inspection-only, always dry-run; no templates are installed or written.',
    '  generate-wrapper system-panel --project <relative-or-.> --target <relative-file.tsx> --acknowledge-stable-project [--dry-run|--write]',
    '  Acknowledge exclusive control of a stable private Linux project and its path. This is not safe against hostile concurrent ancestor changes.',
    '  generate-wrapper defaults to dry-run; only explicit --write creates one fixed SDK re-export. No overwrite or parent creation.',
    '  Wrapper checks local private SDK identity only; no trust, installation or build certification.',
    `Categories: ${REGISTRY_CATEGORIES.join(', ')}`,
    'Metadata commands do not write consumer files. No install, source copying, or publishing. Not a shipped SDK.',
  ]);
}

/** Validate registry metadata, not a consumer installation, runtime or package build. */
export function inspectCatalog(entries: readonly CatalogEntry[] = CATALOG): CliResult {
  const result = validateCatalogConsistency(entries);
  const scope = 'Metadata validation only; not SDK readiness. Source rendering, dependencies, packaging and native support are not checked.';
  if (!result.valid) {
    return { exitCode: 1, stdout: [], stderr: ['Registry metadata invalid.', ...result.errors, scope] };
  }
  return ok([`Registry metadata valid — ${entries.length} components.`, scope]);
}

function list(args: readonly string[]): CliResult {
  let query = '';
  let category: RegistryCategory | undefined;
  let status: WebStatus | undefined;
  const seen = new Set<string>();

  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i];
    if (flag !== '--query' && flag !== '--category' && flag !== '--status') return fail(`Unknown list option: ${flag}`);
    if (seen.has(flag)) return fail(`Duplicate option: ${flag}`);
    seen.add(flag);
    const value = args[i + 1];
    if (!value || !value.trim() || value.startsWith('-')) return fail(`Missing value for ${flag}`);
    if (flag === '--query') query = value;
    else if (flag === '--category') {
      category = REGISTRY_CATEGORIES.find((candidate) => candidate.toLowerCase() === value.trim().toLowerCase());
      if (!category) return fail(`Unknown category: ${value}`);
    } else {
      status = WEB_STATUSES.find((candidate) => candidate === value);
      if (!status) return fail(`Unknown web status: ${value}`);
    }
  }

  const found = filterCatalog(query, category).filter((entry) => !status || entry.webStatus === status);
  return ok([
    `Arise UI registry — ${found.length} components (metadata only)`,
    ...found.map((entry) => [entry.slug, entry.title, entry.category,
      `source-kind=${entry.sourceKind ?? 'versioned-handler'}`, `web=${entry.webStatus}`, `native=${entry.nativeStatus}`,
      `source-versions=${entry.sourceVersions.length}`, `verified-versions=${entry.verifiedVersions.length}`,
      ...(entry.sourceParts ? [
        `named-part-families=${Object.values(entry.sourceParts.byVersion).filter(parts => parts.length > 0).length}`,
        `no-named-part-families=${Object.values(entry.sourceParts.byVersion).filter(parts => parts.length === 0).length}`,
        `named-part-contract=${entry.sourceParts.names.length}`,
      ] : [])].join('\t')),
    'Source versions count complete named families or a fixed default source; named-part inventories are separate. Source presence is not runtime verification; compositions have no family version dispatch.',
  ]);
}

function plan(args: readonly string[]): CliResult {
  const [slug, ...flags] = args;
  if (!slug || slug.startsWith('-')) return fail('plan requires one exact catalog slug.');

  let targetPath: string | undefined;
  let version: string | undefined;
  let platform: string | undefined;
  const seen = new Set<string>();
  for (let i = 0; i < flags.length;) {
    const flag = flags[i++];
    if (flag !== '--target' && flag !== '--version' && flag !== '--platform' && flag !== '--dry-run') {
      return fail('Unknown plan option.');
    }
    if (seen.has(flag)) return fail(`Duplicate option: ${flag}`);
    seen.add(flag);
    if (flag === '--dry-run') continue;
    const value = flags[i++];
    if (!value || value.startsWith('-')) return fail(`Missing value for ${flag}`);
    if (flag === '--target') targetPath = value;
    else if (flag === '--version') version = value;
    else platform = value;
  }
  if (targetPath === undefined) return fail('plan requires an explicit --target relative-file.tsx.');

  const result = planSourceInspection({ slug, targetPath, version, platform });
  if (result.ok === false) return fail(result.error);
  const item = result.plan;
  const names = (values: readonly string[]) => values.length ? values.join(',') : 'none';
  return ok([
    `Arise UI source inspection plan — ${item.slug}`,
    `mode=${item.mode}`,
    `platform=${item.platform}`,
    `catalog-source=${item.sourcePath}`,
    `source-kind=${item.sourceKind}`,
    `public-exports=${names(item.exportNames)}`,
    `source-versions=${names(item.sourceVersions)}`,
    ...(item.sourceParts ? [
      `named-parts=${names(item.sourceParts.names)}`,
      ...Object.entries(item.sourceParts.byVersion).map(([version, parts]) => `source-parts.${version}=${names(parts)}`),
      'Named-part source inventory only; partial families are not complete dispatch targets and fallbacks do not count.',
    ] : []),
    `requested-version=${item.requestedVersion ?? 'none'}`,
    `web-status=${item.webStatus}`,
    `verified-versions=${names(item.verifiedVersions)}`,
    `registry-dependencies=${names(item.registryDependencies)} (not a runtime dependency closure)`,
    `hypothetical-target=${item.targetPath}`,
    `target-assessment=${item.targetAssessment} (symlinks and collisions not checked)`,
    `template-status=${item.templateStatus}`,
    `writes=${item.writes.length}`,
    'Source inventory only; not a copy-in template or executable installation plan. No file operations, installs or publishing.',
  ]);
}

/** Pure command execution: only returns lines and exit status; never writes or installs. */
export function runCli(argv: readonly string[]): CliResult {
  const [command, ...args] = argv;
  if (command === undefined) return help();
  if (command === 'help' || command === '--help' || command === '-h') {
    return args.length ? fail('Unexpected arguments for help.') : help();
  }
  if (command === 'doctor') return args.length ? fail('Unexpected arguments for doctor.') : inspectCatalog();
  if (command === 'list') return list(args);
  if (command === 'plan') return plan(args);
  return fail(`Unknown or unsupported command: ${command}`);
}
