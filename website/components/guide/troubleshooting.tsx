import { TROUBLESHOOTING } from '@/lib/guide/content';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

/**
 * Every item starts open so the full text is present and readable in the
 * exported HTML without JavaScript.
 */
export function Troubleshooting() {
  return (
    <Accordion
      type="multiple"
      defaultValue={TROUBLESHOOTING.map((item) => item.id)}
      className="rounded-card border border-line bg-card px-4"
    >
      {TROUBLESHOOTING.map((item) => (
        <AccordionItem key={item.id} value={item.id}>
          <AccordionTrigger className="text-body-lg text-ink">{item.title}</AccordionTrigger>
          <AccordionContent className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              {item.messages.map((message) => (
                <code key={message} className="block break-words font-mono text-label text-mut">
                  {message}
                </code>
              ))}
            </div>
            <p className="text-body text-mut">{item.fix}</p>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
