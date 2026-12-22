import { DEFAULT_STATUSES } from "../constants/index.ts";
import type { StatusStyles } from "../types/index.ts";
import { isTerminalStatus } from "../utils/terminal-status.ts";

export interface StatusStyle {
	icon: string;
	color: string;
}

/**
 * Get the icon and color for a given status
 * @param status - The task status
 * @returns The icon and color for the status
 */
export function getStatusStyle(
	status: string,
	completed = isTerminalStatus(status, DEFAULT_STATUSES),
	styles?: StatusStyles,
): StatusStyle {
	const statusMap: Record<string, StatusStyle> = {
		"in progress": { icon: "◒", color: "yellow" },
		blocked: { icon: "●", color: "red" },
		"to do": { icon: "○", color: "default" },
		review: { icon: "◆", color: "blue" },
		testing: { icon: "▣", color: "cyan" },
	};

	const key = status.trim().toLowerCase();
	let builtin: StatusStyle = { icon: "○", color: "default" };
	if (completed) {
		builtin = { icon: "✔", color: "green" };
	} else if (Object.hasOwn(statusMap, key)) {
		builtin = statusMap[key] ?? builtin;
	}
	const configured = Object.entries(styles ?? {}).find(([name]) => name.trim().toLowerCase() === key)?.[1];
	return { icon: configured?.icon ?? builtin.icon, color: configured?.color ?? builtin.color };
}

/**
 * Get just the icon for a status
 * @param status - The task status
 * @returns The icon for the status
 */
export function getStatusIcon(status: string, completed?: boolean, styles?: StatusStyles): string {
	return getStatusStyle(status, completed, styles).icon;
}

/**
 * Wrap text in blessed color tags. "default" emits {default-fg} (SGR 39 = terminal default).
 * Returns text as-is if color is empty.
 */
export function wrapStatusColor(text: string, color: string): string {
	return color ? `{${color}-fg}${text}{/}` : text;
}

/**
 * Format a status with its icon
 * @param status - The task status
 * @returns The formatted status string with icon
 */
export function formatStatusWithIcon(status: string, completed?: boolean, styles?: StatusStyles): string {
	const style = getStatusStyle(status, completed, styles);
	return `${style.icon} ${status}`;
}

export function formatColoredStatus(status: string, completed: boolean, styles?: StatusStyles): string {
	const { icon, color } = getStatusStyle(status, completed, styles);
	return wrapStatusColor(`${icon} ${status}`, color);
}
