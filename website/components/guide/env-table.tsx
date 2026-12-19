import { Fragment } from 'react';
import { ENV_VARS } from '@/lib/guide/content';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export function EnvTable() {
  return (
    <div className="rounded-card border border-line bg-card">
      <Table>
        <TableCaption className="sr-only">Environment variables in deploy/.env</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Variable</TableHead>
            <TableHead>Purpose</TableHead>
            <TableHead className="hidden md:table-cell">Format</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ENV_VARS.map((row) => (
            <TableRow key={row.name}>
              <TableCell className="whitespace-normal break-words align-top font-mono text-label text-ink">
                {row.name.split('_').map((part, index) => (
                  <Fragment key={`${part}-${index}`}>
                    {index > 0 ? '_' : ''}
                    {index > 0 ? <wbr /> : null}
                    {part}
                  </Fragment>
                ))}
              </TableCell>
              <TableCell className="whitespace-normal align-top text-body text-mut">
                {row.purpose}
                <span className="mt-1 block font-mono text-caption text-df md:hidden">
                  {row.format}
                </span>
              </TableCell>
              <TableCell className="hidden whitespace-normal align-top font-mono text-caption text-df md:table-cell">
                {row.format}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
