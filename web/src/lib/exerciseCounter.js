/**
 * Contador de repeticiones basado en ángulos desde landmarks (MediaPipe).
 * Umbrales calibrados por ejercicio; ejercicios asimétricos usan kneeMin/kneeMax.
 */

const CONFIRM_FRAMES = 3;

/**
 * Valores por defecto tras calibración para cámara frontal y pose lite.
 * Rangos un poco amplios para reducir falsos negativos sin perder forma del movimiento.
 */
const DEFAULT_THRESHOLDS = {
  sentadilla: {
    standing_knee_min: 150,
    standing_hip_min: 148,
    bottom_knee_lo: 48,
    bottom_knee_hi: 118,
    bottom_hip_lo: 48,
    bottom_hip_hi: 128,
    trans_knee_lo: 88,
    trans_knee_hi: 168,
    trans_hip_lo: 90,
    trans_hip_hi: 170,
  },
  /** Saltos verticales: flexión rápida de rodilla/cadera y extensión de vuelta a pie. */
  flexion: {
    jump_standing_knee_min: 144,
    jump_standing_hip_min: 138,
    jump_tuck_knee_lo: 46,
    jump_tuck_knee_hi: 140,
    jump_tuck_hip_lo: 44,
    jump_tuck_hip_hi: 130,
    trans_knee_lo: 85,
    trans_knee_hi: 170,
    trans_hip_lo: 82,
    trans_hip_hi: 172,
    confirm_frames: 2,
  },
  /** Rodillas alternas: una pierna flexionada arriba y la de apoyo extendida (no promedio). */
  rodillas: {
    standing_both_min: 142,
    raised_bent_max: 138,
    raised_support_min: 132,
    trans_lo: 85,
    trans_hi: 172,
  },
  /** Elevaciones laterales: ángulo cadera‑hombro‑codo (no el codo solo). */
  laterales: {
    arms_down_max: 70,
    arms_up_lo: 74,
    arms_up_hi: 138,
    trans_lo: 58,
    trans_hi: 148,
  },
  /** Desplante: rodilla delantera flexada y trasera más extendida. */
  desplantes: {
    standing_knee_min: 140,
    lunge_front_lo: 65,
    lunge_front_hi: 125,
    lunge_back_min: 122,
    trans_knee_lo: 82,
    trans_knee_hi: 172,
    trans_hip_lo: 82,
    trans_hip_hi: 172,
  },
};

export function createExerciseCounter(exerciseName, getCalibrationThresholds = null) {
  let state = {
    count: 0,
    phase: 'start',
    is_correct_now: false,
    is_neutral: true,
    _confirm_count: 0,
  };

  function getThresholds() {
    if (getCalibrationThresholds) {
      const t = getCalibrationThresholds(exerciseName);
      if (t) return t;
    }
    return DEFAULT_THRESHOLDS[exerciseName] || {};
  }

  function update(angles) {
    const t = getThresholds();
    const knee = angles.knee ?? 0;
    const hip = angles.hip ?? 0;
    const elbow = angles.elbow ?? 0;
    const kneeMin = angles.kneeMin ?? knee;
    const kneeMax = angles.kneeMax ?? knee;
    const shoulderAbduction = angles.shoulderAbduction ?? elbow;

    if (exerciseName === 'sentadilla') {
      updateSquat(state, t, knee, hip);
    } else if (exerciseName === 'flexion') {
      updateJump(state, t, knee, hip);
    } else if (exerciseName === 'rodillas') {
      updateKneeRaise(state, t, kneeMin, kneeMax);
    } else if (exerciseName === 'laterales') {
      updateLateralRaise(state, t, shoulderAbduction);
    } else if (exerciseName === 'desplantes') {
      updateLunge(state, t, knee, hip, kneeMin, kneeMax);
    } else {
      state.is_correct_now = false;
    }
    return { ...state };
  }

  function reset() {
    state = {
      count: 0,
      phase: 'start',
      is_correct_now: false,
      is_neutral: true,
      _confirm_count: 0,
    };
  }

  return { update, reset, get state() { return { ...state }; } };
}

