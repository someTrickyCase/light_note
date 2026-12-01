// =====================================================================
// STATE · МОДЕЛЬ ДАННЫХ И РЕДЬЮСЕР
// =====================================================================

export const STORAGE_KEY = "tld.project.v1";
export const SCHEMA_VERSION = 18;

export const DEPARTMENTS = ["lighting", "video", "sound", "rigging"];

export function uid() {
  return `id-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;
}

export function emptyVideo() {
  return {
    setup: { time: "", crew: "", server: "", source: "" },
    equipment: [],
    plot: [],
    content: [],
    cues: [],
    notes: "",
  };
}

export function emptySound() {
  return {
    time: "", crew: [], equipment: [], plots: [], gallery: [], cues: [],
    notes: "",
  };
}

export function emptyRigging() {
  return {
    time: "", soffits: [], crew: [], plots: [], gallery: [], cues: [],
    notes: "",
  };
}

export function emptyProject() {
  return {
    version: SCHEMA_VERSION,
    meta: {
      showName: "", city: "", venue: "", date: "", runtime: "",
      team: [], console: "", logo: null,
    },
    times: { installation: "", focus: "", staff: [] },
    plots: { base: null, show: null },
    photos: [],
    fixtures: [],
    cues: [],
    commentary: "",
    departments: {
      video: emptyVideo(), sound: emptySound(), rigging: emptyRigging(),
    },
    departmentsOff: [],
  };
}

// Проект пустой — как после «Новый»: заменять его можно без вопросов.
// version не сравниваем: пустой проект старой схемы тоже пустой.
const withoutVersion = (project) => JSON.stringify({ ...project, version: undefined });

export function isEmptyProject(project) {
  return withoutVersion(project) === withoutVersion(emptyProject());
}
