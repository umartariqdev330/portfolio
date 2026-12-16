import { clamp } from "./exploration-motion";
import type { ActivityInput } from "./town-stops";

type Sample = { x: number; y: number; z: number };
export type BallFlight = {
  message: string;
  duration: number;
  sample(time: number): Sample;
};

export const hoopDistance = 7.3;
export const hoopHeight = 3.05;
export const goalDistance = 10.7;
export const goalHalfWidth = 2.55;
const ballPickupDistance = 0.58;
const basketballRadius = 0.142;
const footballRadius = 0.155;
const gravity = 9.81;

function controls(input: ActivityInput) {
  return {
    aim: (clamp(Number.isFinite(input.aim) ? input.aim! : 0, -26, 26) * Math.PI) / 180,
    power: clamp(Number.isFinite(input.power) ? input.power! : 65, 35, 95),
  };
}

export function throwBasketball(input: ActivityInput): BallFlight {
  const { aim, power } = controls(input);
  const pitch = 0.91;
  const startHeight = 1.69;
  const windup = 0.17;
  const travel = hoopDistance - ballPickupDistance;
  const rise = hoopHeight - startHeight;
  const perfect = Math.sqrt(
    (gravity * travel ** 2) /
      (2 * Math.cos(pitch) ** 2 * (travel * Math.tan(pitch) - rise)),
  );
  const velocity = perfect * (power / 65);
  const up = velocity * Math.sin(pitch);
  const forward = velocity * Math.cos(pitch) * Math.cos(aim);
  const lateral = velocity * Math.cos(pitch) * Math.sin(aim);
  const throughRim = travel / forward;
  const verticalAtRim = startHeight + up * throughRim - 0.5 * gravity * throughRim ** 2;
  const descending = up - gravity * throughRim < 0;
  const rimOffset = Math.hypot(lateral * throughRim, verticalAtRim - hoopHeight);
  const scoreRadius = 0.32 - basketballRadius;
  const scored = descending && rimOffset <= scoreRadius;
  const touchdown = (up + Math.sqrt(up ** 2 + 2 * gravity * (startHeight - basketballRadius))) / gravity;
  const rearFence = (hoopDistance + 2.05 - ballPickupDistance) / forward;
  const flightTime = Math.min(touchdown, rearFence);
  const bounceTime = rearFence < touchdown ? 0.56 : 0.68;
  const landingX = lateral * flightTime;
  const landingZ = -ballPickupDistance - forward * flightTime;
  const landingY = Math.max(basketballRadius, startHeight + up * flightTime - 0.5 * gravity * flightTime ** 2);

  return {
    message: scored
      ? "Basket! The ball dropped cleanly through the rim."
      : Math.abs(lateral * throughRim) > scoreRadius
        ? "The shot went wide. Adjust your aim toward the middle."
        : verticalAtRim < hoopHeight
          ? "The shot fell short. Try a little more power."
          : "The shot went long. Ease off the power.",
    duration: windup + flightTime + bounceTime,
    sample(time) {
      if (time < windup) {
        const lift = time / windup;
        return { x: 0, y: basketballRadius + (startHeight - basketballRadius) * lift, z: -ballPickupDistance };
      }
      const flight = time - windup;
      if (flight < flightTime) {
        return {
          x: lateral * flight,
          y: startHeight + up * flight - 0.5 * gravity * flight ** 2,
          z: -ballPickupDistance - forward * flight,
        };
      }
      const bounce = clamp((flight - flightTime) / bounceTime, 0, 1);
      const rebound = Math.sin(Math.PI * bounce) * (scored ? 0.18 : 0.36) * (1 - bounce);
      return {
        x: clamp(landingX + lateral * bounce * 0.25, -6.1, 6.1),
        y: landingY * (1 - bounce) + basketballRadius * bounce + rebound,
        z: Math.max(-10.05, landingZ - forward * bounce * (rearFence < touchdown ? -0.25 : 0.12)),
      };
    },
  };
}

export function kickFootball(input: ActivityInput): BallFlight {
  const { aim, power } = controls(input);
  const velocity = power * 0.147 + 2.7;
  const drag = 4.5;
  const totalDistance = velocity ** 2 / (2 * drag);
  const required = (goalDistance - ballPickupDistance) / Math.cos(aim);
  const reachesGoal = totalDistance >= required;
  const onTarget = required * Math.abs(Math.sin(aim)) < goalHalfWidth - footballRadius;
  const scored = reachesGoal && onTarget;
  const distance = Math.min(totalDistance, scored ? required + 1.12 : required + 2.18);
  const duration = (velocity - Math.sqrt(Math.max(0, velocity ** 2 - 2 * drag * distance))) / drag;

  return {
    message: scored
      ? "Goal! The shot made it past the posts."
      : reachesGoal
        ? "The shot went wide of the goal. Adjust your aim."
        : "The ball rolled short. Try a stronger kick.",
    duration,
    sample(time) {
      const flight = Math.min(time, duration);
      const distance = velocity * flight - 0.5 * drag * flight ** 2;
      const hop = flight < 0.55 ? Math.sin((flight / 0.55) * Math.PI) * 0.4 : 0;
      return {
        x: Math.sin(aim) * distance,
        y: footballRadius + hop,
        z: -ballPickupDistance - Math.cos(aim) * distance,
      };
    },
  };
}

export function restingBall(radius: number): Sample {
  return { x: 0, y: radius, z: -ballPickupDistance };
}
