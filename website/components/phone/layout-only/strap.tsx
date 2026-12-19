'use client';

import {
  Archive,
  AudioWaveform,
  Bell,
  Check,
  Database,
  FlaskConical,
  RefreshCw,
  ScrollText,
  SlidersHorizontal,
  Trash2,
  Upload,
  Vibrate,
} from 'lucide-react';

import { Input } from '@/components/ui/input';

import { batteryView, wearView } from '@/lib/views';
import { demoActions, useDemoDataset, useDemoState } from '@/lib/store';

import {
  Caption,
  Card,
  Dot,
  Dots,
  Hero,
  Hint,
  IconAction,
  LayoutScreen,
  Pill,
  Row,
  ScreenButton,
  Segments,
  SwitchRow,
  type LayoutScreenDef,
} from './parts';

type Props = { onBack: (() => void) | null };

const APPS: ReadonlyArray<readonly [string, boolean]> = [
  ['WhatsApp', true],
  ['Messages', true],
  ['Gmail', false],
  ['Slack', false],
  ['Calendar', false],
  ['Phone', false],
];

function BandAlerts({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Band alerts"
      onBack={onBack}
      action={<IconAction icon={SlidersHorizontal} label="Alert options" />}
    >
      <Hero word="Live" chip="listening" sub="Ready, listening, 2 apps and calls" fontSize={96} />

      <Card>
        <SwitchRow icon={Bell} label="Band alerts" sub="Master switch" checked />
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <Caption>Setup</Caption>
          <span className="text-caption text-mut">4 / 4</span>
        </div>
        <Row label="Notification access" value="Granted" />
        <Row label="Phone permission" value="Granted" divider />
        <Row label="Notification permission" value="Granted" divider />
        <Row label="Calls only selected" value="2 apps" divider />
      </Card>

      <Card>
        <Caption>Forwarding</Caption>
        <SwitchRow label="Forward calls" sub="Two buzzes" checked />
        <Row
          label="Call pattern"
          value="Two buzzes"
          divider
          onPress={() => demoActions.phonePush({ id: 'band-alert-call-pattern' })}
        />
        <Row
          label="Allowed apps"
          value="2 selected"
          divider
          onPress={() => demoActions.phonePush({ id: 'band-alert-apps' })}
        />
      </Card>
    </LayoutScreen>
  );
}

function AllowedApps({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Allowed apps"
      onBack={onBack}
      action={<IconAction icon={SlidersHorizontal} label="Alert options" />}
    >
      <Hero word="2" chip="/ 8 apps" sub="WhatsApp, Messages" numeric fontSize={96} />

      <div className="flex items-center justify-between px-1">
        <Caption>Suggested</Caption>
        <span className="text-caption text-mut">2/8</span>
      </div>

      <Card>
        {APPS.map(([name, selected], index) => (
          <Row
            key={name}
            label={name}
            sub={selected ? 'Can buzz the strap' : 'Not allowed'}
            divider={index > 0}
            trailing={
              <span className="flex items-center gap-2">
                {selected ? (
                  <Check aria-hidden className="size-4 text-acx" />
                ) : (
                  <span className="size-4 rounded-xs border border-line" aria-hidden />
                )}
                <button
                  type="button"
                  data-phone-entry=""
                  aria-label={`${name} buzz pattern`}
                  onClick={() => demoActions.phonePush({ id: 'band-alert-app-pattern' })}
                  className="flex size-6 items-center justify-center rounded-pill text-mut outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ac"
                >
                  <AudioWaveform aria-hidden className="size-3.5" />
                </button>
              </span>
            }
          />
        ))}
      </Card>

      <p className="px-1 text-sm text-mut">Only chosen apps can buzz.</p>
    </LayoutScreen>
  );
}

