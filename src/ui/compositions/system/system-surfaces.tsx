import * as React from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle, CheckCircle2, Circle, CircleDot, Info, Terminal, X } from 'lucide-react';
import {
  CardContentBase,
  CardFooterBase,
  CardHeaderBase,
  CardTitleBase,
} from '../../components/_base/card';
import {
  AlertBase,
  AlertCloseBase,
  AlertContentBase,
  AlertDescriptionBase,
  AlertIconBase,
  AlertTitleBase,
} from '../../components/_base/alert';
import { getClipPath } from '../../utils/clip-paths';
import { selectSystemInventoryItem, systemInventoryItemText, type SystemInventoryItem } from './system-inventory';
import { Progress as TerminalProgress } from '../../components/terminal-window/progress';
import { systemMetricLabel, validateSystemMetricItems, type SystemMetricItem } from './system-metrics';
import { getSystemObjectiveLabel, summarizeSystemQuest, validateSystemObjectiveItems, type SystemObjectiveItem, type SystemObjectiveState } from './system-objectives';

/** Compositions deliberately reuse the existing angular-corner geometry.
 * Consumers should import ./system-surfaces.css alongside these exports.
 */
export type SystemTone = 'info' | 'success' | 'warning' | 'destructive' | 'neutral';
export type SystemEffects = 'on' | 'off';
export type SystemAnnouncement = 'polite' | 'assertive' | 'off';

const frameShape = getClipPath('angular-corner', 'card');

const toneDetails = {
  info: { label: 'Information', Icon: Info },
  success: { label: 'Success', Icon: CheckCircle },
  warning: { label: 'Warning', Icon: AlertTriangle },
  destructive: { label: 'Error', Icon: AlertOctagon },
  neutral: { label: 'Notice', Icon: Terminal },
} satisfies Record<SystemTone, { label: string; Icon: typeof Info }>;

function frameStyle(style?: React.CSSProperties) {
  return {
    ...style,
    '--arise-system-shape': frameShape,
  } as React.CSSProperties;
}

function joinClasses(...values: (string | undefined)[]) {
  return values.filter(Boolean).join(' ');
}

function hasSlot(value: React.ReactNode) {
  return value !== undefined && value !== null && value !== false;
}

/** The frame is decorative only; the wrapper and its interactive content
 * are never clipped, so controls retain their visible focus outlines.
 */
function SystemFrame() {
  return (
    <span className="arise-system-frame" aria-hidden="true">
      <span className="arise-system-frame__outline" />
      <span className="arise-system-frame__surface" />
      <span className="arise-system-frame__upper-mark" />
      <span className="arise-system-frame__lower-mark" />
    </span>
  );
}

export interface SystemPanelProps extends Omit<
  React.ComponentPropsWithoutRef<'section'>,
  'title' | 'children' | 'aria-labelledby' | 'aria-describedby'
> {
  /** Nonempty phrasing content for the section heading. */
  title: React.ReactNode;
  description?: React.ReactNode;
  eyebrow?: React.ReactNode;
  status?: React.ReactNode;
  footer?: React.ReactNode;
  tone?: SystemTone;
  effects?: SystemEffects;
  headingLevel?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  children?: React.ReactNode;
}

export const SystemPanel = React.forwardRef<HTMLElement, SystemPanelProps>(
  function SystemPanel({
    title,
    description,
    eyebrow,
    status,
    footer,
    tone = 'info',
    effects = 'on',
    headingLevel = 'h2',
    children,
    className,
    style,
    ...props
  }, ref) {
    const titleId = React.useId();
    const descriptionId = `${titleId}-description`;

    return (
      <section
        {...props}
        ref={ref}
        aria-labelledby={titleId}
        aria-describedby={hasSlot(description) ? descriptionId : undefined}
        data-tone={tone}
        data-effects={effects}
        className={joinClasses('arise-system-shell', 'arise-system-panel', className)}
        style={frameStyle(style)}
      >
        <SystemFrame />
        <CardHeaderBase className="arise-system-panel__header">
          <div className="arise-system-panel__headline">
            {hasSlot(eyebrow) && <span className="arise-system-panel__eyebrow">{eyebrow}</span>}
            <CardTitleBase as={headingLevel} id={titleId} className="arise-system-panel__title">
              {title}
            </CardTitleBase>
            {hasSlot(description) && (
              <div id={descriptionId} className="arise-system-panel__description">
                {description}
              </div>
            )}
          </div>
          {hasSlot(status) && <div className="arise-system-panel__status">{status}</div>}
        </CardHeaderBase>
        {hasSlot(children) && <CardContentBase className="arise-system-panel__body">{children}</CardContentBase>}
        {hasSlot(footer) && <CardFooterBase className="arise-system-panel__footer">{footer}</CardFooterBase>}
      </section>
    );
  },
);
SystemPanel.displayName = 'SystemPanel';

