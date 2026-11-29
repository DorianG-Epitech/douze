function tone(
  ctx: AudioContext,
  start: number,
  duration: number,
  frequency: number,
  type: OscillatorType,
  gain = 0.18,
) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playSequence(tokens: string[]) {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  let t = ctx.currentTime + 0.05;
  for (const token of tokens) {
    if (token === "silence") {
      t += 0.42;
      continue;
    }
    if (token === "court") {
      tone(ctx, t, 0.12, 880, "sine");
      t += 0.22;
    } else if (token === "long") {
      tone(ctx, t, 0.42, 740, "sine");
      t += 0.52;
    } else if (token === "grave") {
      tone(ctx, t, 0.14, 196, "triangle", 0.22);
      t += 0.26;
    } else if (token === "tenue") {
      tone(ctx, t, 0.48, 146, "triangle", 0.22);
      t += 0.58;
    } else if (token === "rafale") {
      tone(ctx, t, 0.06, 520, "square", 0.08);
      tone(ctx, t + 0.09, 0.06, 520, "square", 0.08);
      tone(ctx, t + 0.18, 0.06, 520, "square", 0.08);
      t += 0.36;
    } else {
      t += 0.2;
    }
  }
  window.setTimeout(() => void ctx.close(), Math.max(400, (t - ctx.currentTime) * 1000 + 200));
}