function Pattern({
  onBack,
  title,
  word,
  chip,
  sub,
  pairs,
}: Props & {
  title: string;
  word: string;
  chip: string;
  sub: string;
  pairs: ReadonlyArray<readonly [string, string]>;
}) {
  return (
    <LayoutScreen
      title={title}
      onBack={onBack}
      footer={
        <div className="flex flex-col gap-2">
          <ScreenButton label="Save" icon={Check} />
          <div className="flex gap-2">
            <ScreenButton label="Test now" icon={Vibrate} kind="secondary" />
            <ScreenButton label="Reset" icon={RefreshCw} kind="secondary" />
          </div>
        </div>
      }
    >
      <Hero word={word} chip={chip} sub={sub} numeric fontSize={72} />

      <Card>
        <div className="flex items-center justify-between">
          <Caption>Buzz timeline</Caption>
          <span className="text-caption text-mut">{sub}</span>
        </div>
        <div className="flex h-10 items-end gap-1" aria-hidden>
          {pairs.map((_, index) => (
            <span key={index} className="flex items-end gap-1">
              <span className="h-8 w-6 rounded-xs bg-ac" />
              <span className="h-4 w-8 rounded-xs bg-well" />
            </span>
          ))}
        </div>
        <div className="flex justify-between text-caption text-mut">
          <span>0</span>
          <span>ms</span>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <Caption>Editable pairs</Caption>
          <span className="text-caption text-mut">10–10000 ms</span>
        </div>
        {pairs.map(([on, off], index) => (
          <div key={index}>
            <Row label="On" value={on} divider={index > 0} />
            <Row label="Off" value={off} />
          </div>
        ))}
      </Card>
    </LayoutScreen>
  );
}

function AppPattern({ onBack }: Props) {
  return (
    <Pattern
      onBack={onBack}
      title="App buzz pattern"
      word="0.9"
      chip="app buzz"
      sub="One pair · 0.9 s total"
      pairs={[
        ['400 ms', '500 ms'],
      ]}
    />
  );
}

function CallPattern({ onBack }: Props) {
  return (
    <Pattern
      onBack={onBack}
      title="Call pattern"
      word="3.1"
      chip="call buzz"
      sub="Two pairs · 3.1 s total"
      pairs={[
        ['600 ms', '900 ms'],
        ['700 ms', '900 ms'],
      ]}
    />
  );
}

function Diagnostics({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Diagnostics"
      onBack={onBack}
      action={<IconAction icon={ScrollText} label="Logs" />}
      footer={<ScreenButton label="Start dump" icon={Database} />}
    >
      <Hero word="3 tools" chip="Ready" sub="Strap linked · ..A3F2" fontSize={62} />

      <Card>
        <Row icon={FlaskConical} label="Find strap" sub="Ready to buzz" value="0x1a" chevron />
        <Row icon={Vibrate} label="Pattern" sub="Ready to send" value="18" divider chevron />
      </Card>

      <Card>
        <Row icon={Database} label="Raw dump" sub="Fetch raw bytes for analysis." value="never" />
        <p className="text-sm text-mut">Saved to device</p>
      </Card>

      <Card>
        <Caption>Session</Caption>
        <Row label="Strap linked" sub="Synced 12m ago · ..A3F2" />
      </Card>
    </LayoutScreen>
  );
}

const LOG_ROWS = [
  ['12:04', 'Sync finished · 16 kinds'],
  ['11:58', 'Strap linked · ..A3F2'],
  ['09:31', 'Upload queued · 3 nights'],
  ['08:02', 'Backup saved · 14.2 MB'],
  ['07:15', 'Night scored · 82'],
] as const;

function Logs({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Logs"
      onBack={onBack}
      action={<IconAction icon={Trash2} label="Clear logs" />}
    >
      <Hero word="1,284" chip="entries" sub="30 Nov · newest first" numeric fontSize={84} />

      <div className="flex items-center justify-between px-1">
        <Caption>Logs</Caption>
        <Pill>Export all</Pill>
      </div>

      <Hint className="w-full">
        <Input disabled aria-label="Search logs" placeholder="Search logs" className="bg-card" />
      </Hint>

      <Segments items={['All', 'Info', 'Warn', 'Error']} value="All" label="Filter" />

      <Card>
        {LOG_ROWS.map(([time, text], index) => (
          <div
            key={time}
            className={
              index > 0
                ? 'flex items-center gap-3 border-t border-line py-2'
                : 'flex items-center gap-3 py-2'
            }
          >
            <span className="shrink-0 font-mono text-caption text-mut">{time}</span>
            <span className="min-w-0 flex-1 truncate text-body text-ink">{text}</span>
          </div>
        ))}
      </Card>

      <p className="px-1 text-sm text-mut">Newest first</p>
    </LayoutScreen>
  );
}

