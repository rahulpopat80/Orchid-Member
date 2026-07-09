// Web Audio API Ringtone and Sound Synthesizer
// This guarantees realistic sound output on both desktop and mobile without loading external files

let audioCtx: AudioContext | null = null;
let ringInterval: any = null;
let dialInterval: any = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume();
  }
  return audioCtx;
}

// 1. Play Resident Incoming Ringtone (repetitive traditional telephone ring)
export function startIncomingRingtone() {
  const ctx = getAudioContext();
  stopAllSounds();

  let isRinging = false;
  
  const playRingCycle = () => {
    if (isRinging) return;
    isRinging = true;

    // A US-style double ring: 440Hz + 480Hz modulated
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc1.frequency.value = 453; // frequency in Hz
    osc2.frequency.value = 484; // slightly off for beats

    // Type of wave
    osc1.type = "sine";
    osc2.type = "sine";

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(ctx.destination);

    // Dynamic volume envelope for double ring
    const now = ctx.currentTime;
    
    // First ring (0s to 0.6s)
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.25, now + 0.05);
    gainNode.gain.setValueAtTime(0.25, now + 0.6);
    gainNode.gain.linearRampToValueAtTime(0, now + 0.65);

    // Second ring (0.8s to 1.4s)
    gainNode.gain.setValueAtTime(0, now + 0.8);
    gainNode.gain.linearRampToValueAtTime(0.25, now + 0.85);
    gainNode.gain.setValueAtTime(0.25, now + 1.4);
    gainNode.gain.linearRampToValueAtTime(0, now + 1.45);

    // Start oscillators
    osc1.start(now);
    osc2.start(now);

    // Stop after 1.5 seconds
    osc1.stop(now + 1.6);
    osc2.stop(now + 1.6);
    
    setTimeout(() => {
      isRinging = false;
    }, 1600);
  };

  // Immediate first ring
  playRingCycle();

  // Repeat every 3 seconds
  ringInterval = setInterval(() => {
    playRingCycle();
  }, 3000);
}

// 2. Play Guard Outgoing Dial Ring
export function startOutgoingRing() {
  const ctx = getAudioContext();
  stopAllSounds();

  const playDialCycle = () => {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.frequency.value = 425; // standard European ringback tone
    osc.type = "sine";

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    const now = ctx.currentTime;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(0.1, now + 0.1);
    gainNode.gain.setValueAtTime(0.1, now + 1.2);
    gainNode.gain.linearRampToValueAtTime(0, now + 1.3);

    osc.start(now);
    osc.stop(now + 1.4);
  };

  playDialCycle();
  dialInterval = setInterval(playDialCycle, 3000);
}

// 3. Play Success Chime (Approval)
export function playSuccessChime() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = "sine";
    // Happy major chord notes
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.setValueAtTime(659.25, now + 0.15); // E5
    osc.frequency.setValueAtTime(783.99, now + 0.3); // G5
    osc.frequency.setValueAtTime(1046.50, now + 0.45); // C6

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    gainNode.gain.setValueAtTime(0.15, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.8);

    osc.start(now);
    osc.stop(now + 0.85);
  } catch (e) {
    console.error("Audio error", e);
  }
}

// 4. Play Decline Buzz
export function playDeclineBuzz() {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(100, now);
    osc.frequency.linearRampToValueAtTime(80, now + 0.3);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    gainNode.gain.setValueAtTime(0.2, now);
    gainNode.gain.linearRampToValueAtTime(0, now + 0.3);

    osc.start(now);
    osc.stop(now + 0.35);
  } catch (e) {
    console.error("Audio error", e);
  }
}

// Stop all running rings
export function stopAllSounds() {
  if (ringInterval) {
    clearInterval(ringInterval);
    ringInterval = null;
  }
  if (dialInterval) {
    clearInterval(dialInterval);
    dialInterval = null;
  }
}
