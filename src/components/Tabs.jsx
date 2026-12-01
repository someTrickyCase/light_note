import { useRef } from "react";
import { cn } from "./cn.js";

const WRAPPING_KEY_MOVES = {
	ArrowRight: (index) => index + 1,
	ArrowLeft: (index) => index - 1,
	Home: () => 0,
	End: (_index, count) => count - 1,
};

export function Tabs({ label, idPrefix, tabs, active, onChange, className }) {
	const listRef = useRef(null);

	const onKeyDown = (event) => {
		const move = WRAPPING_KEY_MOVES[event.key];
		if (!move) { return; }
		event.preventDefault();
		const count = tabs.length;
		const current = tabs.findIndex((tab) => tab.id === active);
		const next = tabs[(move(current, count) + count) % count];
		onChange(next.id);
		listRef.current.querySelector(`#${idPrefix}-tab-${next.id}`).focus();
	};

	return (
		<div
			ref={listRef}
			role="tablist"
			aria-label={label}
			className={cn("tabs", className)}
		>
			{tabs.map((tab) => {
				const selected = tab.id === active;
				return (
					<button
						key={tab.id}
						type="button"
						role="tab"
						id={`${idPrefix}-tab-${tab.id}`}
						aria-selected={selected}
						aria-controls={`${idPrefix}-panel-${tab.id}`}
						tabIndex={selected ? 0 : -1}
						className={cn("tabs__tab", selected && "is-on")}
						onClick={() => onChange(tab.id)}
						onKeyDown={onKeyDown}
					>
						{tab.label}
					</button>
				);
			})}
		</div>
	);
}
