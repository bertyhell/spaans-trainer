/* "Ik kan nu niet luisteren": de luisteroefeningen een kwartier overslaan.
 * Bewaard over herladen heen, maar niet in de voortgang. */
const PAUSE_KEY = 'vamos.listenPausedUntil';
export const LISTEN_PAUSE_MINUTES = 15;

export function pauseListening(minutes = LISTEN_PAUSE_MINUTES) {
  try { localStorage.setItem(PAUSE_KEY, String(Date.now() + minutes * 60_000)); } catch { /* privévenster */ }
}

export function listeningPaused() {
  try { return Number(localStorage.getItem(PAUSE_KEY) || 0) > Date.now(); } catch { return false; }
}

