'use client';

import {
  Archive,
  Check,
  Database,
  Download,
  Info,
  KeyRound,
  RefreshCw,
  Sparkles,
  UserRound,
} from 'lucide-react';

import {
  Card,
  Caption,
  Dots,
  Field,
  Hero,
  LayoutScreen,
  Meter,
  Pill,
  Row,
  ScreenButton,
  SectionHead,
  Segments,
  SwitchRow,
  type LayoutScreenDef,
} from './parts';

type Props = { onBack: (() => void) | null };

function Backup({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Backup"
      onBack={onBack}
      footer={
        <div className="flex flex-col gap-2">
          <ScreenButton label="Back up now" icon={Download} />
          <ScreenButton label="Restore" icon={RefreshCw} kind="secondary" />
        </div>
      }
    >
      <Hero word="On" chip="ready to save" sub="Saved to Documents/Heliolytics" fontSize={96} />

      <Card>
        <SwitchRow icon={Archive} label="Daily backup" sub="While charging" checked />
        <Row label="Folder" value="Documents/Heliolytics" divider trailing={<Pill>Change</Pill>} />
      </Card>

      <SectionHead>Last 30 days</SectionHead>
      <div className="px-1">
        <Dots filled={26} total={30} />
      </div>
      <div className="flex justify-between px-1">
        <span className="text-caption text-mut">Saved 26</span>
        <span className="text-caption text-mut">Missed 4</span>
      </div>
    </LayoutScreen>
  );
}

function DataExport({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Data export"
      onBack={onBack}
      footer={<ScreenButton label="Export" icon={Download} />}
    >
      <Hero word="30" chip="days" sub="1 Nov – 30 Nov" numeric fontSize={96} />

      <Card>
        <Caption>Range</Caption>
        <Segments
          items={['7 d', '14 d', '30 d', '90 d', '1 y', 'All']}
          value="30 d"
          label="Range"
        />
      </Card>

      <Card>
        <Caption>Included</Caption>
        <Row icon={Database} label="CSV · zip" sub="Sleep, heart, stress, activity" />
        <p className="text-sm text-mut">5 tables · 6.2 MB</p>
      </Card>

      <p className="px-1 text-sm text-mut">Export needs the cloud.</p>
    </LayoutScreen>
  );
}

function DataDump({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Data dump"
      onBack={onBack}
      footer={<ScreenButton label="Start dump" icon={Download} />}
    >
      <div className="flex flex-col gap-1.5 px-1 pt-1.5">
        <Caption>Data dump</Caption>
        <p className="text-h1 font-bold leading-tight text-ink">Save a data dump</p>
        <p className="text-label text-mut">A private copy of everything the strap holds.</p>
      </div>

      <Card>
        <Caption>What it keeps</Caption>
        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col rounded-tile bg-well px-2 py-2">
            <span className="text-value font-bold text-ink">All</span>
            <span className="text-caption text-mut">history</span>
          </div>
          <div className="flex flex-col rounded-tile bg-well px-2 py-2">
            <span className="text-value font-bold text-ink">Phone</span>
            <span className="text-caption text-mut">only</span>
          </div>
          <div className="flex flex-col rounded-tile bg-well px-2 py-2">
            <span className="text-value font-bold text-ink">0</span>
            <span className="text-caption text-mut">uploads</span>
          </div>
        </div>
        <p className="text-sm text-mut">It never uploads and never moves your sync.</p>
      </Card>
    </LayoutScreen>
  );
}

function AuthKey({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Auth key"
      onBack={onBack}
      footer={<ScreenButton label="Save" icon={Check} />}
    >
      <Field label="Amazfit auth key" value="a3f19c2d4b7e80516f2a9d3c8b5e4170" unit="32 hex characters" />

      <Card>
        <Row icon={KeyRound} label="Stored on this device" />
        <Row icon={Info} label="Replaces the old key when saved" divider />
      </Card>

      <p className="px-1 text-sm text-mut">Hex only: 0-9, a-f.</p>
    </LayoutScreen>
  );
}

function Updates({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Updates"
      onBack={onBack}
      footer={<ScreenButton label="Check now" icon={RefreshCw} kind="secondary" />}
    >
      <Hero word="v1.0.2" chip="Up to date" sub="Checked 2h ago" fontSize={62} />

      <Card>
        <div className="flex items-center gap-2">
          <Sparkles aria-hidden className="size-4 text-acx" />
          <Caption>What&apos;s new</Caption>
        </div>
        <Row label="Better sleep detection" />
        <Row label="Faster sync" divider />
        <p className="text-sm text-mut">Verified · signed by Heliolytics</p>
      </Card>

      <Card>
        <SwitchRow label="Check every day" sub="Tells you about new versions" checked />
        <div className="border-t border-line">
          <Row label="All releases" sub="Release page" chevron />
        </div>
      </Card>
    </LayoutScreen>
  );
}

function ProfileEdit({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Profile edit"
      onBack={onBack}
      footer={<ScreenButton label="Save" icon={Check} />}
    >
      <div className="flex items-center gap-3 px-1">
        <div className="min-w-0 flex-1">
          <Caption>Profile</Caption>
          <p className="text-h1 font-bold leading-none text-ink">About you</p>
        </div>
        <span className="flex size-13 shrink-0 items-center justify-center rounded-full bg-ac text-value font-bold text-onac">
          AT
        </span>
      </div>

      <p className="px-1 text-sm text-mut">all optional</p>

      <Field label="Name" value="Anshuman" />
      <Field label="Birth date" value="1991-04-12" />
      <Field label="Sex for load" value="Male" />

      <div className="flex gap-3">
        <div className="flex-1">
          <Field label="Height" value="178" unit="cm" />
        </div>
        <div className="flex-1">
          <Field label="Weight" value="74" unit="kg" />
        </div>
      </div>

      <Card>
        <Row icon={UserRound} label="Profile extras" chevron />
      </Card>
    </LayoutScreen>
  );
}

function ProfileExtras({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Profile extras"
      onBack={onBack}
      footer={<ScreenButton label="Save" icon={Check} />}
    >
      <Hero word="Mid" chip="saved" sub="Usual activity · mid aerobic" fontSize={62} />

      <Card>
        <Caption>Usual activity</Caption>
        <Segments items={['None', 'Light', 'Low', 'Mid', 'High']} value="Mid" label="Usual activity" />
      </Card>

      <Card>
        <SwitchRow label="Beta-blockers" sub="Zones adjust" checked={false} />
        <div className="border-t border-line">
          <SwitchRow label="Pregnant" sub="Pauses VO2 max" checked={false} />
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <Caption>Sleep need</Caption>
          <span className="text-caption text-mut">Your choice</span>
        </div>
        <div className="flex items-end justify-between">
          <span className="text-h2 font-bold text-ink">8h 00m</span>
          <span className="text-caption text-mut">Default for adults</span>
        </div>
        <Meter value={66} />
        <Row label="Use default" value="7h 45m" chevron />
      </Card>
    </LayoutScreen>
  );
}

export const dataScreens: LayoutScreenDef[] = [
  { id: 'backup', component: Backup },
  { id: 'data-export', component: DataExport },
  { id: 'data-dump', component: DataDump },
  { id: 'auth-key', component: AuthKey },
  { id: 'updates', component: Updates },
  { id: 'profile-edit', component: ProfileEdit },
  { id: 'profile-extras', component: ProfileExtras },
];
