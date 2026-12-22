import type React from "react";
import { formatStoredDateForCompactDisplay, formatStoredDateForDisplay } from "../../utils/stored-date-display";
import { useI18n } from "../contexts/I18nContext";
import { useDisplayTimezone } from "../contexts/ProjectContext";

interface StoredDateProps {
	value?: string;
	dateFormat?: string;
	displayTimezone?: string;
	/** Dense lists render recent values relatively ("today", "3d ago"). */
	compact?: boolean;
	className?: string;
}

/**
 * Renders a stored UTC date as local time with the canonical UTC value on hover, in the mono face.
 * Every web surface showing a stored date goes through this, so no component converts on its own.
 */
const StoredDate: React.FC<StoredDateProps> = ({ value, dateFormat, displayTimezone, compact = false, className }) => {
	const { locale } = useI18n();
	const projectTimezone = useDisplayTimezone();
	const options = { dateFormat, displayTimezone: displayTimezone ?? projectTimezone, locale };
	const { text, title } = compact
		? formatStoredDateForCompactDisplay(value, options)
		: formatStoredDateForDisplay(value, options);

	return (
		<span className={className ? `font-mono ${className}` : "font-mono"} title={title}>
			{text}
		</span>
	);
};

export default StoredDate;
