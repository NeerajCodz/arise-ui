import semanticConfig from '../../../src/ui/config/semantic.json' with { type: 'json' };

const STATES = ['base', 'background', 'foreground', 'hover', 'border', 'ring', 'active'] as const;

interface SemanticTokenConfig {
  semantic?: readonly {
    id: string;
    enabled: boolean;
    colors?: Readonly<Record<(typeof STATES)[number], string>> | null;
  }[] | null;
}

export function toHslColor(value?: string, fallback = '0 0% 0%'): string {
  if (!value) return `hsl(${fallback})`;
  const trimmed = value.trim();
  if (trimmed.startsWith('hsl(') || trimmed.startsWith('rgb(') || trimmed.startsWith('#')) {
    return trimmed;
  }
  return `hsl(${trimmed})`;
}

/** Raw channels remain unchanged; design-system aliases contain complete CSS colors. */
export function generateSemanticCssVariables(config: SemanticTokenConfig = semanticConfig): Record<string, string> {
  const vars: Record<string, string> = {};
  const semanticColors = config.semantic;
  if (!Array.isArray(semanticColors)) return vars;

  for (const sc of semanticColors) {
    if (!sc.enabled || !sc.colors) continue;
    for (const state of STATES) {
      vars[`--${sc.id}-${state}`] = sc.colors[state];
    }
    if (sc.id === 'success') vars['--df-success'] = toHslColor(sc.colors.base);
    if (sc.id === 'warning') vars['--df-warning'] = toHslColor(sc.colors.base);
    if (sc.id === 'destructive') {
      vars['--df-destructive'] = toHslColor(sc.colors.base);
      vars['--df-error'] = vars['--df-destructive'];
    }
  }

  return vars;
}
