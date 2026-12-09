import Lenis from "lenis";

export const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Multiplier applied to every wheel/touch movement; the handwriting lowers it while a phrase is being written. */
export const scrollScale = { value: 1 };

export const lenis: Lenis | null = reduceMotion
  ? null
  : new Lenis({
      // Lenis calls this for each input event and reads deltaX/deltaY from the same object afterwards.
      virtualScroll: (data) => {
        data.deltaX *= scrollScale.value;
        data.deltaY *= scrollScale.value;
        return true;
      },
    });
