import { STATUS_COLORS, type StatusColor, type StatusStyles } from "../types/index.ts";

/** Validate both YAML input and programmatic config saves before persisting. */
export function normalizeStatusStyles(value: unknown): StatusStyles | undefined {
	if (value === undefined || value === null) return undefined;
	if (typeof value !== "object" || Array.isArray(value)) {
		throw new Error("status_styles must be a mapping of status names to {color, icon}");
	}
	const styles: StatusStyles = Object.create(null);
	for (const [name, entry] of Object.entries(value)) {
		const key = name.trim().toLowerCase();
		if (!key || Object.hasOwn(styles, key))
			throw new Error(`status_styles has an empty or duplicate status name: ${name}`);
		if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
			throw new Error(`status_styles.${name} must be a mapping with color and/or icon`);
		}
		const { color, icon, ...unknown } = entry;
		if (Object.keys(unknown).length) throw new Error(`status_styles.${name} accepts only color and icon`);
		const style: StatusStyles[string] = {};
		if (color !== undefined) {
			const normalized = typeof color === "string" ? color.trim().toLowerCase() : "";
			if (!STATUS_COLORS.includes(normalized as StatusColor)) {
				throw new Error(
					`Unknown color ${JSON.stringify(color)} in status_styles.${name}. Allowed colors: ${STATUS_COLORS.join(", ")}`,
				);
			}
			style.color = normalized as StatusColor;
		}
		if (icon !== undefined) {
			// biome-ignore lint/suspicious/noControlCharactersInRegex: Icons cannot inject terminal controls.
			if (typeof icon !== "string" || !icon.trim() || /[\x00-\x1f\x7f-\x9f{}]/.test(icon)) {
				throw new Error(`status_styles.${name}.icon must be nonempty text without control characters or braces`);
			}
			style.icon = icon;
		}
		styles[key] = style;
	}
	return styles;
}
