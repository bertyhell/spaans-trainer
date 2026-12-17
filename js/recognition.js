/* Spraakherkenning: zelf iets zeggen in plaats van typen.
 *
 * Werkt in Chrome (ook op Android) en in Safari vanaf iOS 14.5. Chrome stuurt
 * het geluid naar een server van Google om het te herkennen — daarom staat
 * "Spreken" bij de soorten oefeningen standaard uit en vink je het zelf aan.
 * Zonder ondersteuning of zonder toestemming verdwijnen de spreekoefeningen gewoon. */

import { micOn, micOff } from './voice/index.js';

const Recognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition ?? null;

/** Kan deze browser luisteren? */
export const supported = () => Boolean(Recognition);

/**
 * Luistert één keer naar Spaans.
 * @returns {{done: Promise<string[]>, stop(): void}} de herkende zinnen, beste
 *          eerst. Bij een fout wordt `done` verworpen met de foutcode van de
 *          browser ('not-allowed', 'no-speech', 'network', …).
 */
export function listen({ lang = 'es-ES', alternatives = 5 } = {}) {
  const rec = new Recognition();
  // Zolang de herkenner luistert, zegt de app niets (js/voice/index.js).
  micOn();
  let open = true;
  const close = () => { if (open) { open = false; micOff(); } };
  rec.lang = lang;
  rec.interimResults = false;
  rec.maxAlternatives = alternatives;
  rec.continuous = false;

  const done = new Promise((resolve, reject) => {
    let heard = [];
    rec.onresult = e => {
      const result = e.results[0];
      heard = Array.from({ length: result.length }, (_, i) => result[i].transcript.trim()).filter(Boolean);
    };
    rec.onerror = e => reject(e.error ?? 'error');
    rec.onend = () => (heard.length ? resolve(heard) : reject('no-speech'));
  });
  done.finally(close).catch(() => {});
  try { rec.start(); } catch { /* al bezig: onend volgt vanzelf */ }
  return { done, stop: () => { close(); try { rec.stop(); } catch { /* al gestopt */ } } };
}

/** Een foutcode in mensentaal. */
export function errorText(code) {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Geen toegang tot de microfoon. Sta hem toe in je browser, of zet de spreekoefeningen uit.';
    case 'no-speech':
      return 'Ik hoorde niets. Tik op de microfoon en probeer opnieuw.';
    case 'network':
      return 'Geen verbinding: herkennen lukt enkel online.';
    case 'audio-capture':
      return 'Geen microfoon gevonden.';
    default:
      return 'Dat lukte niet. Probeer opnieuw.';
  }
}
