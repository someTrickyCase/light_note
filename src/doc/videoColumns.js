const LONG_TEXT = new Set(["shows", "notes"]);

export const VIDEO_CUE_COLUMNS = [
	"num", "lxCue", "moment", "shows", "source",
	"output", "fadeIn", "length", "trigger", "notes",
].map((key) => ({ key, long: LONG_TEXT.has(key) }));
