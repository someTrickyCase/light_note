// =====================================================================
// STATE · РЕДЬЮСЕР
// Все мутации через диспатч — единая точка входа для изменений.
// Каждый тип экшена — маленький обработчик в таблице HANDLERS.
// =====================================================================

import { uid, emptyProject, DEPARTMENTS } from "./model.js";
import { newImage, newRow } from "./departments.js";

// Извлекает имя из имени файла для авто-заполнения поля "название".
// "Mac_Quantum_05.jpg" → "Mac Quantum 05"
function guessTag(filename) {
  if (!filename) { return ""; }
  const base = filename.replace(/\.[^.]+$/, "");
  return base.replaceAll(/[_-]+/g, " ").trim();
}

// ---- общие помощники для списков с id ----

const patchById = (list, id, patch) => list.map((item) => (item.id === id ? { ...item, ...patch } : item));
const removeById = (list, id) => list.filter((item) => item.id !== id);

// Переставляет элемент fromId на место toId. null — если id не найдены.
function moveById(list, fromId, toId) {
  const fromIndex = list.findIndex((item) => item.id === fromId);
  const toIndex = list.findIndex((item) => item.id === toId);
  if (fromIndex === -1 || toIndex === -1) { return null; }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

function moveByStep(list, id, step) {
  const index = list.findIndex((item) => item.id === id);
  const target = list[index + step];
  return target ? moveById(list, id, target.id) : null;
}

const newCue = (cueNumber) => ({ id: uid(), num: cueNumber, name: "", info: "", cmd: "", fade: "", trigger: "Go" });

// ---- обработчики по слайсам ----

const withTeam = (state, team) => ({ ...state, meta: { ...state.meta, team } });
const newTeamRow = () => ({ id: uid(), role: "", name: "" });
const withStaff = (state, staff) => ({ ...state, times: { ...state.times, staff } });
const withPlot = (state, which, value) => ({ ...state, plots: { ...state.plots, [which]: value } });

const withDepartment = (state, department, patch) => ({
  ...state,
  departments: {
    ...state.departments,
    [department]: { ...state.departments[department], ...patch },
  },
});

const rowsOf = (state, a) => state.departments[a.department][a.list];

const withRows = (state, a, change) =>
  withDepartment(state, a.department, { [a.list]: change(rowsOf(state, a)) });

const HANDLERS = new Map(Object.entries({
  META: (state, a) => ({ ...state, meta: { ...state.meta, ...a.patch } }),
  TIMES: (state, a) => ({ ...state, times: { ...state.times, ...a.patch } }),
  COMMENTARY: (state, a) => ({ ...state, commentary: a.value }),

  STAFF_ADD: (state) => withStaff(state, [...state.times.staff, { id: uid(), role: "", qty: 1 }]),
  STAFF_UPDATE: (state, a) => withStaff(state, patchById(state.times.staff, a.id, a.patch)),
  STAFF_DELETE: (state, a) => withStaff(state, removeById(state.times.staff, a.id)),

  PLOT_SET: (state, a) => withPlot(state, a.which, a.dataURL),
  PLOT_CLEAR: (state, a) => withPlot(state, a.which, null),

  PHOTOS_ADD: (state, a) => {
    const startOrder = state.photos.length;
    const added = a.items.map((it, index) => ({
      id: uid(), src: it.src, tag: guessTag(it.name), caption: "", order: startOrder + index,
      width: it.width, height: it.height,
    }));
    return { ...state, photos: [...state.photos, ...added] };
  },
  PHOTO_UPDATE: (state, a) => ({ ...state, photos: patchById(state.photos, a.id, a.patch) }),
  PHOTO_DELETE: (state, a) => ({ ...state, photos: removeById(state.photos, a.id) }),
  PHOTOS_CLEAR: (state) => ({ ...state, photos: [] }),
  PHOTO_REORDER: (state, a) => {
    const photos = moveById(state.photos, a.fromId, a.toId);
    return photos ? { ...state, photos: photos.map((p, index) => ({ ...p, order: index })) } : state;
  },

  FIX_ADD: (state) => ({ ...state, fixtures: [...state.fixtures, { id: uid(), type: "", qty: 1, info: "" }] }),
  FIX_UPDATE: (state, a) => ({ ...state, fixtures: patchById(state.fixtures, a.id, a.patch) }),
  FIX_DELETE: (state, a) => ({ ...state, fixtures: removeById(state.fixtures, a.id) }),
  FIX_REORDER: (state, a) => {
    const fixtures = moveById(state.fixtures, a.fromId, a.toId);
    return fixtures ? { ...state, fixtures } : state;
  },

  CUE_ADD: (state) => {
    const nextNumber = state.cues.length > 0
      ? Math.max(...state.cues.map((c) => Number(c.num) || 0)) + 1
      : 1;
    return { ...state, cues: [...state.cues, newCue(nextNumber)] };
  },
  CUE_UPDATE: (state, a) => ({ ...state, cues: patchById(state.cues, a.id, a.patch) }),
  CUE_DELETE: (state, a) => ({ ...state, cues: removeById(state.cues, a.id) }),
  // заменяет весь список cues, генерируя новый внутренний id для key
  CUES_REPLACE: (state, a) => ({
    ...state,
    cues: a.cues.map((c) => ({
      ...newCue(c.num),
      name: c.name || "",
      info: c.info || "",
      cmd: c.cmd || "",
      fade: c.fade || "",
      trigger: c.trigger || "Go",
    })),
  }),

  VIDEO_SETUP: (state, a) => withDepartment(state, "video", {
    setup: { ...state.departments.video.setup, ...a.patch },
  }),
  DEPT_TIME: (state, a) =>
    withDepartment(state, a.department, { time: a.value }),
  DEPT_NOTES: (state, a) =>
    withDepartment(state, a.department, { notes: a.value }),
  DEPT_ROW_ADD: (state, a) => withRows(state, a, (rows) =>
    [...rows, newRow(a.department, a.list)]),
  DEPT_ROW_IMAGES_ADD: (state, a) => withRows(state, a, (rows) =>
    [...rows, ...a.sources.map((source) => newImage(source))]),
  DEPT_ROW_UPDATE: (state, a) => withRows(state, a, (rows) =>
    patchById(rows, a.id, a.patch)),
  DEPT_ROW_DELETE: (state, a) => withRows(state, a, (rows) =>
    removeById(rows, a.id)),
  DEPT_ROW_MOVE: (state, a) => {
    const rows = moveByStep(rowsOf(state, a), a.id, a.step);
    return rows ? withRows(state, a, () => rows) : state;
  },

  TEAM_ADD: (state) => withTeam(state, [...state.meta.team, newTeamRow()]),
  TEAM_UPDATE: (state, a) =>
    withTeam(state, patchById(state.meta.team, a.id, a.patch)),
  TEAM_DELETE: (state, a) => withTeam(state, removeById(state.meta.team, a.id)),
  TEAM_MOVE: (state, a) => {
    const team = moveByStep(state.meta.team, a.id, a.step);
    return team ? withTeam(state, team) : state;
  },

  DEPT_TOGGLE: (state, a) => {
    const off = state.departmentsOff;
    if (off.includes(a.id)) {
      return { ...state, departmentsOff: off.filter((id) => id !== a.id) };
    }
    if (off.length === DEPARTMENTS.length - 1) { return state; }
    return { ...state, departmentsOff: [...off, a.id] };
  },

  RESET: () => emptyProject(),
  REPLACE: (state, a) => ({ ...emptyProject(), ...a.project }),
}));

export function projectReducer(state, action) {
  const handler = HANDLERS.get(action.type);
  return handler ? handler(state, action) : state;
}
