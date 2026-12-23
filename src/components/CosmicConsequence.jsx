import CosmicTypography from "./CosmicTypography";
import CosmicMessage from "./CosmicMessage";
import { GAME_PHASES } from "../engine/gamePhaseEngine";
import { DEEP_BLACK_CALL, ENDINGS, SUMMONING_CHOICES, VENGEANCE_CALL } from "../engine/consequenceEngine";
import "./CosmicConsequence.css";

export default function CosmicConsequence({ run, onChoose }) {
  const { phase, scene, endingId } = run;
  const summoning = phase === GAME_PHASES.SUMMONING;
  const fadingChoices = phase === GAME_PHASES.CONSEQUENCE && scene === -1;
  const visibleVengeance = phase === GAME_PHASES.COSMIC_VENGEANCE || summoning || fadingChoices;
  const deepBlack = phase === GAME_PHASES.DEEP_BLACK_SILENCE && scene === 0;
  const step = phase === GAME_PHASES.CONSEQUENCE && scene >= 0 ? ENDINGS[endingId].steps[scene] : null;

  return (
    <main data-phase={phase} data-scene={scene} className={`cosmic-void consequence-screen${deepBlack ? " deep-black-manifestation" : ""}${summoning ? " consequence-awaiting-choice" : ""}`}>
      {visibleVengeance && (
        <div className="summoning-centered">
          <CosmicMessage communication={VENGEANCE_CALL} />
          {(summoning || fadingChoices) && (
            <div className={`summoning-choices${fadingChoices ? " summoning-choices-exit" : ""}`} role="group" aria-label="Answer the summons">
              <button disabled={fadingChoices} onClick={() => onChoose(SUMMONING_CHOICES.COME_HERE)}>Come here</button>
              <button disabled={fadingChoices} onClick={() => onChoose(SUMMONING_CHOICES.STAY_SEATED)}>Stay seated</button>
            </div>
          )}
        </div>
      )}
      {deepBlack && <CosmicTypography register={DEEP_BLACK_CALL.renderedRegister} typography={{ fontSize: "min(20vw, 35dvh)", fontWeight: 900, lineHeight: 0.95 }} text={DEEP_BLACK_CALL.content.replace(" ", "\n")} />}
      {step?.communication && (
        step.scale !== undefined ? (
          <div className="keenchh-step" style={{ "--keenchh-scale": step.scale }}>
            <CosmicMessage communication={step.communication}>
              <span className="keenchh-progress">{step.communication.content}</span>
              <span className="keenchh-still">KEENCHH</span>
            </CosmicMessage>
          </div>
        ) : (
          <CosmicMessage key={scene} communication={step.communication} />
        )
      )}
      {step?.text && <p className="consequence-report">{step.text}</p>}
    </main>
  );
}
