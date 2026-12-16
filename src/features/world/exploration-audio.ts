import type { TownWeather } from "./town-sky";
import { lakeShape } from "./town-map-data";

export function createCampusAudio() {
  let context: AudioContext | null = null;
  let volume: GainNode | null = null;
  let ambience: GainNode | null = null;
  let water: GainNode | null = null;
  let waterPan: StereoPannerNode | null = null;
  let rain: GainNode | null = null;
  let insects: GainNode | null = null;
  let birds: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let enabled = false;
  let suspended = false;
  let indoors = false;
  let stepDistance = 0;
  let pondLevel = 0;
  let rainLevel = 0;
  let birdLevel = 0;
  let cricketLevel = 0;
  let exposedWind = 0;

  function update(level?: number) {
    if (!context || !volume || !ambience) return;
    const time = context.currentTime;
    if (level !== undefined) volume.gain.setTargetAtTime(level * 0.34, time, 0.12);
    const audible = enabled && !suspended;
    const outdoors = audible && !indoors;
    ambience.gain.setTargetAtTime(!audible ? 0 : indoors ? 0.014 : 0.04 + exposedWind, time, 0.45);
    water?.gain.setTargetAtTime(outdoors ? pondLevel : 0, time, 0.25);
    rain?.gain.setTargetAtTime(outdoors ? rainLevel : audible ? rainLevel * 0.11 : 0, time, 0.6);
    birds?.gain.setTargetAtTime(outdoors ? birdLevel : 0, time, 0.8);
    insects?.gain.setTargetAtTime(outdoors ? cricketLevel : 0, time, 0.8);
  }

  function seedAmbience(engine: AudioContext, output: GainNode, night: boolean) {
    const length = Math.floor(engine.sampleRate * 8);
    const buffer = engine.createBuffer(1, length, engine.sampleRate);
    const data = buffer.getChannelData(0);
    const calls = night ? [0.24, 0.55, 1.35, 2.62, 2.93, 4.1, 4.42, 6.2, 6.49, 7.4] : [0.7, 1.05, 3.55, 5.65, 5.97, 6.27];
    const duration = night ? 0.15 : 0.23;
    for (const [index, call] of calls.entries()) {
      for (let sample = 0; sample < engine.sampleRate * duration; sample++) {
        const t = sample / engine.sampleRate;
        const fraction = t / duration;
        const envelope = Math.sin(fraction * Math.PI) ** 2;
        const hz = night ? 2510 + (index % 3) * 86 : 1440 + (index % 3) * 160;
        const carrier = hz * t + (night ? 39 : 640) * t * t;
        const flutter = night ? Math.sin(t * Math.PI * 86) ** 2 : 0.72 + Math.sin(t * Math.PI * 8) * 0.28;
        data[Math.floor(call * engine.sampleRate) + sample] += Math.sin(carrier * Math.PI * 2) * envelope * flutter * 0.25;
      }
    }
    const channel = engine.createGain();
    channel.gain.value = 0;
    const source = engine.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(channel).connect(output);
    source.start(0, night ? 2 : 0);
    return channel;
  }

  function pulse(duration: number, frequency: number, gain: number) {
    if (!enabled || suspended || !context || !noise || !volume) return;
    const time = context.currentTime;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = noise;
    filter.type = "lowpass";
    filter.frequency.value = frequency;
    envelope.gain.setValueAtTime(0.001, time);
    envelope.gain.exponentialRampToValueAtTime(gain, time + 0.013);
    envelope.gain.exponentialRampToValueAtTime(0.001, time + duration);
    source.connect(filter).connect(envelope).connect(volume);
    source.start(time, Math.random());
    source.stop(time + duration);
  }

  return {
    configure(active: boolean, level: number) {
      if (active && !context) {
        try {
          context = new AudioContext();
          volume = context.createGain();
          ambience = context.createGain();
          volume.gain.value = 0;
          ambience.gain.value = 0;
          volume.connect(context.destination);
          noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
          const samples = noise.getChannelData(0);
          for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
          const wind = context.createBufferSource();
          const filter = context.createBiquadFilter();
          wind.buffer = noise;
          wind.loop = true;
          filter.type = "lowpass";
          filter.frequency.value = 190;
          wind.connect(filter).connect(ambience).connect(volume);
          wind.start();
          const fountain = context.createBufferSource();
          const ripple = context.createBiquadFilter();
          water = context.createGain();
          waterPan = context.createStereoPanner();
          water.gain.value = 0;
          fountain.buffer = noise;
          fountain.loop = true;
          ripple.type = "bandpass";
          ripple.frequency.value = 1100;
          fountain.connect(ripple).connect(water).connect(waterPan).connect(volume);
          fountain.start(0, 0.61);
          const shower = context.createBufferSource();
          const drops = context.createBiquadFilter();
          rain = context.createGain();
          rain.gain.value = 0;
          shower.buffer = noise;
          shower.loop = true;
          drops.type = "bandpass";
          drops.frequency.value = 2500;
          drops.Q.value = 0.36;
          shower.connect(drops).connect(rain).connect(volume);
          shower.start(0, 0.33);
          birds = seedAmbience(context, volume, false);
          insects = seedAmbience(context, volume, true);
        } catch {
          void context?.close().catch(() => {});
          context = null;
          return false;
        }
      }
      enabled = active;
      if (active && context?.state === "suspended") void context.resume().catch(() => {});
      update(active ? level : 0);
      return true;
    },
    room(value: boolean) {
      indoors = value;
      stepDistance = 0;
      update();
    },
    environment(x: number, z: number, yaw: number, darkness: number, weather: TownWeather) {
      if (!enabled || !context || !waterPan) return;
      const plaza = { x: -6.9, z: -0.85 };
      const span = lakeShape.rx * 0.8;
      const lake = { x: Math.min(lakeShape.x + span, Math.max(lakeShape.x - span, x)), z: lakeShape.z };
      const target = Math.hypot(plaza.x - x, plaza.z - z) < Math.hypot(lake.x - x, lake.z - z) ? plaza : lake;
      const dx = target.x - x;
      const dz = target.z - z;
      const distance = Math.hypot(dx, dz);
      pondLevel = (target === plaza ? 0.062 : 0.044) / (1 + (distance / (target === plaza ? 6 : 10)) ** 2);
      waterPan.pan.setTargetAtTime(
        Math.max(-1, Math.min(1, (dx * Math.cos(yaw) + dz * Math.sin(yaw)) / Math.max(1, distance))),
        context.currentTime,
        0.24,
      );
      const landscape = z > 20 ? 0.88 : z < -56 ? 0.74 : 0.29;
      exposedWind = z < -58 && x > 36 ? 0.039 : 0;
      const rainMask = weather === "rain" ? 0.1 : 1;
      rainLevel = weather === "rain" ? 0.12 : 0;
      birdLevel = (1 - darkness) * landscape * 0.11 * rainMask;
      cricketLevel = darkness * landscape * 0.096 * rainMask;
      update();
    },
    pause(value: boolean) {
      suspended = value;
      update();
    },
    step(speed: number, seconds: number) {
      if (!enabled || suspended || speed < 0.2) return;
      stepDistance += speed * seconds;
      if (stepDistance < (speed > 3.4 ? 0.92 : 0.66)) return;
      stepDistance = 0;
      pulse(0.09, indoors ? 340 : 680, indoors ? 0.22 : 0.29);
    },
    door() {
      pulse(0.24, 430, 0.28);
    },
    destroy() {
      void context?.close().catch(() => {});
    },
  };
}