function updateSquat(state, t, knee, hip) {
  const standing =
    knee > (t.standing_knee_min ?? 150) && hip > (t.standing_hip_min ?? 148);
  const bottom =
    (t.bottom_knee_lo ?? 48) < knee &&
    knee < (t.bottom_knee_hi ?? 118) &&
    (t.bottom_hip_lo ?? 48) < hip &&
    hip < (t.bottom_hip_hi ?? 128);

  if (state.phase === 'start') {
    state.is_neutral = true;
    state.is_correct_now = false;
    if (standing) {
      state.phase = 'up';
      state.is_neutral = false;
    }
    return;
  }

  state.is_neutral = false;

  if (state.phase === 'up') {
    if (bottom) {
      state._confirm_count++;
      state.is_correct_now = true;
      if (state._confirm_count >= CONFIRM_FRAMES) {
        state.phase = 'down';
        state._confirm_count = 0;
      }
    } else {
      state._confirm_count = 0;
      if (!standing && !bottom) {
        const tk = t.trans_knee_lo ?? 88;
        const th = t.trans_knee_hi ?? 168;
        const hk = t.trans_hip_lo ?? 90;
        const hh = t.trans_hip_hi ?? 170;
        state.is_correct_now =
          (tk < knee && knee < th) || (hk < hip && hip < hh);
      } else {
        state.is_neutral = true;
        state.is_correct_now = false;
      }
    }
  } else if (state.phase === 'down') {
    if (standing) {
      state._confirm_count++;
      state.is_correct_now = true;
      if (state._confirm_count >= CONFIRM_FRAMES) {
        state.count++;
        state.phase = 'up';
        state._confirm_count = 0;
      }
    } else {
      state._confirm_count = 0;
      if (!bottom && !standing) {
        const tk = t.trans_knee_lo ?? 88;
        const th = t.trans_knee_hi ?? 168;
        const hk = t.trans_hip_lo ?? 90;
        const hh = t.trans_hip_hi ?? 170;
        state.is_correct_now =
          (tk < knee && knee < th) || (hk < hip && hip < hh);
      } else {
        state.is_neutral = true;
        state.is_correct_now = false;
      }
    }
  }
}

function updateJump(state, t, knee, hip) {
  const confirm = t.confirm_frames ?? CONFIRM_FRAMES;
  const standing =
    knee > (t.jump_standing_knee_min ?? 144) && hip > (t.jump_standing_hip_min ?? 138);
  const tuck =
    (t.jump_tuck_knee_lo ?? 46) < knee &&
    knee < (t.jump_tuck_knee_hi ?? 140) &&
    (t.jump_tuck_hip_lo ?? 44) < hip &&
    hip < (t.jump_tuck_hip_hi ?? 130);

  if (state.phase === 'start') {
    state.is_neutral = true;
    state.is_correct_now = false;
    if (standing) {
      state.phase = 'up';
      state.is_neutral = false;
    }
    return;
  }

  state.is_neutral = false;

  if (state.phase === 'up') {
    if (tuck) {
      state._confirm_count++;
      state.is_correct_now = true;
      if (state._confirm_count >= confirm) {
        state.phase = 'down';
        state._confirm_count = 0;
      }
    } else {
      state._confirm_count = 0;
      if (!standing && !tuck) {
        const tk = t.trans_knee_lo ?? 85;
        const th = t.trans_knee_hi ?? 170;
        const hk = t.trans_hip_lo ?? 82;
        const hh = t.trans_hip_hi ?? 172;
        state.is_correct_now =
          (tk < knee && knee < th) || (hk < hip && hip < hh);
      } else {
        state.is_neutral = true;
        state.is_correct_now = false;
      }
    }
  } else if (state.phase === 'down') {
    if (standing) {
      state._confirm_count++;
      state.is_correct_now = true;
      if (state._confirm_count >= confirm) {
        state.count++;
        state.phase = 'up';
        state._confirm_count = 0;
      }
    } else {
      state._confirm_count = 0;
      if (!tuck && !standing) {
        const tk = t.trans_knee_lo ?? 85;
        const th = t.trans_knee_hi ?? 170;
        const hk = t.trans_hip_lo ?? 82;
        const hh = t.trans_hip_hi ?? 172;
        state.is_correct_now =
          (tk < knee && knee < th) || (hk < hip && hip < hh);
      } else {
        state.is_neutral = true;
        state.is_correct_now = false;
      }
    }
  }
}

function updateKneeRaise(state, t, kneeMin, kneeMax) {
  const kneeAvg = (kneeMin + kneeMax) / 2;
  const smin = t.standing_both_min ?? 142;
  const standing = kneeMin > smin && kneeMax > smin;
  const raised =
    kneeMin < (t.raised_bent_max ?? 138) && kneeMax > (t.raised_support_min ?? 132);

  if (state.phase === 'start') {
    state.is_neutral = true;
    state.is_correct_now = false;
    if (standing) {
      state.phase = 'down';
      state.is_neutral = false;
    }
    return;
  }

  state.is_neutral = false;

  if (state.phase === 'down') {
    if (raised) {
      state._confirm_count++;
      state.is_correct_now = true;
      if (state._confirm_count >= CONFIRM_FRAMES) {
        state.phase = 'up';
        state._confirm_count = 0;
      }
    } else {
      state._confirm_count = 0;
      if (!standing) {
        const tl = t.trans_lo ?? 85;
        const th = t.trans_hi ?? 172;
        state.is_correct_now = tl < kneeAvg && kneeAvg < th;
      } else {
        state.is_neutral = true;
        state.is_correct_now = false;
      }
    }
  } else if (state.phase === 'up') {
    if (standing) {
      state._confirm_count++;
      state.is_correct_now = true;
      if (state._confirm_count >= CONFIRM_FRAMES) {
        state.count++;
        state.phase = 'down';
        state._confirm_count = 0;
      }
    } else {
      state._confirm_count = 0;
      if (!raised && !standing) {
        const tl = t.trans_lo ?? 85;
        const th = t.trans_hi ?? 172;
        state.is_correct_now = tl < kneeAvg && kneeAvg < th;
      } else {
        state.is_neutral = true;
        state.is_correct_now = false;
      }
    }
  }
}