function StrapBattery({ onBack }: Props) {
  const dataset = useDemoDataset();
  const day = useDemoState((state) => state.phone.day);
  const result = batteryView(dataset, day);
  const battery = result.status === 'ok' ? result.value : null;
  const level = battery?.level ?? 84;

  return (
    <LayoutScreen
      title="Strap battery"
      onBack={onBack}
    >
      <Hero
        word={`${level}%`}
        chip="From strap"
        sub={battery?.daysLeft != null ? `~${battery.daysLeft} days left` : undefined}
        numeric
        fontSize={96}
      />

      <Card>
        <div className="flex items-center justify-between">
          <Caption>Last 14 days</Caption>
          <span className="text-caption text-mut">Level at day end</span>
        </div>
        <Dots filled={12} total={14} />
        <Row label="Drain per day" value={`${battery?.drainPerDay ?? 4.6}%/day`} divider />
      </Card>

      <Card>
        <SwitchRow label="Remind at 15%" sub="Strap buzzes when low" checked />
      </Card>

      <p className="px-1 text-sm text-mut">Level reads from the strap.</p>
    </LayoutScreen>
  );
}

function StrapWear({ onBack }: Props) {
  const dataset = useDemoDataset();
  const day = useDemoState((state) => state.phone.day);
  const result = wearView(dataset, day);
  const wear = result.status === 'ok' ? result.value : null;
  const wornMin = wear?.wornMin ?? 20 * 60 + 40;

  return (
    <LayoutScreen
      title="Strap wear"
      onBack={onBack}
    >
      <div className="flex flex-col gap-2 rounded-card bg-card px-3.5 py-3">
        <div className="flex items-center justify-between">
          <span className="text-caption font-medium tracking-caps text-mut uppercase">
            Today
          </span>
          <span className="text-caption font-medium tracking-caps text-mut uppercase">Wear</span>
        </div>
        <p style={{ fontSize: 62 }} className="font-bold leading-none text-ink">
          {wear?.partial ? 'Part day' : 'On wrist'}
        </p>
        <p className="text-label text-mut">
          {Math.floor(wornMin / 60)}h {String(wornMin % 60).padStart(2, '0')}m worn
        </p>
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <Caption>Today</Caption>
          <span className="text-caption text-mut">Off 1h 20m</span>
        </div>
        <div className="flex h-9 items-stretch gap-0.5" aria-hidden>
          {Array.from({ length: 24 }, (_, hour) => (
            <span
              key={hour}
              className={`flex-1 rounded-xs ${hour >= 7 && hour <= 21 ? 'bg-dg' : 'bg-well'}`}
            />
          ))}
        </div>
        <div className="flex justify-between text-caption text-mut">
          <span>00</span>
          <span>06</span>
          <span>12</span>
          <span>18</span>
          <span>23</span>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <Caption>Last 7 days</Caption>
          <span className="text-caption text-mut">Full day = 10h+</span>
        </div>
        <div className="flex justify-between px-1">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((letter, index) => (
            <span key={index} className="flex flex-col items-center gap-1">
              <Dot filled={index < 7} />
              <span className="text-caption text-mut">{letter}</span>
            </span>
          ))}
        </div>
      </Card>

      <Card>
        <SwitchRow label="Off-body reminder" sub="Strap buzzes when removed" checked />
      </Card>
    </LayoutScreen>
  );
}

