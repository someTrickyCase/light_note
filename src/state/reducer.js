import { uid, emptyProject, DEPARTMENTS } from "./model.js";
import { newImage, newRow } from "./departments.js";
import { newFixture } from "./fixtures.js";

function tagFromFileName(filename) {
  if (!filename) { return ""; }
  const base = filename.replace(/\.[^.]+$/, "");
  return base.replaceAll(/[_-]+/g, " ").trim();
}

const patchById = (list, id, patch) =>
  list.map((item) => (item.id === id ? { ...item, ...patch } : item));
const removeById = (list, id) => list.filter((item) => item.id !== id);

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

const newCue = (cueNumber) => ({
  id: uid(), num: cueNumber, name: "", info: "", cmd: "", fade: "",
  trigger: "Go",
});

const toNewCue = (cue) => ({
  ...newCue(cue.num),
  name: cue.name || "",
  info: cue.info || "",
  cmd: cue.cmd || "",
  fade: cue.fade || "",
  trigger: cue.trigger || "Go",
});

const nextCueNumber = (cues) => (cues.length > 0
  ? Math.max(...cues.map((cue) => Number(cue.num) || 0)) + 1
  : 1);

const newPhotos = (state, items) => items.map((item, index) => ({
  id: uid(), src: item.src, tag: tagFromFileName(item.name), caption: "",
  order: state.photos.length + index, width: item.width, height: item.height,
}));

const withOrder = (photos) =>
  photos.map((photo, index) => ({ ...photo, order: index }));

const withTeam = (state, team) => ({ ...state, meta: { ...state.meta, team } });
const newTeamRow = () => ({ id: uid(), role: "", name: "" });
const withStaff = (state, staff) =>
  ({ ...state, times: { ...state.times, staff } });
const withPlot = (state, which, value) =>
  ({ ...state, plots: { ...state.plots, [which]: value } });
const withPhotos = (state, photos) => ({ ...state, photos });
const withFixtures = (state, fixtures) => ({ ...state, fixtures });
const withCues = (state, cues) => ({ ...state, cues });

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

  STAFF_ADD: (state) => withStaff(state,
    [...state.times.staff, { id: uid(), role: "", qty: 1 }]),
  STAFF_UPDATE: (state, a) =>
    withStaff(state, patchById(state.times.staff, a.id, a.patch)),
  STAFF_DELETE: (state, a) =>
    withStaff(state, removeById(state.times.staff, a.id)),

  PLOT_SET: (state, a) => withPlot(state, a.which, a.dataURL),
  PLOT_CLEAR: (state, a) => withPlot(state, a.which, null),

  PHOTOS_ADD: (state, a) =>
    withPhotos(state, [...state.photos, ...newPhotos(state, a.items)]),
  PHOTO_UPDATE: (state, a) =>
    withPhotos(state, patchById(state.photos, a.id, a.patch)),
  PHOTO_DELETE: (state, a) =>
    withPhotos(state, removeById(state.photos, a.id)),
  PHOTOS_CLEAR: (state) => withPhotos(state, []),
  PHOTO_REORDER: (state, a) => {
    const photos = moveById(state.photos, a.fromId, a.toId);
    return photos ? withPhotos(state, withOrder(photos)) : state;
  },

  FIX_ADD: (state) =>
    withFixtures(state, [...state.fixtures, newFixture()]),
  FIX_UPDATE: (state, a) =>
    withFixtures(state, patchById(state.fixtures, a.id, a.patch)),
  FIX_REPLACE: (state, a) => withFixtures(state, a.fixtures),
  FIX_DELETE: (state, a) =>
    withFixtures(state, removeById(state.fixtures, a.id)),
  FIX_MOVE: (state, a) => {
    const fixtures = moveByStep(state.fixtures, a.id, a.step);
    return fixtures ? withFixtures(state, fixtures) : state;
  },

  CUE_ADD: (state) =>
    withCues(state, [...state.cues, newCue(nextCueNumber(state.cues))]),
  CUE_UPDATE: (state, a) =>
    withCues(state, patchById(state.cues, a.id, a.patch)),
  CUE_DELETE: (state, a) => withCues(state, removeById(state.cues, a.id)),
  CUES_REPLACE: (state, a) =>
    withCues(state, a.cues.map((cue) => toNewCue(cue))),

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
