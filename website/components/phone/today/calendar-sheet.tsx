'use client';

import { Dot } from '@shared/components/dots/dot';
import { Calendar, CalendarDayButton as BaseDayButton } from '@/components/ui/calendar';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import type { DemoDataset } from '@shared/lib/demo';
import { dayToLocalDate, localDateToDay } from '@shared/lib/demo';
import { dayAt } from '@shared/lib/dashboard/days';
import { usePhonePortal } from '../phone-portal';

export type CalendarSheetProps = {
  dataset: DemoDataset;
  open: boolean;
  /** The day the phone shows; the sheet opens on its month. */
  day: string;
  /** The first and latest recorded days; other days cannot be chosen. */
  first: string;
  latest: string;
  onSelect: (date: string) => void;
  onClose: () => void;
};

type DayButtonProps = React.ComponentProps<typeof BaseDayButton>;

/** The app's calendar cell: the day number with its readiness dot under it. */
function CalendarDay({ dataset, children, ...props }: DayButtonProps & { dataset: DemoDataset }) {
  const date = localDateToDay(props.day.date);
  const readiness = dayAt(dataset.days, date)?.readiness;
  const kind = readiness?.band ?? (readiness?.status === 'pending' ? 'pending' : 'empty');
  return (
    <BaseDayButton {...props} className={`${props.className ?? ''} gap-0`}>
      {children}
      <Dot kind={kind} size={6} />
    </BaseDayButton>
  );
}

/** The month sheet: a day grid over the screen beneath, inside the phone. */
export function CalendarSheet({ dataset, open, day, first, latest, onSelect, onClose }: CalendarSheetProps) {
  const portal = usePhonePortal();

  return (
    <Sheet open={open} onOpenChange={(next) => (!next ? onClose() : undefined)}>
      <SheetContent
        side="bottom"
        container={portal}
        className="rounded-t-card border-line bg-card px-4 pt-4 pb-3"
      >
        <SheetHeader className="gap-0.5 p-0">
          <SheetTitle className="text-title font-bold text-ink">Choose a day</SheetTitle>
          <SheetDescription className="text-caption text-mut">
            Days after the latest day are disabled.
          </SheetDescription>
        </SheetHeader>

        <Calendar
          mode="single"
          selected={dayToLocalDate(day)}
          defaultMonth={dayToLocalDate(day)}
          startMonth={dayToLocalDate(first)}
          endMonth={dayToLocalDate(latest)}
          disabled={{ before: dayToLocalDate(first), after: dayToLocalDate(latest) }}
          onSelect={(date) => {
            if (!date) return;
            onSelect(localDateToDay(date));
            onClose();
          }}
          className="w-full bg-transparent p-0 [--cell-size:--spacing(9)]"
          components={{
            DayButton: (props) => <CalendarDay dataset={dataset} {...props} />,
          }}
        />

        <button
          type="button"
          onClick={onClose}
          className="mt-1 self-center rounded-pill bg-well px-4 py-1.5 text-caption font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-ac"
        >
          Done
        </button>
      </SheetContent>
    </Sheet>
  );
}
