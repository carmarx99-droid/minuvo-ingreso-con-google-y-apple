import { expect, it } from 'vitest';
import { inAppBrowser, payLink, readChannel } from './origin.ts';

it('reconoce los navegadores de Instagram, Facebook y TikTok, y no los normales', () => {
  expect(inAppBrowser('Mozilla/5.0 (iPhone) AppleWebKit/605 Mobile/15E148 Instagram 300.0')).toBe('Instagram');
  expect(inAppBrowser('Mozilla/5.0 (Linux; Android 14) [FB_IAB/FB4A;FBAV/450]')).toBe('Facebook');
  expect(inAppBrowser('Mozilla/5.0 (iPhone) musical_ly_33.0 BytedanceWebview')).toBe('TikTok');
  expect(inAppBrowser('Mozilla/5.0 (iPhone) AppleWebKit/605 Version/17 Safari/604')).toBeNull();
});
it('solo acepta los canales conocidos', () => {
  expect(['ig', 'tt', 'fb', 'wa', 'ad1', 'ad4', '', null].map(readChannel)).toEqual(['ig', 'tt', 'fb', 'wa', 'ad1', null, null, null]);
});
it('el enlace de pago lleva el correo y el canal sin perder la oferta', () => {
  const url = 'https://pay.hotmart.com/R1?off=abc';
  expect(payLink(url, {})).toBe(url);
  expect(payLink(url, { email: 'ana+1@ejemplo.test', channel: 'ig' })).toBe('https://pay.hotmart.com/R1?off=abc&email=ana%2B1%40ejemplo.test&sck=ig');
  expect(payLink('', { channel: 'ig' })).toBe('');
});
