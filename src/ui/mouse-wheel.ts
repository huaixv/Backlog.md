import type { BoxInterface, ScreenInterface } from "./tui.ts";

const WHEEL_WINDOW_MS = 30;
const TEXT_WHEEL_LINES = 3;

type WheelDirection = -1 | 1;

/**
 * Replace the default half-page and two-item wheel handlers after constructing a
 * widget. Lists supply logical item navigation; text panes scroll three lines.
 */
export function configureMouseWheel(widget: BoxInterface, move?: (direction: WheelDirection) => void): void {
	const scrollable = widget as BoxInterface & {
		removeAllListeners(event: string): void;
		scroll(lines: number): void;
		screen: ScreenInterface;
	};
	let lastDirection: WheelDirection | undefined;
	let lastHandledAt = Number.NEGATIVE_INFINITY;

	const handleWheel = (direction: WheelDirection) => {
		const now = performance.now();
		// Throttle accepted movement so continuous input keeps advancing.
		// Direction reversals respond immediately, even within the same window.
		if (direction !== lastDirection || now - lastHandledAt >= WHEEL_WINDOW_MS) {
			lastDirection = direction;
			if (move) {
				move(direction);
			} else {
				scrollable.scroll(direction * TEXT_WHEEL_LINES);
			}
			scrollable.screen.render();
			// Slow detail refreshes must not admit queued reports from the same burst.
			lastHandledAt = performance.now();
		}
		// A nested viewport must not also scroll its parent.
		return false;
	};

	for (const event of ["wheelup", "element wheelup", "wheeldown", "element wheeldown"]) {
		scrollable.removeAllListeners(event);
		widget.on(event, () => handleWheel(event.endsWith("wheelup") ? -1 : 1));
	}
}
