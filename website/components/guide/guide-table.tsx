import type { StepBlock } from '@/lib/guide/content';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export function GuideTable({ caption, head, rows, mono }: Extract<StepBlock, { kind: 'table' }>) {
  return (
    <div className="rounded-card border border-line bg-card">
      <Table>
        <TableCaption className="sr-only">{caption}</TableCaption>
        <TableHeader>
          <TableRow>
            {head.map((title) => (
              <TableHead key={title}>{title}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.name}>
              <TableCell
                className={`w-2/5 whitespace-normal align-top text-ink ${mono ? 'font-mono text-label' : 'text-body'}`}
              >
                {row.name}
              </TableCell>
              <TableCell className="whitespace-normal align-top text-body text-mut">{row.text}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
