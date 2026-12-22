'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { demoActions, useDemoDataset, useDemoState, type PhoneTab } from '@shared/lib/store';
import { screenFor } from '@/components/phone/screen-registry';
import {
  FEATURE_DESCRIPTIONS,
  featureForScreen,
  type FeatureDescription,
} from './descriptions';

/** Long enough to tell a pass over the list from a choice, short enough to feel immediate. */
const HOVER_DELAY = 140;

const EMPTY_REGIONS: readonly string[] = [];

export type FeatureActivation = 'hover' | 'now';

/**
 * The contract between the description list and the phone: a description
 * navigates the phone and highlights its regions; the phone's own navigation
 * marks the matching description active. A pending hover is dropped as soon as
 * the screen changes, so a visitor's in-phone navigation is never fought.
 */
export function usePhoneFeatureSync() {
  const phone = useDemoState((state) => state.phone);
  const activeId = useDemoState((state) => state.activeFeature);
  const dataset = useDemoDataset();
  const [highlightId, setHighlightId] = useState<string | null>(null);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phoneRef = useRef(phone);
  /** A target navigated to before the store render landed; stops focus + click pushing twice. */
  const pendingScreen = useRef<string | null>(null);
  const targetDayRef = useRef(dataset.anchor);

  const currentScreen = phone.stack.at(-1)?.id ?? phone.tab;

  // Descriptions open the latest day that has a scored night, so every mapped
  // region has something real to show. After a sync that is today.
  const targetDay = useMemo(() => {
    for (let index = dataset.days.length - 1; index >= 0; index -= 1) {
      const day = dataset.days[index];
      if (day?.readiness.status === 'scored' && day.sleep.main) return day.date;
    }
    return dataset.anchor;
  }, [dataset]);

  useEffect(() => {
    phoneRef.current = phone;
    pendingScreen.current = null;
  }, [phone]);

  useEffect(() => {
    targetDayRef.current = targetDay;
  }, [targetDay]);

  const clearTimer = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const navigate = useCallback((feature: FeatureDescription) => {
    if (pendingScreen.current === feature.screen) return;
    const current = phoneRef.current;
    const screen = screenFor(feature.screen);
    if (screen.root) {
      if (current.tab !== feature.screen || current.stack.length > 0) {
        demoActions.phoneSelectTab(feature.screen as PhoneTab);
        pendingScreen.current = feature.screen;
      }
      return;
    }
    if ((current.stack.at(-1)?.id ?? current.tab) === feature.screen) return;
    demoActions.phoneSelectTab('today');
    demoActions.phonePush({ id: feature.screen, params: { day: targetDayRef.current } });
    pendingScreen.current = feature.screen;
  }, []);

  const activate = useCallback(
    (feature: FeatureDescription, mode: FeatureActivation) => {
      clearTimer();
      const run = () => {
        navigate(feature);
        setHighlightId(feature.id);
      };
      if (mode === 'hover') timer.current = setTimeout(run, HOVER_DELAY);
      else run();
    },
    [clearTimer, navigate],
  );

  const leave = useCallback(() => {
    clearTimer();
    setHighlightId(null);
  }, [clearTimer]);

  useEffect(() => {
    clearTimer();
    const match = featureForScreen(currentScreen);
    demoActions.setActiveFeature(match?.id ?? null);
  }, [currentScreen, clearTimer]);

  useEffect(() => {
    if (highlightId === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setHighlightId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [highlightId]);

  useEffect(() => clearTimer, [clearTimer]);

  // A stale highlight disappears when the phone leaves its screen, without a
  // second effect state write: validity is derived from the screen itself.
  const highlightFeature = useMemo(() => {
    if (highlightId === null) return null;
    const feature = FEATURE_DESCRIPTIONS.find((entry) => entry.id === highlightId) ?? null;
    return feature?.screen === currentScreen ? feature : null;
  }, [highlightId, currentScreen]);

  return {
    currentScreen,
    activeId,
    regions: highlightFeature?.regions ?? EMPTY_REGIONS,
    activate,
    leave,
  };
}
