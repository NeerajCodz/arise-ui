type InlineStyle = Pick<CSSStyleDeclaration,
  'length' | 'item' | 'getPropertyValue' | 'getPropertyPriority' | 'setProperty' | 'removeProperty'>;

interface InlineValue {
  present: boolean;
  value: string;
  priority: string;
}

interface Lease {
  written: InlineValue;
}

interface Generation {
  baseline: InlineValue;
  lastWrite: InlineValue;
  leases: Lease[];
}

// Each real inline style object and custom property has its own ownership generation.
const owners = new WeakMap<InlineStyle, Map<string, Generation>>();

function readInline(style: InlineStyle, property: string): InlineValue {
  let present = false;
  for (let index = 0; index < style.length; index++) {
    if (style.item(index) === property) {
      present = true;
      break;
    }
  }
  return {
    present,
    value: style.getPropertyValue(property),
    priority: style.getPropertyPriority(property),
  };
}

function sameInline(left: InlineValue, right: InlineValue): boolean {
  return left.present === right.present && left.value === right.value && left.priority === right.priority;
}

function restoreInline(style: InlineStyle, property: string, value: InlineValue): void {
  // CSSOM setProperty with an empty string removes the declaration. If a
  // browser reports a present-but-empty custom token, this isolated setter
  // cannot guarantee its exact recreation; do not approximate it with a
  // whitespace value or rewrite the entire cssText. Browser evidence pending.
  if (value.present) style.setProperty(property, value.value, value.priority);
  else style.removeProperty(property);
}

function acquireCustomToken(style: InlineStyle, property: string, value: string): () => void {
  // CSS custom property spelling is case-sensitive.
  const key = property;
  const byProperty = owners.get(style) ?? new Map<string, Generation>();
  owners.set(style, byProperty);
  const current = readInline(style, key);
  const existing = byProperty.get(key);
  // An outside change retires the entire old generation. Never restore an old
  // baseline over a later writer. A new lease snapshots the outside value.
  const generation: Generation = existing && sameInline(current, existing.lastWrite)
    ? existing
    : { baseline: current, lastWrite: current, leases: [] };
  if (generation !== existing) byProperty.delete(key);

  // Retain the previous provider's active document-wide write semantics.
  style.setProperty(property, value);
  const lease: Lease = { written: readInline(style, key) };
  generation.leases.push(lease);
  generation.lastWrite = lease.written;
  byProperty.set(key, generation);

  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (byProperty.get(key) !== generation) return;
    const observed = readInline(style, key);
    if (!sameInline(observed, generation.lastWrite)) {
      byProperty.delete(key);
      return;
    }
    const position = generation.leases.indexOf(lease);
    if (position === -1) return;
    const wasTop = position === generation.leases.length - 1;
    generation.leases.splice(position, 1);
    if (!wasTop) return; // The active top still owns the actual inline value.

    const next = generation.leases.at(-1);
    const restore = next?.written ?? generation.baseline;
    if (!sameInline(observed, restore)) restoreInline(style, key, restore);
    if (next) generation.lastWrite = readInline(style, key);
    else byProperty.delete(key);
  };
}

// VersionColorProvider accepts arbitrary strings for compatibility. Do not
// apply single-property ownership to ordinary CSS/shorthands, whose CSSOM
// identity may depend on many enumerated longhands. Retain the existing
// setProperty/removeProperty semantics for such names, including cleanup.
function acquireLegacyProperty(style: InlineStyle, property: string, value: string): () => void {
  style.setProperty(property, value);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    style.removeProperty(property);
  };
}

/** Lease the VersionColorProvider's existing CSS custom token writes with
 * idempotent, ownership-aware cleanup. Ordinary CSS properties retain legacy
 * removal behavior; this does not scope the document-wide active styles. */
export function leaseVersionInlineStyles(style: InlineStyle, colors: Readonly<Record<string, string>>): () => void {
  const releases: Array<() => void> = [];
  try {
    for (const [property, value] of Object.entries(colors)) {
      releases.push(property.startsWith('--')
        ? acquireCustomToken(style, property, value)
        : acquireLegacyProperty(style, property, value));
    }
  } catch (error) {
    // Release only the writes already acquired if an effect cannot complete.
    for (const release of releases.reverse()) {
      try { release(); } catch { /* retain the original effect error */ }
    }
    throw error;
  }
  return () => {
    for (const release of releases) release();
  };
}
