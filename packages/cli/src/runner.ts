import {
  CATALOG, REGISTRY_CATEGORIES, WEB_STATUSES, filterCatalog, validateCatalogConsistency,
  type CatalogEntry, type RegistryCategory, type WebStatus,
} from '../../registry/src/index.ts';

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
    'Usage: node packages/cli/src/cli.ts <command>',
    '  help | --help | -h',
    '  list [--query <text>] [--category <name>] [--status <source-present|verified>]',
    '  doctor',
    `Categories: ${REGISTRY_CATEGORIES.join(', ')}`,
    'No install, consumer writes, or publishing. Source inventory only; not a shipped SDK.',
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
      `source-versions=${entry.sourceVersions.length}`, `verified-versions=${entry.verifiedVersions.length}`].join('\t')),
    'Source presence is not runtime verification; compositions have no family version dispatch.',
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
  return fail(`Unknown or unsupported command: ${command}`);
}
