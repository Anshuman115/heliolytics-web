import { Dot, type DotKind } from '@shared/components/dots/dot';

const KINDS: DotKind[] = ['good', 'fair', 'low', 'empty', 'pending', 'today'];

export default function Page() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-h2 font-bold">Heliolytics dashboard</h1>
      <div className="flex gap-3">
        {KINDS.map((kind) => (
          <Dot key={kind} kind={kind} />
        ))}
      </div>
    </main>
  );
}
