/**
 * Calendar Showcase
 */

import { Calendar } from '@/ui/handlers/calendar';
import type { DateRange } from 'react-day-picker';
import { useState } from 'react';
import { ShowcaseTemplate } from '../_components';

const CALENDAR_TYPES = ['default', 'range'];

export function CalendarShowcase() {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [range, setRange] = useState<DateRange>();

  return (
    <ShowcaseTemplate
      componentName="Calendar"
      availableTypes={CALENDAR_TYPES}
      defaultType="default"
      columns={3}
      renderComponent={({ version, type, variant, effects }) =>
        type === 'range' ? (
          <Calendar
            key="range"
            version={version}
            variant={variant}
            effects={effects}
            mode="range"
            selected={range}
            onSelect={setRange}
          />
        ) : (
          <Calendar
            key="single"
            version={version}
            variant={variant}
            effects={effects}
            mode="single"
            selected={date}
            onSelect={setDate}
          />
        )
      }
    />
  );
}

export default CalendarShowcase;
