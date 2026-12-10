import confetti from 'canvas-confetti';

let workerConfetti = null;

function getConfettiRunner() {
  if (workerConfetti) return workerConfetti;
  try {
    workerConfetti = confetti.create(undefined, {
      resize: true,
      useWorker: true,
    });
  } catch {
    workerConfetti = confetti;
  }
  return workerConfetti;
}

/**
 * Mobil ve Android WebView dostu konfeti tetikleyici (Web Worker + makul parçacık sayısı).
 */
export function firePartyConfetti(options = {}) {
  try {
    const run = getConfettiRunner();
    run({
      particleCount: 55,
      spread: 70,
      origin: { y: 0.58 },
      disableForReducedMotion: true,
      ...options,
    });
  } catch {
    // Konfeti hatasını sessizce yok say
  }
}
