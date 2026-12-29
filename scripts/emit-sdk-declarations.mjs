import {
  existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, realpathSync,
  renameSync, rmSync, writeFileSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  declarationPathForSource, declarationRelativeSpecifier, isBarePackageSpecifier,
  isInternalSource, pathEntryExists, replaceDeclarationSpecifiers,
} from './sdk-declaration-contract.mjs';

const stageRelative = 'build/arise-sdk-preview';
const entryRelative = 'packages/ui/src/index.ts';
const outputEntry = 'packages/ui/src/index.d.ts';

function diagnosticsError(ts, diagnostics) {
  return new Error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: name => name,
    getCurrentDirectory: ts.sys.getCurrentDirectory,
    getNewLine: () => '\n',
  }));
}

function assertSourceFile(root, file) {
  if (!isInternalSource(root, file) || !lstatSync(file).isFile()
      || !isInternalSource(root, realpathSync(file))) {
    throw new Error('Not a regular SDK source file: ' + file);
  }
}

function collectStringSpecifiers(ts, sourceFile) {
  const found = [];
  function visit(node) {
    let literal;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      literal = node.moduleSpecifier;
    } else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      literal = node.moduleReference.expression;
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      literal = node.argument.literal;
    } else if (ts.isModuleDeclaration(node) && ts.isStringLiteral(node.name) && ts.isExternalModule(sourceFile)) {
      // External module augmentation, not an ambient wildcard declaration.
      literal = node.name;
    }
    if (literal && ts.isStringLiteral(literal)) found.push(literal);
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
  return found;
}

