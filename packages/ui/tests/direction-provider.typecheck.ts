// Compile-only contract: preserve the actual public Radix provider's complete
// type, not an independently reconstructed private props interface.
import * as DirectionPrimitive from '@radix-ui/react-direction';
import { DirectionProviderBase } from '../../../src/ui/components/_base/direction';
import { DirectionProvider } from '../../../src/ui/components/default/direction';

type Same<A, B> = [A] extends [B] ? [B] extends [A] ? true : false : false;
type Assert<T extends true> = T;
export type ExactBaseProvider = Assert<Same<typeof DirectionProviderBase, typeof DirectionPrimitive.Provider>>;
export type ExactDefaultProvider = Assert<Same<typeof DirectionProvider, typeof DirectionPrimitive.Provider>>;
