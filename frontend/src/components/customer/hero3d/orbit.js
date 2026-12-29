import { restPose } from './poses';

const TAU = 2 * Math.PI;
const ease = (t) => t * t * t * (10 + t * (6 * t - 15));
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function makeStage(items) {
  const slots = items.map((item, i) => ({
    item,
    orbit: i - 1,
    spin: 0,
    dragX: 0,
    dragY: 0,
    weight: i === 0 ? 1 : 0,
    from: i === 0 ? 1 : 0,
    pitch: 0,
  }));
  return {
    slots,
    active: 0,
    time: 0,
    orbit: 0,
    elapsed: 0,
    progress: 1,
    px: 0,
    py: 0,
    mx: 0,
    my: 0,
  };
}

// The incoming and outgoing pieces exchange a single slot. Other products
// keep their place on the ring, even when a visitor interrupts the transition.
export function selectSlot(stage, index) {
  if (stage.active === index || !stage.slots[index]) return false;
  const prev = stage.slots[stage.active];
  prev.orbit = stage.slots[index].orbit;
  for (const slot of stage.slots) {
    slot.from = slot.weight;
    slot.startX = slot.x;
    slot.startY = slot.y;
    slot.startZ = slot.z;
  }
  stage.active = index;
  stage.elapsed = 0;
  stage.progress = 0;
  return true;
}

export function drawStage(stage, w, h, dt, options) {
  const { reduced, playing, speed, duration, interval } = options;
  const { slots, active } = stage;
  const compact = w < 640;
  const count = Math.max(1, slots.length - 1);
  const major = w * (compact ? 0.399 : 0.393),
    minor = h * 0.385;
  const center = Math.min(w * (compact ? 0.449 : 0.415), h * 0.558);
  const small = Math.min(w * (compact ? 0.135 : 0.116), h * 0.21, (major * 3.55) / count);
  if (playing && !reduced) {
    stage.time += dt;
    stage.orbit += dt * 0.123;
    stage.elapsed += dt;
  }
  const flow = 1 - Math.exp(-7 * dt);
  stage.px += ((reduced ? 0 : stage.mx) - stage.px) * flow;
  stage.py += ((reduced ? 0 : stage.my) - stage.py) * flow;
  stage.progress = reduced ? 1 : Math.min(1, stage.progress + dt / duration);
  const progress = ease(stage.progress);
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i],
      hero = i === active;
    const angle = (TAU * slot.orbit) / count + stage.orbit - 0.21;
    const depth = (1 + Math.sin(angle)) / 2;
    const weight = (slot.weight = slot.from + ((hero ? 1 : 0) - slot.from) * progress);
    const arc = 4 * progress * (1 - progress);
    const drift = reduced ? 0 : Math.sin(stage.time * 1.16 + i * 2) * h * 0.014;
    // Curved, opposing paths so the products don't pass through each other.
    const exit = hero ? -1 : slot.from;
    const x = hero ? 0 : major * Math.cos(angle);
    const y = hero ? 0 : minor * Math.sin(angle);
    const z = hero ? center * 0.71 : (depth - 0.6) * center;
    slot.x =
      x + (1 - progress) * ((slot.startX ?? x) - x) + exit * arc * center * 0.32 * Math.sin(angle);
    slot.y =
      y + (1 - progress) * ((slot.startY ?? y) - y) - exit * arc * center * 0.27 * Math.cos(angle);
    slot.z = z + (1 - progress) * ((slot.startZ ?? z) - z);
    const scale = small * (0.76 + 0.28 * depth) * (1 - weight) + center * weight;
    const cx = slot.x + stage.px * slot.z * 0.08;
    const cy = slot.y + stage.py * slot.z * 0.06 + drift;
    if (playing && !reduced) slot.spin += dt * speed * weight;
    const [pitch, yaw, roll] = restPose(slot.item.shapePreset);
    if (slot.object) {
      slot.object.position.set(cx, -cy, slot.z);
      slot.object.scale.setScalar(scale);
      slot.object.rotation.set(
        pitch + slot.dragY + stage.py * 0.07 + Math.sin(stage.time * 0.72 + i) * 0.048,
        yaw + slot.spin + slot.dragX + stage.px * 0.15 + (1 - weight) * 0.29 * Math.sin(angle),
        roll + (1 - weight) * 0.116 * Math.cos(angle) + exit * arc * 0.11,
        'YXZ'
      );
    }
    if (slot.hit) {
      slot.hit.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0) translate(-50%,-50%)';
      slot.hit.style.width = scale * 1.08 + 'px';
      slot.hit.style.zIndex = String(Math.round(10 + depth * 5 + weight * 20));
      slot.hit.dataset.mode = slot.object ? 'model' : 'still';
    }
  }
  if (stage.shadow) {
    stage.shadow.style.width = center * 0.85 + 'px';
    stage.shadow.style.transform =
      'translate(-50%,' +
      center * 0.55 +
      'px) scaleX(' +
      (1 - 0.22 * Math.sin(stage.progress * Math.PI)) +
      ')';
  }
  if (stage.meter)
    stage.meter.style.transform = 'scaleX(' + clamp(stage.elapsed / interval, 0, 1) + ')';
  stage.invalidate?.();
}