// Capture genuine declaration output in memory, then resolve its AST imports
// against the original compiler context. No JavaScript or package publish output.
export function collectSdkDeclarations(ts, sourceRoot) {
  const root = realpathSync(sourceRoot);
  const configFile = path.join(root, 'tsconfig.sdk.types.json');
  const stage = path.join(root, stageRelative);
  const outDir = path.join(stage, 'types');

  const rawConfig = ts.readConfigFile(configFile, ts.sys.readFile);
  if (rawConfig.error) throw diagnosticsError(ts, [rawConfig.error]);
  const parsed = ts.parseJsonConfigFileContent(rawConfig.config, ts.sys, root, undefined, configFile);
  if (parsed.errors.length) throw diagnosticsError(ts, parsed.errors);
  const options = parsed.options;
  if (!options.declaration || !options.emitDeclarationOnly || !options.noEmitOnError || options.noEmit
      || options.declarationMap || options.outFile || path.resolve(options.rootDir ?? '') !== root
      || path.resolve(options.outDir ?? '') !== outDir || parsed.fileNames.length !== 1
      || path.resolve(parsed.fileNames[0]) !== path.join(root, entryRelative)) {
    throw new Error('Invalid isolated SDK declaration compiler configuration');
  }

  const program = ts.createProgram(parsed.fileNames, options);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  if (diagnostics.length) throw diagnosticsError(ts, diagnostics);

  const records = new Map();
  function add(file, original, text) {
    assertSourceFile(root, original);
    if (records.has(file)) throw new Error('Duplicate SDK declaration output: ' + file);
    records.set(file, { original, text });
  }

  // TS 5.8.3 visits imported JSON in an aggregate declaration-only emit,
  // but getOutputPathsFor assigns JSON no declarationFilePath and the emitter
  // marks the aggregate emitSkipped (even with zero errors). Emit each actual
  // eligible code source explicitly, keeping the full pre-emit diagnostics
  // and noEmitOnError policy. No ignored skip or partially accepted output.
  const emitSources = program.getSourceFiles().filter(file =>
    !file.isDeclarationFile && file.scriptKind !== ts.ScriptKind.JSON
    && !program.isSourceFileFromExternalLibrary(file),
  );
  for (const sourceFile of emitSources) {
    const original = path.resolve(sourceFile.fileName);
    const expected = declarationPathForSource(root, original);
    let captured = 0;
    const result = program.emit(sourceFile, (filename, data, bom, _onError, sourceFiles) => {
      const relative = path.relative(outDir, filename).split(path.sep).join('/');
      if (!sourceFiles || sourceFiles.length !== 1 || path.resolve(sourceFiles[0].fileName) !== original) {
        throw new Error('Unmapped SDK declaration output: ' + filename + ' for ' + expected);
      }
      if (!/\.d\.(?:ts|mts|cts)$/.test(relative) || relative !== expected) {
        throw new Error('Unexpected SDK declaration output: ' + filename + ' for ' + expected);
      }
      captured++;
      add(relative, original, bom ? '\uFEFF' + data : data);
    }, undefined, true);
    if (result.diagnostics.length) throw diagnosticsError(ts, result.diagnostics);
    if (result.emitSkipped) throw new Error('SDK declaration emit was skipped for ' + expected + ' (captured ' + captured + ')');
    if (captured !== 1 || !records.has(expected)) throw new Error('Missing or duplicate SDK declaration output: ' + expected);
  }

  // TypeScript does not emit input declaration files. Copy only reached
  // project-local declarations, never compiler library or node_modules types.
  for (const file of program.getSourceFiles()) {
    const original = path.resolve(file.fileName);
    if (file.isDeclarationFile && isInternalSource(root, original)) {
      add(declarationPathForSource(root, original), original, file.text);
    }
  }
  if (!records.has(outputEntry)) throw new Error('Missing genuine SDK declaration entry');

  const resolutionCache = ts.createModuleResolutionCache(root,
    name => ts.sys.useCaseSensitiveFileNames ? name : name.toLowerCase(), options);
  const external = new Set();
  const externalOrigins = new Map();
  function noteExternal(id, file) {
    external.add(id);
    if (!externalOrigins.has(id)) externalOrigins.set(id, new Set());
    externalOrigins.get(id).add(file);
  }

  function resolveInternal(file, original) {
    const target = declarationPathForSource(root, original);
    assertSourceFile(root, original);
    if (target.endsWith('.json') && !records.has(target)) add(target, original, readFileSync(original, 'utf8'));
    if (!records.has(target)) throw new Error('Missing declaration target ' + target + ' from ' + file);
    return target;
  }

  // A newly referenced JSON asset may be added to the map during this loop.
  for (const [file, record] of records) {
    if (!/\.d\.(?:ts|mts|cts)$/.test(file)) continue;
    const parsedDeclaration = ts.createSourceFile(file, record.text, options.target ?? ts.ScriptTarget.ESNext, true);
    if (parsedDeclaration.parseDiagnostics.length) throw diagnosticsError(ts, parsedDeclaration.parseDiagnostics);
    const edits = [];
    for (const literal of collectStringSpecifiers(ts, parsedDeclaration)) {
      const id = literal.text;
      const resolved = ts.resolveModuleName(id, record.original, options, ts.sys, resolutionCache).resolvedModule;
      if (!resolved) throw new Error('Unresolved SDK declaration import ' + id + ' in ' + file);
      const original = path.resolve(resolved.resolvedFileName);
      if (isInternalSource(root, original)) {
        const target = resolveInternal(file, original);
        const replacement = declarationRelativeSpecifier(file, target);
        if (replacement !== id) {
          edits.push({ start: literal.getStart(parsedDeclaration), end: literal.getEnd(), value: JSON.stringify(replacement) });
        }
      } else {
        if (!isBarePackageSpecifier(id) || !resolved.isExternalLibraryImport) {
          throw new Error('Unsafe external declaration specifier ' + id + ' in ' + file);
        }
        noteExternal(id, file);
      }
    }
    if (parsedDeclaration.referencedFiles.length) {
      // This source does not need path directives. Refuse unreviewed directives
      // rather than ship a reference that can escape the isolated type tree.
      throw new Error('Unsupported SDK declaration reference path in ' + file);
    }
    for (const directive of parsedDeclaration.typeReferenceDirectives) {
      const id = directive.fileName;
      const resolved = ts.resolveTypeReferenceDirective(id, record.original, options, ts.sys).resolvedTypeReferenceDirective;
      if (!isBarePackageSpecifier(id) || !resolved?.resolvedFileName || !resolved.isExternalLibraryImport) {
        throw new Error('Unsafe external declaration type reference ' + id + ' in ' + file);
      }
      noteExternal(id, file);
    }
    record.text = replaceDeclarationSpecifiers(record.text, edits);
  }

  return {
    files: new Map([...records].map(([filename, record]) => [filename, record.text]).sort(([a], [b]) => a.localeCompare(b))),
    externalImports: [...external].sort(),
    externalOrigins: Object.fromEntries([...externalOrigins].sort(([a], [b]) => a.localeCompare(b)).map(([id, origins]) => [id, [...origins].sort()])),
  };
}

