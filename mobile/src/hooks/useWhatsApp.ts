import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { brand } from '../data/content';
import * as api from '../lib/api';

let cached: string | null = null;

/** WhatsApp number from the admin panel (whatsapp_credentials), falling back to the brand number. */
export function useWhatsApp() {
  const [number, setNumber] = useState<string>(cached ?? brand.whatsapp.number);
  useEffect(() => {
    if (cached) return;
    api.getWhatsAppNumber().then((n) => {
      if (n) {
        const digits = n.replace(/\D/g, '');
        cached = digits.length === 10 ? `91${digits}` : digits;
        setNumber(cached);
      }
    }).catch(() => undefined);
  }, []);
  const open = (message = 'Hi Right Human, I want to start a business. Please share details.') =>
    Linking.openURL(`https://wa.me/${number}?text=${encodeURIComponent(message)}`);
  return { number, open };
}
