// =====================================================================
// COMPONENT · ВЫПАДАЮЩЕЕ МЕНЮ (кнопка-бургер + список, подменю сбоку)
// =====================================================================
// items — строки списка:
//   { label, onSelect }                   — действие: выполняет и закрывает меню
//   { label, onSelect, checked: boolean } — выбор из группы (тема, шрифт): role=menuitemradio,
//                                           меню остаётся открытым — можно сравнить варианты
//   { id, label, items: [...] }           — пункт с подменю: оно выезжает сбоку (одно за раз)
//   { heading, id }                       — подпись группы (не фокусируется)
//   { separator: true, id }               — разделитель
// Клавиатура (шаблон WAI-ARIA menu): Enter/Space/↓ на кнопке открывают меню,
// ↑ ↓ Home End — по пунктам своего списка, → / Enter / Space на пункте с
// подменю — открыть его и перейти внутрь, ← / Esc в подменю — назад к пункту,
// Esc — закрыть всё и вернуть фокус на кнопку, Tab или клик мимо — закрыть.
// Мышь: наведение или щелчок по пункту открывает его подменю.

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "./cn.js";

const ITEM = "[role=menuitem], [role=menuitemradio]";
const OPEN_KEYS = new Set(["ArrowRight", "Enter", " "]);

// пункты одного списка, без пунктов вложенного подменю
const itemsOf = (list) => [...list.children]
	.map((child) => (child.matches(ITEM) ? child : child.querySelector(`:scope > ${ITEM}`)))
	.filter(Boolean);

function Leaf({ item, onClose }) {
	if (item.separator) { return <div className="menu__sep" role="separator" />; }
	if (item.heading) { return <div className="menu__heading" role="presentation">{item.heading}</div>; }
	const isChoice = item.checked !== undefined;
	return (
		<button
			type="button"
			role={isChoice ? "menuitemradio" : "menuitem"}
			aria-checked={isChoice ? item.checked : undefined}
			className={cn("menu__item", item.checked && "is-checked")}
			tabIndex={-1}
			onClick={() => {
				if (!isChoice) { onClose(); }
				item.onSelect();
			}}
		>
			{item.label}
		</button>
	);
}

// sub — открытое подменю: { id, focus } (focus — перейти внутрь, как с клавиатуры)
function Row({ item, onClose, sub, setSub }) {
	if (!item.items) { return <Leaf item={item} onClose={onClose} />; }
	const open = sub?.id === item.id;
	return (
		<div className="menu__entry" role="none" onPointerEnter={() => { if (!open) { setSub({ id: item.id, focus: false }); } }}>
			<button
				type="button"
				role="menuitem"
				aria-haspopup="menu"
				aria-expanded={open}
				data-sub={item.id}
				className={cn("menu__item", "menu__parent", open && "is-open")}
				tabIndex={-1}
				onClick={() => setSub(open ? null : { id: item.id, focus: false })}
			>
				{item.label}
			</button>
			{open ? (
				<div className="menu__list menu__flyout" role="menu" aria-label={item.label}>
					{item.items.map((child) => <Leaf key={child.id ?? child.label} item={child} onClose={onClose} />)}
				</div>
			) : null}
		</div>
	);
}

export function Menu({ label, items, className }) {
	const [open, setOpen] = useState(false);
	const [sub, setSub] = useState(null);
	const rootRef = useRef(null);
	const buttonRef = useRef(null);
	const listRef = useRef(null);
	const listId = useId();

	const dismiss = () => {
		setOpen(false);
		setSub(null);
	};

	// открылось — фокус на первый пункт; клик мимо меню — закрыть
	useEffect(() => {
		if (open) { itemsOf(listRef.current)[0].focus(); }
		const onPointerDown = (event) => {
			if (open && !rootRef.current.contains(event.target)) { dismiss(); }
		};
		document.addEventListener("pointerdown", onPointerDown);
		return () => document.removeEventListener("pointerdown", onPointerDown);
	}, [open]);

	// подменю открыто с клавиатуры — фокус на его первый пункт
	useEffect(() => {
		if (sub?.focus) { itemsOf(listRef.current.querySelector(".menu__flyout"))[0].focus(); }
	}, [sub]);

	const close = () => {
		dismiss();
		buttonRef.current.focus();
	};

	const closeSub = () => {
		const parent = listRef.current.querySelector(`[data-sub="${CSS.escape(sub.id)}"]`);
		setSub(null);
		parent.focus();
	};

	const onListKeyDown = (event) => {
		const list = event.target.closest("[role=menu]");
		const elements = itemsOf(list);
		const current = elements.indexOf(document.activeElement);
		const target = {
			ArrowDown: (current + 1) % elements.length,
			ArrowUp: (current - 1 + elements.length) % elements.length,
			Home: 0,
			End: elements.length - 1,
		}[event.key];
		if (target !== undefined) {
			event.preventDefault();
			elements[target].focus();
			return;
		}
		const parentId = document.activeElement.dataset.sub;
		if (parentId && OPEN_KEYS.has(event.key)) {
			event.preventDefault();
			setSub({ id: parentId, focus: true });
			return;
		}
		const inFlyout = list !== listRef.current;
		if (inFlyout && (event.key === "ArrowLeft" || event.key === "Escape")) {
			event.preventDefault();
			closeSub();
			return;
		}
		if (event.key === "Escape") {
			event.preventDefault();
			close();
		}
		if (event.key === "Tab") { dismiss(); }
	};

	const onButtonKeyDown = (event) => {
		if (event.key === "ArrowDown") {
			event.preventDefault();
			setOpen(true);
		}
	};

	return (
		<div className={cn("menu", className)} ref={rootRef}>
			<button
				ref={buttonRef}
				type="button"
				className="menu__button"
				aria-label={label}
				aria-haspopup="menu"
				aria-expanded={open}
				aria-controls={open ? listId : undefined}
				onClick={() => {
					setOpen((value) => !value);
					setSub(null);
				}}
				onKeyDown={onButtonKeyDown}
			>
				<span className="menu__burger" aria-hidden="true" />
			</button>
			{open ? (
				<div id={listId} ref={listRef} className="menu__list" role="menu" tabIndex={-1} onKeyDown={onListKeyDown}>
					{items.map((item) => (
						<Row key={item.id ?? item.label} item={item} onClose={dismiss} sub={sub} setSub={setSub} />
					))}
				</div>
			) : null}
		</div>
	);
}
