"use client";

import { useId, useState } from "react";
import { ArrowUp, ArrowUpRight, Coffee, RotateCcw } from "lucide-react";
import { cafeDrinks, type ActivityId, type ActivityInput } from "./town-stops";
import styles from "./town-activity-panel.module.css";

type Props = { activity: ActivityId; onPlay: (input: ActivityInput) => void };

function SportsPanel({ activity, onPlay }: Props) {
  const aimId = useId();
  const powerId = useId();
  const [aim, setAim] = useState(0);
  const [power, setPower] = useState(65);
  const basketball = activity === "basketball";
  const aimText = aim === 0 ? "Centered" : Math.abs(aim) + "° " + (aim < 0 ? "left" : "right");

  return (
    <form className={styles.panel} onSubmit={(event) => {
      event.preventDefault();
      onPlay({ aim, power });
    }}>
      <p>{basketball
        ? "Line up your shot from the painted mark. A little more power sends the ball farther."
        : "Line up a penalty kick. Set enough power to reach the goal and keep the shot inside the posts."}</p>
      <div className={styles.fieldDrawing} data-sport={activity} aria-hidden>
        <span className={styles.goal} />
        <span className={styles.mark} />
        <span className={styles.aim} style={{ transform: "rotate(" + aim + "deg)" }}>
          <ArrowUp size={17} />
        </span>
        <span className={styles.ball} />
      </div>
      <div className={styles.sliders}>
        <label htmlFor={aimId}>Aim <output htmlFor={aimId}>{aimText}</output></label>
        <input id={aimId} type="range" min="-26" max="26" step="1" value={aim}
          aria-valuetext={aimText} onChange={(event) => setAim(event.currentTarget.valueAsNumber)} />
        <label htmlFor={powerId}>Power <output htmlFor={powerId}>{power}%</output></label>
        <input id={powerId} type="range" min="35" max="95" step="1" value={power}
          aria-valuetext={power + " percent"} onChange={(event) => setPower(event.currentTarget.valueAsNumber)} />
      </div>
      <div className={styles.actions}>
        <button className={styles.primary} type="submit">
          {basketball ? "Shoot the ball" : "Take the kick"} <ArrowUpRight size={16} aria-hidden />
        </button>
        {!basketball && (
          <button type="button" onClick={() => onPlay({ choice: "reset" })}>
            <RotateCcw size={15} aria-hidden /> Reset ball
          </button>
        )}
      </div>
    </form>
  );
}

function CafePanel({ onPlay }: Pick<Props, "onPlay">) {
  const name = useId();
  const [drink, setDrink] = useState<string>(cafeDrinks[0].id);
  return (
    <form className={styles.panel} onSubmit={(event) => {
      event.preventDefault();
      onPlay({ choice: drink });
    }}>
      <p>The barista is ready. Choose a virtual drink to collect at the counter.</p>
      <fieldset className={styles.menu}>
        <legend>Drinks menu</legend>
        {cafeDrinks.map(({ id, label, description }) => (
          <label key={id} className={styles.drink}>
            <input type="radio" name={name} value={id} checked={drink === id} onChange={() => setDrink(id)} />
            <span><strong>{label}</strong><small>{description}</small></span>
          </label>
        ))}
      </fieldset>
      <div className={styles.actions}>
        <button className={styles.primary} type="submit">
          Place virtual order <Coffee size={17} aria-hidden />
        </button>
      </div>
    </form>
  );
}

const quietActivities = {
  fishing: {
    intro: "Cast from the platform and watch for the float to dip. The landing practices catch and release.",
    button: "Cast a line",
  },
  park: {
    intro: "Take a seat by the planters and watch the park. Move again when you're ready to stand up.",
    button: "Sit on the bench",
  },
  telescope: {
    intro: "The brass telescope faces west over the town. Look out from the ridge as the sky changes.",
    button: "Look through the telescope",
  },
};

export function TownActivityPanel({ activity, onPlay }: Props) {
  if (activity === "basketball" || activity === "football") {
    return <SportsPanel key={activity} activity={activity} onPlay={onPlay} />;
  }
  if (activity === "cafe") return <CafePanel onPlay={onPlay} />;
  const content = quietActivities[activity];
  return (
    <div className={styles.panel}>
      <p>{content.intro}</p>
      <div className={styles.actions}>
        <button className={styles.primary} type="button" onClick={() => onPlay({})}>
          {content.button} <ArrowUpRight size={16} aria-hidden />
        </button>
      </div>
    </div>
  );
}
