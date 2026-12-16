// Sound, synthesised on the spot. No audio files ship with the game
// and nothing is fetched: every chime is a short WebAudio envelope.

let sharedContext = null;

function audioContext() {
  if (sharedContext === null) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    try {
      sharedContext = new Factory();
    } catch {
      return null;
    }
  }
  if (sharedContext.state === 'suspended') sharedContext.resume();
  return sharedContext;
}

// One note: an oscillator whose gain decays to silence over `seconds`.
function note(hertz, delay, seconds, wave = 'sine', volume = 0.12) {
  const ac = audioContext();
  if (!ac) return;
  const startAt = ac.currentTime + delay;
  const voice = ac.createOscillator();
  const envelope = ac.createGain();
  voice.type = wave;
  voice.frequency.setValueAtTime(hertz, startAt);
  envelope.gain.setValueAtTime(volume, startAt);
  envelope.gain.exponentialRampToValueAtTime(0.001, startAt + seconds);
  voice.connect(envelope);
  envelope.connect(ac.destination);
  voice.start(startAt);
  voice.stop(startAt + seconds + 0.03);
}

function arpeggio(notes, spacing, seconds, wave) {
  notes.forEach((hertz, index) => {
    note(hertz, index * spacing, seconds, wave);
  });
}

export const sfx = {
  // A find rings higher the longer the chain runs.
  found(chain) {
    const base = 620 + chain * 120;
    note(base, 0, 0.18);
    note(base * 1.5, 0.07, 0.24);
  },
  wrong() {
    note(150, 0, 0.2, 'square', 0.06);
  },
  hint() {
    note(1318, 0, 0.32, 'sine', 0.08);
    note(1760, 0.09, 0.26, 'sine', 0.05);
  },
  won() {
    arpeggio([523, 659, 784, 1046], 0.12, 0.38, 'sine');
  },
  lost() {
    arpeggio([392, 330, 262], 0.17, 0.36, 'triangle');
  },
};
