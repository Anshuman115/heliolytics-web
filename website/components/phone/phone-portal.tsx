'use client';

import { createContext, useContext } from 'react';

/** The phone screen element, so sheets mount inside the phone instead of over the page. */
export const PhonePortalContext = createContext<HTMLElement | null>(null);

export function usePhonePortal(): HTMLElement | null {
  return useContext(PhonePortalContext);
}