async function main() {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const stage = path.join(root, stageRelative);
  const outDir = path.join(stage, 'types');
  const importsFile = path.join(stage, 'declaration-imports.json');
  if (pathEntryExists(outDir) || pathEntryExists(importsFile)) throw new Error('SDK declaration output already exists; start from a fresh generated stage');
  // Only invoke the project's locally installed compiler; do not auto-install
  // or resolve another toolchain after a failed integrity-checked setup.
  const compilerPath = path.join(root, 'node_modules/typescript/package.json');
  if (!existsSync(compilerPath)) throw new Error('Locked TypeScript installation unavailable');
  const compiler = JSON.parse(readFileSync(compilerPath, 'utf8'));
  const lock = JSON.parse(readFileSync(path.join(root, 'package-lock.json'), 'utf8'));
  const expectedVersion = lock.packages?.['node_modules/typescript']?.version;
  if (!expectedVersion || compiler.version !== expectedVersion) throw new Error('TypeScript compiler does not match the locked version');
  const compilerEntry = realpathSync(fileURLToPath(import.meta.resolve('typescript')));
  const relativeCompiler = path.relative(path.dirname(compilerPath), compilerEntry);
  if (relativeCompiler.startsWith('..' + path.sep) || path.isAbsolute(relativeCompiler)) {
    throw new Error('TypeScript compiler resolved outside the checked-out installation');
  }
  const ts = (await import('typescript')).default;
  if (ts.version !== expectedVersion) throw new Error('TypeScript compiler does not match the locked version');

  const { files, externalImports, externalOrigins } = collectSdkDeclarations(ts, root);
  // Build directories are generated state. Never follow a pre-existing symlink.
  for (const directory of [path.join(root, 'build'), stage]) {
    if (!pathEntryExists(directory)) mkdirSync(directory);
    if (!lstatSync(directory).isDirectory()) throw new Error('Unsafe SDK declaration stage: ' + directory);
  }
  const temporary = mkdtempSync(path.join(stage, '.sdk-types-'));
  try {
    const temporaryTypes = path.join(temporary, 'types');
    mkdirSync(temporaryTypes);
    for (const [name, text] of files) {
      const target = path.join(temporaryTypes, name);
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, text, { flag: 'wx' });
    }
    if (pathEntryExists(outDir) || pathEntryExists(importsFile)) throw new Error('SDK declaration stage changed while building');
    renameSync(temporaryTypes, outDir);
    writeFileSync(importsFile, JSON.stringify({
      version: 1, compiler: ts.version, externalImports,
      files: [...files].map(([name, text]) => ({
        path: name, sha256: createHash('sha256').update(text).digest('hex'),
      })),
    }, null, 2) + '\n', { flag: 'wx' });
    console.log('SDK declarations emitted:', files.size, 'files;', externalImports.length, 'external specifiers.');
    // Relative emitted paths only, bounded provenance to review any undeclared external.
    for (const [specifier, origins] of Object.entries(externalOrigins)) {
      console.log('SDK declaration external:', specifier, 'origins:', JSON.stringify(origins.slice(0, 5)), 'total:', origins.length);
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
