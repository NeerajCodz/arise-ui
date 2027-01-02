/**
 * Input Showcase
 */

import Input from '@/ui/handlers/input';
import type { InputVariant } from '@/ui/types/components/inputs';
import { ShowcaseTemplate } from '../_components';
import { NumberInputResourceLab } from './NumberInputResourceLab';
import { FileInputResourceLab } from './FileInputResourceLab';

const INPUT_TYPES = ['default', 'filled', 'outline', 'underlined'];

// Map generic Variant to InputVariant
const INPUT_VARIANT_MAP: Record<string, InputVariant> = {
  'primary': 'neutral',
  'secondary': 'neutral',
  'destructive': 'destructive',
  'outline': 'neutral',
  'ghost': 'neutral',
  'success': 'success',
  'warning': 'warning',
  'info': 'info',
  'default': 'neutral',
};

const terminalNativeRef = (node: HTMLInputElement | null) => {
  if (node) node.dataset.terminalInputRef = node.tagName;
};

function TerminalInputPreview({ type, variant, effects }: {
  type: string; variant: InputVariant; effects?: string;
}) {
  return (
    <form className="w-full" data-terminal-input-form="">
      <label htmlFor="terminal-window-native-command" className="sr-only">Terminal command</label>
      <Input
        version="terminal-window"
        uiType={type}
        variant={variant}
        effects={effects}
        htmlType="text"
        id="terminal-window-native-command"
        name="command"
        ref={terminalNativeRef}
        aria-label="terminal-window text input"
        placeholder="Enter text..."
      />
    </form>
  );
}

export function InputShowcase() {
  return (
    <>
      <ShowcaseTemplate
        componentName="Input"
        availableTypes={INPUT_TYPES}
        defaultType="outline"
        renderComponent={({ version, type, variant, effects }) => version === 'terminal-window'
          ? <TerminalInputPreview type={type} variant={INPUT_VARIANT_MAP[variant] || 'neutral'} effects={effects} />
          : (
          <Input
            version={version}
            uiType={type}
            variant={INPUT_VARIANT_MAP[variant] || 'neutral'}
            effects={effects}
            aria-label={`${version} text input`}
            placeholder="Enter text..."
          />
        )}
      />
      <NumberInputResourceLab />
      <FileInputResourceLab />
    </>
  );
}

export default InputShowcase;
