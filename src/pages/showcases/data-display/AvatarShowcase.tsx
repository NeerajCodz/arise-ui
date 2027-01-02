/**
 * Avatar Showcase
 */

import { Avatar, AvatarFallback, AvatarImage } from '@/ui/handlers/avatar';
import { ShowcaseTemplate } from '../_components';

const AVATAR_TYPES = ['default'];
const nativeTerminalAvatarRef = (node: HTMLSpanElement | null) => {
  if (node) node.dataset.terminalAvatarRef = node.tagName;
};
const nativeTerminalFallbackRef = (node: HTMLSpanElement | null) => {
  if (node) node.dataset.terminalAvatarFallbackRef = node.tagName;
};

export function AvatarShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Avatar"
      availableTypes={AVATAR_TYPES}
      defaultType="default"
      columns={5}
      renderComponent={({ version, variant, effects }) => {
        const portrait = (
          <Avatar version={version} variant={variant} effects={effects}>
            <AvatarImage src="https://github.com/shadcn.png" alt="Avatar" />
            <AvatarFallback>CN</AvatarFallback>
          </Avatar>
        );
        if (version !== 'terminal-window') return portrait;
        return (
          <div className="flex items-center gap-2">
            {portrait}
            <div data-terminal-avatar-backing="" className="inline-flex bg-[var(--tm-bg)] p-2">
              <Avatar version={version} variant={variant} effects={effects}
                data-terminal-avatar-fallback-demo="" ref={nativeTerminalAvatarRef}>
                <AvatarFallback ref={nativeTerminalFallbackRef}>CN</AvatarFallback>
              </Avatar>
            </div>
          </div>
        );
      }}
    />
  );
}

export default AvatarShowcase;