export interface SystemNotificationProps extends Omit<
  React.ComponentPropsWithoutRef<'div'>,
  'title' | 'children' | 'role' | 'aria-labelledby' | 'aria-live' | 'aria-atomic'
> {
  /** Nonempty phrasing content for the notification label. */
  title: React.ReactNode;
  tone?: SystemTone;
  effects?: SystemEffects;
  /** Destructive notifications are assertive by default; others are polite.
   * Choose off for examples or content that should not be announced.
   */
  announce?: SystemAnnouncement;
  /** Informational phrasing content; place action controls outside the live region. */
  children?: React.ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
}

export const SystemNotification = React.forwardRef<HTMLDivElement, SystemNotificationProps>(
  function SystemNotification({
    title,
    tone = 'info',
    effects = 'on',
    announce,
    children,
    onDismiss,
    dismissLabel = 'Dismiss notification',
    className,
    style,
    ...props
  }, ref) {
    const titleId = React.useId();
    const announcement = announce ?? (tone === 'destructive' ? 'assertive' : 'polite');
    const role = announcement === 'off' ? 'group' : announcement === 'assertive' ? 'alert' : 'status';
    const { Icon, label } = toneDetails[tone];

    return (
      <div
        {...props}
        ref={ref}
        data-tone={tone}
        data-effects={effects}
        className={joinClasses('arise-system-shell', 'arise-system-notification', className)}
        style={frameStyle(style)}
      >
        <SystemFrame />
        <AlertBase
          variant={tone === 'neutral' ? 'default' : tone}
          role={role}
          aria-labelledby={titleId}
          aria-atomic={announcement === 'off' ? undefined : true}
          dismissible={Boolean(onDismiss)}
          className="arise-system-notification__live"
        >
          <AlertIconBase className="arise-system-notification__symbol">
            <Icon size={18} strokeWidth={1.65} aria-hidden="true" />
          </AlertIconBase>
          <AlertContentBase className="arise-system-notification__copy">
            <span className="arise-system-notification__severity">{label}</span>
            <AlertTitleBase id={titleId} className="arise-system-notification__title">{title}</AlertTitleBase>
            {hasSlot(children) && <AlertDescriptionBase className="arise-system-notification__description">{children}</AlertDescriptionBase>}
          </AlertContentBase>
        </AlertBase>
        {onDismiss && (
          <AlertCloseBase
            aria-label={dismissLabel}
            className="arise-system-notification__dismiss"
            onClick={onDismiss}
          >
            <X size={18} aria-hidden="true" />
          </AlertCloseBase>
        )}
      </div>
    );
  },
);
SystemNotification.displayName = 'SystemNotification';


const objectiveIcons = {
  complete: CheckCircle2,
  active: CircleDot,
  pending: Circle,
} satisfies Record<SystemObjectiveState, typeof Info>;

export interface SystemObjectiveListProps extends Omit<React.ComponentPropsWithoutRef<'ul'>, 'children' | 'role'> {
  /** Declarative objective entries, displayed in source order. */
  items: readonly SystemObjectiveItem[];
}

/** A read-only objective list for a SystemPanel or an independent surface. */
export const SystemObjectiveList = React.forwardRef<HTMLUListElement, SystemObjectiveListProps>(
  function SystemObjectiveList({ items, className, ...props }, ref) {
    validateSystemObjectiveItems(items);
    return (
      <ul
        {...props}
        ref={ref}
        role="list"
        className={joinClasses('arise-system-objective-list', className)}
      >
        {items.map(({ id, title, state }) => {
          const label = getSystemObjectiveLabel(state);
          const Icon = objectiveIcons[state];
          return (
            <li key={id} data-state={state}>
              <Icon size={19} aria-hidden="true" focusable="false" className="arise-system-objective-list__icon" />
              <span className="arise-system-objective-list__title">{title}</span>
              <strong className="arise-system-objective-list__state">{label}</strong>
            </li>
          );
        })}
      </ul>
    );
  },
);
SystemObjectiveList.displayName = 'SystemObjectiveList';


export interface SystemMetricListProps extends Omit<React.ComponentPropsWithoutRef<'dl'>, 'children' | 'role'> {
  items: readonly SystemMetricItem[];
}

