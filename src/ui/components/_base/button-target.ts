import { cloneElement, isValidElement, type ReactNode } from 'react';
import { resolveNativeButtonType, type NativeButtonType } from './button-native-type';

/** Keep native form behavior for an actual button, including a single native
 * Slot child. Custom child components and anchors retain their own semantics.
 */
export function resolveButtonTarget(
  asChild: boolean,
  children: ReactNode,
  htmlType: unknown,
  nativeType: unknown,
): { type: NativeButtonType | undefined; children: ReactNode } {
  if (!asChild) return { type: resolveNativeButtonType('button', htmlType, nativeType), children };
  if (isValidElement<{ type?: NativeButtonType }>(children) && children.type === 'button') {
    const type = resolveNativeButtonType('slot-button', htmlType, nativeType, children.props.type);
    // Set the child itself if necessary: an explicit `type={undefined}` or
    // invalid child prop would otherwise override the Slot's safe type.
    return { type, children: children.props.type === type ? children : cloneElement(children, { type }) };
  }
  if (isValidElement(children) &&
      (typeof children.type === 'function' || (typeof children.type === 'object' && children.type !== null))) {
    // A function/class/forwardRef/memo/lazy child may render its own button.
    // Pass through only an explicit valid raw native type; Slot still gives
    // that custom child's own props precedence. Do not clone or guess.
    return { type: resolveNativeButtonType('slot-custom', htmlType, nativeType), children };
  }
  return { type: resolveNativeButtonType('slot-other', htmlType, nativeType), children };
}
