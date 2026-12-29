import * as React from 'react';
import defaultTheme from '@/ui/config/components/default.json';
import { VersionColorContext } from '@/ui/hooks/useVersionColors';
import { leaseVersionInlineStyles } from './version-inline-style-leases';

interface VersionColorProviderProps {
  children: React.ReactNode;
  /** Custom CSS tokens are leased; other names retain historical set/remove behavior. */
  initialTheme?: Record<string, string>;
}

export function VersionColorProvider({ 
  children, 
  initialTheme = defaultTheme.theme 
}: VersionColorProviderProps) {
  const [colors, setColors] = React.useState(initialTheme);

  // Keep the existing document-wide active token writes. On cleanup, restore
  // still-owned custom tokens only. Other property names retain legacy cleanup.
  React.useEffect(() => {
    return leaseVersionInlineStyles(document.documentElement.style, colors);
  }, [colors]);

  const updateColors = React.useCallback((newColors: Record<string, string>) => {
    setColors(prev => ({ ...prev, ...newColors }));
  }, []);

  return (
    <VersionColorContext.Provider value={{ colors, updateColors }}>
      {children}
    </VersionColorContext.Provider>
  );
}
