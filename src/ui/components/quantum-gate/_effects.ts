export type QuantumGateEffects = 'on' | 'off';

export const quantumGateEffectsClass = (
  effects: QuantumGateEffects = 'on',
  { preserveBackground = false }: { preserveBackground?: boolean } = {},
) => {
  if (effects === 'off') {
    return (preserveBackground ? '' : '!bg-none ')
      + '!animate-none !filter-none !drop-shadow-none hover:!filter-none active:!filter-none focus:!filter-none [&_*]:!filter-none [&_*]:!drop-shadow-none [&_*]:!animate-none';
  }
  return '';
};
