import { useEffect, useRef } from "react";
import { Button } from "./Button.jsx";
import { cn } from "./cn.js";

function openModalOnFirstChoice(dialog) {
	dialog.showModal();
	dialog.querySelector(".choice-dialog__actions > button").focus();
}

function closeThroughOwnerOnEscape(dialog, onCancel) {
	const onDialogCancel = (event) => {
		event.preventDefault();
		onCancel();
	};
	dialog.addEventListener("cancel", onDialogCancel);
	return () => dialog.removeEventListener("cancel", onDialogCancel);
}

export function ChoiceDialog({
	open,
	title,
	children,
	choices,
	cancelLabel,
	onCancel,
	className,
}) {
	const ref = useRef(null);

	useEffect(() => {
		const dialog = ref.current;
		if (open && !dialog.open) { openModalOnFirstChoice(dialog); }
		if (!open && dialog.open) { dialog.close(); }
	}, [open]);

	useEffect(
		() => closeThroughOwnerOnEscape(ref.current, onCancel),
		[onCancel]
	);

	return (
		<dialog
			ref={ref}
			className={cn("choice-dialog", className)}
			aria-labelledby="choice-dialog-title"
		>
			{open ? (
				<>
					<h2 id="choice-dialog-title" className="choice-dialog__title">
						{title}
					</h2>
					<div className="choice-dialog__body">{children}</div>
					<div className="choice-dialog__actions">
						{choices.map((choice) => (
							<Button
								key={choice.label}
								variant={choice.variant}
								size="sm"
								onClick={choice.onSelect}
								disabled={choice.disabled}
							>
								{choice.label}
							</Button>
						))}
						<Button variant="ghost" size="sm" onClick={onCancel}>
							{cancelLabel}
						</Button>
					</div>
				</>
			) : null}
		</dialog>
	);
}
