import { Paperclip, SendHorizontal } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Dot, type DotKind } from '@/components/dots/dot';
import { ScreenBody, ScreenHeader, ScreenScroll } from './chrome';
import { DisabledReason, SEGMENT_ITEM, SEGMENT_TRACK } from './controls';

/** The 30 sample dots the app draws above its legend. */
const SAMPLE: readonly DotKind[] = [
  'fair', 'good', 'fair', 'good', 'good', 'fair', 'fair', 'good', 'good', 'good',
  'fair', 'low', 'fair', 'good', 'good', 'good', 'good', 'fair', 'good', 'good',
  'fair', 'fair', 'good', 'good', 'fair', 'fair', 'good', 'fair', 'good', 'today',
];

const LEGEND: readonly { kind: DotKind; label: string; sub: string }[] = [
  { kind: 'good', label: 'Good', sub: 'Recovered' },
  { kind: 'fair', label: 'Fair', sub: 'Steady' },
  { kind: 'low', label: 'Low', sub: 'Needs rest' },
  { kind: 'today', label: 'Today', sub: 'Still counting' },
  { kind: 'pending', label: 'Pending', sub: 'Scoring soon' },
  { kind: 'empty', label: 'Empty', sub: 'No data' },
];

/** The six questions the app bundles; only the first has answer text. */
const FAQ: readonly { question: string; answer: string | null }[] = [
  {
    question: 'Why is today a ring?',
    answer:
      'A ring means fair: a steady day. Filled is good, pale is low. Today glows until sleep is scored.',
  },
  { question: 'What does recovery mean?', answer: null },
  { question: 'Why is my sleep score low?', answer: null },
  { question: 'How does the strap sync?', answer: null },
  { question: "Does it need my phone's GPS?", answer: null },
  { question: 'Where is my data kept?', answer: null },
];

const FEEDBACK_REASON = 'Sending feedback works in the installed app. The website sends nothing.';

/** You & settings › Help: Read the dots, the FAQ and the feedback form's installed-app note. */
export function HelpScreen({ onBack }: { onBack: (() => void) | null }) {
  return (
    <ScreenBody>
      <ScreenHeader title="Help" onBack={onBack} />
      <ScreenScroll>
        <div className="flex flex-col gap-1 pt-1.5">
          <p
            className="truncate font-bold text-ink"
            style={{ fontSize: 'var(--fs-display-xs)', letterSpacing: '-1.6px', lineHeight: 1 }}
          >
            Read the dots
          </p>
          <p className="truncate text-label leading-[17px] text-mut">One dot a day. Thirty days.</p>
        </div>

        <section aria-label="Read the dots" className="flex flex-col gap-3 rounded-card bg-card px-5 py-[18px]">
          <div aria-hidden className="flex flex-wrap gap-2">
            {SAMPLE.map((kind, index) => (
              <Dot key={index} kind={kind} size={20} />
            ))}
          </div>
          <ul className="flex flex-col">
            {LEGEND.map(({ kind, label, sub }, index) => (
              <li
                key={label}
                className={`flex items-center gap-3 px-1 py-[9px] ${index === 0 ? '' : 'border-t border-line'}`}
              >
                <span className="flex w-7 shrink-0 justify-start">
                  <Dot kind={kind} size={20} />
                </span>
                <span className="text-body-lg leading-[19px] text-ink">{label}</span>
                <span className="ml-auto text-label leading-[17px] text-mut">{sub}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="FAQ" className="flex flex-col rounded-card bg-card px-5 py-1">
          <Accordion type="single" collapsible>
            {FAQ.map(({ question, answer }, index) => (
              <AccordionItem key={question} value={`q${index}`} className="border-line">
                <AccordionTrigger className="py-3 text-body-lg leading-[19px] font-normal text-ink hover:no-underline">
                  {question}
                </AccordionTrigger>
                <AccordionContent className="pb-3">
                  <p className="text-sm leading-[18px] text-mut">{answer ?? 'Not written yet.'}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        <section aria-label="Feedback" className="flex flex-col gap-3 rounded-card bg-card px-5 py-[18px]">
          <div className="flex items-center justify-between">
            <span className="text-caption leading-[14px] font-medium tracking-caps text-mut uppercase">Feedback</span>
            <span className="inline-flex items-center gap-1 text-caption leading-[14px] text-mut">
              <Paperclip aria-hidden className="size-3" />
              installed app
            </span>
          </div>

          <DisabledReason id="feedback-kind" reason={FEEDBACK_REASON}>
            <ToggleGroup type="single" value="bug" disabled aria-label="Feedback kind" className={SEGMENT_TRACK}>
              <ToggleGroupItem value="bug" className={SEGMENT_ITEM}>
                Bug
              </ToggleGroupItem>
              <ToggleGroupItem value="idea" className={SEGMENT_ITEM}>
                Idea
              </ToggleGroupItem>
              <ToggleGroupItem value="hello" className={SEGMENT_ITEM}>
                Hello
              </ToggleGroupItem>
            </ToggleGroup>
          </DisabledReason>

          <div className="flex h-[96px] items-start rounded-xl bg-well px-3.5 py-3.5">
            <p className="text-body-lg leading-[22px] text-mut">A bug, an idea or hello</p>
          </div>

          <div className="flex items-center gap-3">
            <SendHorizontal aria-hidden className="size-5 shrink-0 text-acx" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-body-lg leading-[19px] font-bold text-ink">Attach app log</span>
              <span className="truncate text-sm leading-[15px] text-mut">No health data inside</span>
            </span>
            <DisabledReason id="attach-log" reason={FEEDBACK_REASON}>
              <Switch aria-label="Attach app log" disabled />
            </DisabledReason>
          </div>

          <p className="text-sm leading-[15px] text-mut">
            Sending feedback works in the installed app. The website sends nothing.
          </p>
        </section>
      </ScreenScroll>
    </ScreenBody>
  );
}
