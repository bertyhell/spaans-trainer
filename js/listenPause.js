/* "Ik kan nu niet luisteren" / "Ik kan nu niet spreken": die oefeningen een
 * kwartier overslaan, ook in volgende lessen. Bewaard over herladen heen,
 * maar niet in de voortgang. */
const LISTEN_KEY = 'vamos.listenPausedUntil';
const SPEAK_KEY = 'vamos.speakPausedUntil';
export const LISTEN_PAUSE_MINUTES = 15;
export const SPEAK_PAUSE_MINUTES = 15;

function pause(key, minutes) {
  try { localStorage.setItem(key, String(Date.now() + minutes * 60_000)); } catch { /* privévenster */ }
}

function paused(key) {
  try { return Number(localStorage.getItem(key) || 0) > Date.now(); } catch { return false; }
}

export const pauseListening = (minutes = LISTEN_PAUSE_MINUTES) => pause(LISTEN_KEY, minutes);
export const listeningPaused = () => paused(LISTEN_KEY);
export const pauseSpeaking = (minutes = SPEAK_PAUSE_MINUTES) => pause(SPEAK_KEY, minutes);
export const speakingPaused = () => paused(SPEAK_KEY);
