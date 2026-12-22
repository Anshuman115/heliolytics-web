'use client';

import { DotDigits, dotSizeForFont } from '@shared/components/dots/dot-digits';
import { useDemoState } from '@shared/lib/store';

export type PhoneNumberProps = {
  /** The formatted numeral, for example "62", "7:48" or "58.2". */
  value: string;
  /** Pixel font size of the plain numeral; dot digits are sized to match it. */
  fontSize: number;
  /** Spoken label for the dot digits, for example "Readiness 62". */
  label: string;
  /** Classes for the plain numeral (its text size and colour tokens). */
  className?: string;
};

/**
 * A numeral on a phone screen. It follows the visit's Number style setting:
 * plain text, or the app's dot digits when Settings → Appearance is Dots.
 * Use it for every hero and stat numeral on the phone so the setting reaches all screens.
 */
export function PhoneNumber({ value, fontSize, label, className }: PhoneNumberProps) {
  const numberStyle = useDemoState((state) => state.numberStyle);
  if (numberStyle === 'dots') {
    return <DotDigits value={value} dotSize={dotSizeForFont(fontSize)} label={label} />;
  }
  return <span className={className}>{value}</span>;
}
