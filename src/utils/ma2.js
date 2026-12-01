const MA2_XML_NAMESPACE = "http://schemas.malighting.de/grandma2/xml/MA";
const PARSE_ERROR_LENGTH = 200;

const firstChild = (element, name) =>
	element.getElementsByTagNameNS(MA2_XML_NAMESPACE, name)[0];

const allChildren = (element, name) =>
	element.getElementsByTagNameNS(MA2_XML_NAMESPACE, name);

const trimmedText = (node) => (node.textContent || "").trim();

function getCueInfoText(cueElement) {
	const itemsElement = firstChild(cueElement, "InfoItems");
	if (!itemsElement) { return ""; }
	const infoElement = firstChild(itemsElement, "Info");
	if (!infoElement) { return ""; }
	return [...infoElement.childNodes]
		.filter((node) => node.nodeType === Node.TEXT_NODE)
		.map((node) => trimmedText(node))
		.filter(Boolean)
		.join(" ")
		.trim();
}

function getCueCmd(cueElement) {
	for (const partElement of allChildren(cueElement, "CuePart")) {
		const macroText = firstChild(partElement, "macro_text");
		if (macroText && trimmedText(macroText)) {
			return macroText.textContent.trim();
		}
	}
	return "";
}

function readCueNumber(cueElement) {
	const numberElement = firstChild(cueElement, "Number");
	if (!numberElement) { return null; }
	const cueNumber = Number(numberElement.getAttribute("number"));
	return Number.isNaN(cueNumber) ? null : cueNumber;
}

function readFade(cueElement) {
	const partElement = firstChild(cueElement, "CuePart");
	const fade = partElement ? partElement.getAttribute("basic_fade") : null;
	return fade ? String(Number(fade)) : "";
}

function readTrigger(cueElement) {
	const triggerElement = firstChild(cueElement, "Trigger");
	const type = triggerElement ? triggerElement.getAttribute("type") : null;
	if (!type) { return "Go"; }
	if (type === "Time") {
		const data = triggerElement.getAttribute("data_f") || "";
		return data ? `Time ${data}` : "Time";
	}
	return type;
}

function parseCue(cueElement) {
	if (cueElement.getAttribute("xsi:nil") === "true") { return null; }
	const cueNumber = readCueNumber(cueElement);
	if (cueNumber === null) { return null; }
	const remark = getCueInfoText(cueElement);
	return {
		num: cueNumber,
		name: remark,
		info: remark,
		cmd: getCueCmd(cueElement),
		fade: readFade(cueElement),
		trigger: readTrigger(cueElement),
	};
}

function readChannel(dataElement) {
	const channelElement = firstChild(dataElement, "Channel");
	const valueElement = firstChild(dataElement, "Value");
	return {
		fixtureId: channelElement?.getAttribute("fixture_id"),
		attribute: channelElement?.getAttribute("attribute_name"),
		valueElement,
	};
}

function channelsOf(fixtureMap, fixtureId) {
	if (!fixtureMap.has(fixtureId)) {
		fixtureMap.set(fixtureId, { id: fixtureId, channels: new Map() });
	}
	return fixtureMap.get(fixtureId).channels;
}

function collectFirstChannelValues(cueElement, fixtureMap) {
	for (const dataElement of allChildren(cueElement, "CueData")) {
		const { fixtureId, attribute, valueElement } = readChannel(dataElement);
		if (valueElement && fixtureId && attribute) {
			const channels = channelsOf(fixtureMap, fixtureId);
			if (!channels.has(attribute)) {
				channels.set(attribute, trimmedText(valueElement));
			}
		}
	}
}

const fixtureList = (fixtureMap) => [...fixtureMap.values()]
	.map((fixture) => ({
		id: fixture.id,
		channels: [...fixture.channels.entries()]
			.map(([attribute, value]) => ({ attr: attribute, value })),
	}))
	.toSorted((first, second) => Number(first.id) - Number(second.id));

const failed = (warning) => ({ cues: [], fixtures: [], warnings: [warning] });

export function parseMA2(xmlText) {
	if (!xmlText || typeof xmlText !== "string") {
		return failed({ code: "empty" });
	}
	const xml = new DOMParser().parseFromString(xmlText, "application/xml");
	const parseError = xml.querySelector("parsererror");
	if (parseError) {
		const detail = parseError.textContent.slice(0, PARSE_ERROR_LENGTH);
		return failed({ code: "invalidXml", detail });
	}
	const cueElements = [...allChildren(xml, "Cue")];
	const cues = [];
	const fixtureMap = new Map();
	for (const cueElement of cueElements) {
		const cue = parseCue(cueElement);
		if (cue) {
			cues.push(cue);
			collectFirstChannelValues(cueElement, fixtureMap);
		}
	}
	const warnings = cueElements.length === 0 ? [{ code: "noCues" }] : [];
	return {
		cues: cues.toSorted((first, second) => first.num - second.num),
		fixtures: fixtureList(fixtureMap),
		warnings,
	};
}
