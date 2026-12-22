import { formatStoredDateForDisplay } from "./stored-date-display.ts";
import { formatUtcDateForDisplay, type UtcDateDisplayOptions } from "./utc-date-display.ts";

export function validateDisplayTimezone(value: unknown): asserts value is string {
	if (value === "local") return;
	if (typeof value === "string" && value && !/^[+-]/.test(value)) {
		try {
			new Intl.DateTimeFormat("en", { timeZone: value });
			return;
		} catch {
			// Report the same configuration diagnostic for every unsupported zone.
		}
	}
	throw new Error(
		`Invalid display_timezone: ${JSON.stringify(value)}. Use UTC, local, or an IANA timezone such as Asia/Singapore.`,
	);
}

export type TerminalDateDisplayOptions = UtcDateDisplayOptions & { displayTimezone?: string };

/** Convert only timestamp displays; storage and date-only calendar values keep their UTC contract. */
export function formatTerminalDateForDisplay(
	dateStr: string | undefined,
	options: TerminalDateDisplayOptions = {},
): string {
	const zone = options.displayTimezone ?? "UTC";
	const canonical = formatUtcDateForDisplay(dateStr);
	if (zone === "UTC" || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(canonical)) {
		return formatUtcDateForDisplay(dateStr, options);
	}
	const timeZone = zone === "local" ? Intl.DateTimeFormat().resolvedOptions().timeZone : zone;
	const display = formatStoredDateForDisplay(canonical, { dateFormat: options.dateFormat, displayTimezone: timeZone });
	if (!display.title) return formatUtcDateForDisplay(dateStr, options);
	return `${display.text} (${timeZone})`;
}