function UploadQueue({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Upload queue"
      onBack={onBack}
      footer={<ScreenButton label="Upload now" icon={Upload} />}
    >
      <div className="flex flex-col gap-3 rounded-card bg-card px-3.5 py-4">
        <div className="flex items-center justify-between">
          <span className="text-tiny font-bold tracking-caps text-mut uppercase">
            Upload queue
          </span>
          <span className="text-tiny font-bold tracking-caps text-mut uppercase">
            Phone to cloud
          </span>
        </div>
        <div className="flex items-end gap-2.5">
          <span className="text-hero font-bold leading-none text-ink">3</span>
          <div className="flex flex-col text-title font-bold leading-tight text-mut">
            <span>nights</span>
            <span>waiting</span>
          </div>
          <Pill className="mb-2 ml-auto">Wi-Fi only</Pill>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-caption text-mut">Last sent 02:14</span>
          <span className="text-caption text-mut">12.1 MB on phone</span>
        </div>
      </div>

      <Card>
        <Row icon={Archive} label="Fri 27 Nov" sub="Waiting" value="5.3 MB" />
        <Row icon={Archive} label="Thu 26 Nov" value="4.8 MB" divider />
        <Row icon={Archive} label="Wed 25 Nov" value="3.1 MB" divider />
      </Card>

      <Card>
        <SwitchRow label="Wi-Fi only" sub="Saves mobile data" checked />
        <div className="border-t border-line">
          <SwitchRow label="Upload after sync" sub="Sends each night" checked />
        </div>
      </Card>

      <p className="px-1 text-sm text-mut">Safe on phone.</p>
    </LayoutScreen>
  );
}

function ManageStrap({ onBack }: Props) {
  return (
    <LayoutScreen
      title="Manage strap"
      onBack={onBack}
      footer={
        <div className="flex flex-col gap-2">
          <ScreenButton label="Pair another" icon={RefreshCw} kind="secondary" />
          <ScreenButton label="Forget" icon={Trash2} kind="secondary" />
        </div>
      }
    >
      <Card>
        <div className="flex items-center justify-between">
          <Caption>Your strap</Caption>
          <Pill tone="accent">Connected</Pill>
        </div>
        <p className="text-h2 font-bold leading-tight text-ink">Helio strap</p>
        <p className="text-label text-mut">..A3F2 · Synced 12m ago · Battery 84%</p>
      </Card>

      <Card>
        <Row label="Name" value="Helio strap" />
        <Row label="Address" value="..A3F2" divider />
        <Row label="Firmware" value="v2.1.8" divider trailing={<Pill>Check</Pill>} />
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <Caption>Firmware</Caption>
          <span className="text-caption text-mut">Latest</span>
        </div>
        <div className="flex items-center gap-2">
          <Check aria-hidden className="size-4 text-acx" />
          <span className="text-body-lg font-bold text-ink">Up to date</span>
        </div>
        <p className="text-sm text-mut">v2.1.8 · checked 2h ago</p>
      </Card>

      <p className="px-1 text-sm text-mut">Forget keeps your health data.</p>
    </LayoutScreen>
  );
}

function StrapActions({ onBack }: Props) {
  return (
    <LayoutScreen title="Strap actions" onBack={onBack}>
      <Card>
        <Caption>Manage</Caption>
        <p style={{ fontSize: 62 }} className="font-bold leading-none text-ink">Connected</p>
        <p className="text-label text-mut">Synced 12m ago · 84%</p>
      </Card>

      <Card>
        <SwitchRow label="Background link" sub="Stays linked when the app closes." checked />
      </Card>

      <Card>
        <Row label="Disconnect" sub="Pause sync for now" chevron />
        <Row label="Restart strap" sub="Back in about 30 s" divider chevron />
        <Row label="Forget this strap" sub="Removes its key from this phone" divider chevron />
      </Card>

      <p className="px-1 text-center text-xs text-mut">Forget keeps your health data.</p>
    </LayoutScreen>
  );
}

export const strapScreens: LayoutScreenDef[] = [
  { id: 'band-alerts', component: BandAlerts },
  { id: 'band-alert-apps', component: AllowedApps },
  { id: 'band-alert-app-pattern', component: AppPattern },
  { id: 'band-alert-call-pattern', component: CallPattern },
  { id: 'diagnostics', component: Diagnostics },
  { id: 'logs', component: Logs },
  { id: 'strap-battery', component: StrapBattery },
  { id: 'strap-wear', component: StrapWear },
  { id: 'upload-queue', component: UploadQueue },
  { id: 'manage-strap', component: ManageStrap },
  { id: 'strap-actions', component: StrapActions },
];