function updateLateralRaise(state, t, shoulderAbd) {
  const armsDown = shoulderAbd < (t.arms_down_max ?? 70);
  const armsUp =
    shoulderAbd >= (t.arms_up_lo ?? 74) && shoulderAbd <= (t.arms_up_hi ?? 138);

  if (state.phase === 'start') {
    state.is_neutral = true;
    state.is_correct_now = false;
    if (armsDown) {
      state.phase = 'down';
      state.is_neutral = false;
    }
    return;
  }

  state.is_neutral = false;

  if (state.phase === 'down') {
    if (armsUp) {
      state._confirm_count++;
      state.is_correct_now = true;
      if (state._confirm_count >= CONFIRM_FRAMES) {
        state.phase = 'up';
        state._confirm_count = 0;
      }
    } else {
      state._confirm_count = 0;
      if (!armsDown && !armsUp) {
        const tl = t.trans_lo ?? 58;
        const th = t.trans_hi ?? 148;
        state.is_correct_now = tl < shoulderAbd && shoulderAbd < th;
      } else {
        state.is_neutral = true;
        state.is_correct_now = false;
      }
    }
  } else if (state.phase === 'up') {
    if (armsDown) {
      state._confirm_count++;
      state.is_correct_now = true;
      if (state._confirm_count >= CONFIRM_FRAMES) {
        state.count++;
        state.phase = 'down';
        state._confirm_count = 0;
      }
    } else {
      state._confirm_count = 0;
      if (!armsUp && !armsDown) {
        const tl = t.trans_lo ?? 58;
        const th = t.trans_hi ?? 148;
        state.is_correct_now = tl < shoulderAbd && shoulderAbd < th;
      } else {
        state.is_neutral = true;
        state.is_correct_now = false;
      }
    }
  }
}

function updateLunge(state, t, knee, hip, kneeMin, kneeMax) {
  const st = t.standing_knee_min ?? 140;
  const standing = kneeMin > st && kneeMax > st;
  const bottom =
    kneeMin > (t.lunge_front_lo ?? 65) &&
    kneeMin < (t.lunge_front_hi ?? 125) &&
    kneeMax > (t.lunge_back_min ?? 122);

  if (state.phase === 'start') {
    state.is_neutral = true;
    state.is_correct_now = false;
    if (standing) {
      state.phase = 'up';
      state.is_neutral = false;
    }
    return;
  }

  state.is_neutral = false;

  if (state.phase === 'up') {
    if (bottom) {
      state._confirm_count++;
      state.is_correct_now = true;
      if (state._confirm_count >= CONFIRM_FRAMES) {
        state.phase = 'down';
        state._confirm_count = 0;
      }
    } else {
      state._confirm_count = 0;
      if (!standing && !bottom) {
        const tk = t.trans_knee_lo ?? 82;
        const th = t.trans_knee_hi ?? 172;
        const hk = t.trans_hip_lo ?? 82;
        const hh = t.trans_hip_hi ?? 172;
        state.is_correct_now =
          (tk < knee && knee < th) || (hk < hip && hip < hh);
      } else {
        state.is_neutral = true;
        state.is_correct_now = false;
      }
    }
  } else if (state.phase === 'down') {
    if (standing) {
      state._confirm_count++;
      state.is_correct_now = true;
      if (state._confirm_count >= CONFIRM_FRAMES) {
        state.count++;
        state.phase = 'up';
        state._confirm_count = 0;
      }
    } else {
      state._confirm_count = 0;
      if (!bottom && !standing) {
        const tk = t.trans_knee_lo ?? 82;
        const th = t.trans_knee_hi ?? 172;
        const hk = t.trans_hip_lo ?? 82;
        const hh = t.trans_hip_hi ?? 172;
        state.is_correct_now =
          (tk < knee && knee < th) || (hk < hip && hip < hh);
      } else {
        state.is_neutral = true;
        state.is_correct_now = false;
      }
    }
  }
}

export const EXERCISES = {
  sentadilla: 'Sentadillas',
  flexion: 'Saltos',
  rodillas: 'Levantamiento de rodillas',
  laterales: 'Laterales',
  desplantes: 'Desplantes',
};

/** Videos de referencia en `web/public/guide_videos/` (sirve Vite como `/guide_videos/...`). */
export const REFERENCE_VIDEOS = {
  sentadilla: '/guide_videos/sentadilla.mp4',
  flexion: '/guide_videos/saltos.mp4',
  rodillas: '/guide_videos/rodillas.mp4',
  laterales: '/guide_videos/laterales.mp4',
  desplantes: '/guide_videos/desplantes.mp4',
};
