#!/usr/bin/env node
import { runCli, type CliResult } from './index.ts';
import { executeGenerateWrapper } from './generate-wrapper-executor.ts';

const ACK = '--acknowledge-stable-project';

function refuseWrapper(message: string): CliResult {
  return { exitCode: 1, stdout: [], stderr: [message, 'Run help for usage.'] };
}

// Only the executable dispatches filesystem operations. Consume path
// key-value pairs before looking for acknowledgment, so a flag in a value
// slot cannot be removed and retroactively turn malformed input into consent.
function runWrapper(argv: readonly string[]): CliResult {
  const request = argv.slice(0, 2);
  let acknowledged = false;
  for (let i = 2; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--project' || token === '--target') {
      const value = argv[++i];
      if (!value || value.startsWith('-')) return refuseWrapper('Missing explicit wrapper path value.');
      request.push(token, value);
    } else if (token === ACK) {
      if (acknowledged) return refuseWrapper('Acknowledge stable project scope exactly once.');
      acknowledged = true;
    } else {
      request.push(token);
    }
  }
  if (!acknowledged) return refuseWrapper('Explicit --acknowledge-stable-project is required.');

  const result = executeGenerateWrapper(request, { cwd: process.cwd(), exclusiveOwnerControlled: true });
  if (result.ok === false) {
    return {
      exitCode: 1, stdout: [],
      stderr: [
        'Wrapper generation refused: ' + result.error,
        ...(result.creation === 'may-have-created' ? ['creation=may-have-created; inspect the requested target. No cleanup was attempted.'] : []),
      ],
    };
  }
  return {
    exitCode: 0, stderr: [],
    stdout: [
      'Arise UI local SDK-backed SystemPanel wrapper',
      `mode=${result.mode}`,
      `project=${result.projectPath}`,
      `target=${result.targetPath}`,
      `package-assessment=${result.packageAssessment}`,
      `writes=${result.writes.length}`,
      'Local identity and stable owner-controlled scope only; not SDK provenance or build verification.',
      'Wrapper content:',
      result.content.trimEnd(),
    ],
  };
}

const argv = process.argv.slice(2);
const result = argv[0] === 'generate-wrapper' ? runWrapper(argv) : runCli(argv);
for (const line of result.stdout) console.log(line);
for (const line of result.stderr) console.error(line);
process.exitCode = result.exitCode;
