import CosmicMessage from "./CosmicMessage";
import { GAME_PHASES } from "../engine/gamePhaseEngine";
import { ENDINGS, SUMMONING_CHOICES } from "../engine/consequenceEngine";
import "./CosmicConsequence.css";

export default function CosmicConsequence({ run, onChoose }) {
  const { phase, scene, endingId } = run;
  const summoning = phase === GAME_PHASES.SUMMONING;
  const fadingChoices = phase === GAME_PHASES.CONSEQUENCE && scene === -1;
  const visibleVengeance = phase === GAME_PHASES.COSMIC_VENGEANCE || summoning || fadingChoices;
  const deepBlack = phase === GAME_PHASES.DEEP_BLACK_SILENCE && scene === 0;
  const step = phase === GAME_PHASES.CONSEQUENCE && scene >= 0 ? ENDINGS[endingId].steps[scene] : null;

  return (
    <main className={`cosmic-void consequence-screen${summoning ? " consequence-awaiting-choice" : ""}`}>
      {visibleVengeance && (
        <div className="summoning-centered">
          <CosmicMessage register="vengeance">idhar aa.</CosmicMessage>
          {(summoning || fadingChoices) && (
            <div className={`summoning-choices${fadingChoices ? " summoning-choices-exit" : ""}`} role="group" aria-label="Answer the summons">
              <button disabled={fadingChoices} onClick={() => onChoose(SUMMONING_CHOICES.COME_HERE)}>Come here</button>
              <button disabled={fadingChoices} onClick={() => onChoose(SUMMONING_CHOICES.STAY_SEATED)}>Stay seated</button>
            </div>
          )}
        </div>
      )}
      {deepBlack && <CosmicMessage register="deep-black">IDHAR<br />AA.</CosmicMessage>}
      {step?.register && (
        step.scale !== undefined ? (
          <div className="keenchh-step" style={{ "--keenchh-scale": step.scale }}>
            <CosmicMessage register={step.register}>
              <span className="keenchh-progress">{step.text}</span>
              <span className="keenchh-still">KEENCHH</span>
            </CosmicMessage>
          </div>
        ) : (
          <CosmicMessage key={scene} register={step.register}>{step.text}</CosmicMessage>
        )
      )}
      {step?.text && !step.register && <p className="consequence-report">{step.text}</p>}
    </main>
  );
}
