"use client";

/**
 * Features With Panel by ScrollX UI (MIT + Commons Clause), https://21st.dev/@scrollxui/components/features-with-panel (21st id 29767).
 * Commons Clause: usable as part of this website only; do not sell or redistribute the component on its own.
 *
 * Adapted for the homepage app section: the sticky media panel holds the one
 * live phone instead of swapping images, and the items are the phone-section
 * feature descriptions, which select and highlight inside that phone.
 */

import type { ReactNode } from "react";
import { cn } from "@shared/lib/utils";

export type FeaturesWithPanelProps = {
  /** The section's heading block, e.g. the app title and its intro line. */
  head: ReactNode;
  /** The feature descriptions: the left column, a horizontal selector on small screens. */
  items: ReactNode;
  /** The one panel the items explain: the phone, sticky on wide screens. */
  panel: ReactNode;
  id?: string;
  /** The id of the heading the section is labelled by. */
  labelledBy?: string;
  /** The phone screen the descriptions currently show, for end-to-end checks. */
  screen?: string;
  className?: string;
};

export default function FeaturesWithPanel({
  head,
  items,
  panel,
  id,
  labelledBy,
  screen,
  className,
}: FeaturesWithPanelProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      data-phone-feature-screen={screen}
      className={cn("relative", className)}
    >
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start lg:gap-16">
        <div className="min-w-0">
          {head}
          {items}
        </div>
        <div className="min-w-0 lg:sticky lg:top-24">{panel}</div>
      </div>
    </section>
  );
}
