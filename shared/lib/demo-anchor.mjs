const IST_OFFSET_MS = 330 * 60 * 1000;

/** The demo data's last day: DEMO_ANCHOR if set, else today in IST. */
export function demoAnchor() {
  const override = process.env.DEMO_ANCHOR;
  if (override) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(override)) {
      throw new Error(`DEMO_ANCHOR must be YYYY-MM-DD, got "${override}"`);
    }
    return override;
  }
  return new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);
}
