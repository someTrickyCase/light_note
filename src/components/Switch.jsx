import { cn } from "./cn.js";

// Переключатель на два положения. Весь контрол — одна кнопка с role="switch":
// щелчок в любом месте переключает, Space/Enter работают сами (родная <button>).
// offText / onText — подписи по краям (например RU | EN), только для глаз:
// экранный диктор читает label и состояние «вкл / выкл».
export function Switch({ checked, onChange, label, offText, onText, className }) {
	return (
		<button
			type="button"
			role="switch"
			aria-checked={checked}
			aria-label={label}
			className={cn("switch", checked && "is-on", className)}
			onClick={() => onChange(!checked)}
		>
			{offText ? <span className={cn("switch__side", !checked && "is-active")} aria-hidden="true">{offText}</span> : null}
			<span className="switch__track"><span className="switch__thumb" /></span>
			{onText ? <span className={cn("switch__side", checked && "is-active")} aria-hidden="true">{onText}</span> : null}
		</button>
	);
}