/** Present labeled, explicit field metrics with optional bounded percentage bars. */
export const SystemMetricList = React.forwardRef<HTMLDListElement, SystemMetricListProps>(
  function SystemMetricList({ items, className, ...props }, ref) {
    validateSystemMetricItems(items);
    return (
      <dl {...props} ref={ref} className={joinClasses('arise-system-metric-list', className)}>
        {items.map(item => (
          <div key={item.id}>
            <dt>{item.label}</dt>
            <dd>{systemMetricLabel(item)}</dd>
            {item.kind === 'progress' && (
              <dd className="arise-system-metric-list__meter">
                <TerminalProgress effects="off" aria-label={item.label} value={item.value} max={100} className="arise-system-metric-list__progress" />
              </dd>
            )}
          </div>
        ))}
      </dl>
    );
  },
);
SystemMetricList.displayName = 'SystemMetricList';


export interface SystemQuestPanelProps extends Omit<SystemPanelProps, 'children' | 'footer' | 'status'> {
  /** Objective tasks in supplied order; the status and progress are derived. */
  items: readonly SystemObjectiveItem[];
}

/** Read-only quest summary composing the existing panel, progress and objective list. */
export const SystemQuestPanel = React.forwardRef<HTMLElement, SystemQuestPanelProps>(
  function SystemQuestPanel({ items, className, ...props }, ref) {
    const { total, completed, remaining, percent, state } = summarizeSystemQuest(items);
    const stateLabel = state === 'empty' ? 'No objectives' : getSystemObjectiveLabel(state);

    return <SystemPanel
      {...props}
      ref={ref}
      className={joinClasses('arise-system-quest', className)}
      status={<span className="arise-system-quest__state" data-state={state}>{stateLabel}</span>}
      footer={total > 0 ? <span>{remaining} {remaining === 1 ? 'task' : 'tasks'} remaining</span> : undefined}
    >
      {total > 0 ? <>
        <div className="arise-system-quest__summary">
          <span>Objective progress</span>
          <strong>{completed} / {total} tasks complete</strong>
        </div>
        <TerminalProgress effects="off" max={100} value={percent}
          aria-label="Objective completion"
          getValueLabel={() => `${completed} of ${total} tasks complete`}
          className="arise-system-quest__progress" />
        <SystemObjectiveList aria-label="Objective tasks" items={items} />
      </> : <p>No objectives to track.</p>}
    </SystemPanel>;
  },
);
SystemQuestPanel.displayName = 'SystemQuestPanel';


export interface SystemInventoryProps extends Omit<React.ComponentPropsWithoutRef<'div'>, 'children' | 'role'> {
  label: string;
  items: readonly SystemInventoryItem[];
  selectedId: string | null;
  onSelectionChange: (id: string) => void;
  /** Optional native radio group name for form participation. Defaults to a unique per-instance name. */
  name?: string;
}

/** Controlled item inspection using native radio semantics, not game-state authority.
 * Native radios participate in an ancestor form under their group name if one is present.
 */
export const SystemInventory = React.forwardRef<HTMLDivElement, SystemInventoryProps>(
  function SystemInventory({ label, items, selectedId, onSelectionChange, name, className, ...props }, ref) {
    const id = React.useId();
    const selected = selectSystemInventoryItem(label, items, selectedId);
    if (typeof onSelectionChange !== 'function') throw new TypeError('Inventory selection callback required');
    if (name !== undefined && (typeof name !== 'string' || !name.trim())) throw new RangeError('Inventory name must be nonblank');
    const groupName = name ?? id + '-selection';
    const detailId = id + '-detail';
    const headingId = id + '-heading';
    return <div {...props} ref={ref} className={joinClasses('arise-system-inventory', className)}>
      <fieldset className="arise-system-inventory__group">
        <legend className="arise-system-inventory__label">{label}</legend>
        {items.length > 0 ? <div className="arise-system-inventory__grid">
          {items.map(item => <label key={item.id} className="arise-system-inventory__tile"
            data-state={item.id === selectedId ? 'checked' : 'unchecked'}>
            <input className="arise-system-inventory__radio" type="radio" name={groupName}
              value={item.id} data-item-id={item.id} checked={item.id === selectedId} aria-controls={detailId}
              onChange={event => { if (event.currentTarget.checked) onSelectionChange(item.id); }} />
            <span>{systemInventoryItemText(item)}</span>
            {item.id === selectedId && <span aria-hidden="true" className="arise-system-inventory__selected">Selected</span>}
          </label>)}
        </div> : <p>No items provided.</p>}
      </fieldset>
      {items.length > 0 && <section id={detailId} aria-labelledby={headingId} className="arise-system-inventory__detail">
          <p id={headingId}>Item details</p>
          {selected ? <>
            <strong>{systemInventoryItemText(selected)}</strong>
            <p>{selected.description}</p>
          </> : <p>Select an item to view details.</p>}
        </section>}
    </div>;
  },
);
SystemInventory.displayName = 'SystemInventory';
