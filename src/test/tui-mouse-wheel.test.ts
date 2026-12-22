import { describe, expect, it, spyOn } from "bun:test";
import { box, list, scrollabletext } from "neo-neo-bblessed";
import { GenericList } from "../ui/components/generic-list.ts";
import { configureMouseWheel } from "../ui/mouse-wheel.ts";
import { type BoxInterface, createScreen, type ScreenInterface } from "../ui/tui.ts";

type Scrollable = BoxInterface & { childBase: number };

function emit(widget: unknown, event: string, ...args: unknown[]): void {
	(widget as { emit: (event: string, ...args: unknown[]) => void }).emit(event, ...args);
}

function withScreen(run: (screen: ScreenInterface, setTime: (milliseconds: number) => void) => void): void {
	const descriptor = Object.getOwnPropertyDescriptor(process.stdout, "isTTY");
	Object.defineProperty(process.stdout, "isTTY", { configurable: true, value: true });
	const clock = spyOn(performance, "now").mockReturnValue(0);
	const screen = createScreen({ smartCSR: false });
	Object.defineProperty(screen, "width", { configurable: true, value: 100 });
	Object.defineProperty(screen, "height", { configurable: true, value: 30 });
	try {
		run(screen, (milliseconds) => clock.mockReturnValue(milliseconds));
	} finally {
		clock.mockRestore();
		screen.destroy();
		if (descriptor) Object.defineProperty(process.stdout, "isTTY", descriptor);
		else Reflect.deleteProperty(process.stdout, "isTTY");
	}
}

function textPane(screen: ScreenInterface, height = 20): Scrollable {
	const pane = scrollabletext({
		parent: screen,
		width: 80,
		height,
		mouse: true,
		content: Array.from({ length: 200 }, (_, index) => `Line ${index}`).join("\n"),
	}) as Scrollable;
	configureMouseWheel(pane);
	screen.render();
	return pane;
}

describe("TUI mouse wheel", () => {
	it("scrolls text three lines regardless of pane height and coalesces a five-event burst", () => {
		withScreen((screen, setTime) => {
			for (const height of [10, 24]) {
				const pane = textPane(screen, height);
				for (const time of [0, 3, 6, 9, 12]) {
					setTime(time);
					emit(pane, "wheeldown");
				}
				expect(pane.childBase).toBe(3);
				pane.destroy();
			}
		});
	});

	it("keeps continuous input moving once per window, with an inclusive 30 ms boundary", () => {
		withScreen((screen, setTime) => {
			const pane = textPane(screen);
			for (let time = 0; time <= 120; time += 5) {
				setTime(time);
				emit(pane, "wheeldown");
			}
			expect(pane.childBase).toBe(15);
		});
	});

	it("responds to a reversal immediately and clamps at the top", () => {
		withScreen((screen, setTime) => {
			const pane = textPane(screen);
			emit(pane, "wheeldown");
			setTime(1);
			emit(pane, "wheelup");
			expect(pane.childBase).toBe(0);
			setTime(31);
			emit(pane, "wheelup");
			expect(pane.childBase).toBe(0);
		});
	});

	it("uses separate windows for different panes", () => {
		withScreen((screen) => {
			const first = textPane(screen);
			const second = textPane(screen);
			emit(first, "wheeldown");
			emit(second, "wheeldown");
			expect(first.childBase).toBe(3);
			expect(second.childBase).toBe(3);
		});
	});

	it("handles child events once and stops at a nested scrollable pane", () => {
		withScreen((screen, setTime) => {
			const parent = textPane(screen);
			const child = scrollabletext({ parent, width: 50, height: 8, mouse: true, content: parent.content });
			configureMouseWheel(child);
			const label = box({ parent: child, content: "Label", mouse: true });
			emit(label, "wheeldown");
			expect((child as Scrollable).childBase).toBe(3);
			expect(parent.childBase).toBe(0);
			setTime(30);
			emit(child, "wheeldown");
			expect((child as Scrollable).childBase).toBe(6);
			expect(parent.childBase).toBe(0);
		});
	});

	it("replaces both list defaults over items and empty space, without changing keyboard or click selection", () => {
		withScreen((screen, setTime) => {
			const picker = list({
				parent: screen,
				width: 50,
				height: 20,
				mouse: true,
				keys: true,
				items: ["A", "B", "C", "D"],
			});
			configureMouseWheel(picker, (direction) => picker.select((picker.selected ?? 0) + direction));
			emit(picker, "wheeldown");
			expect(picker.selected).toBe(1);
			setTime(30);
			emit(picker, "element wheeldown");
			expect(picker.selected).toBe(2);
			emit(picker, "keypress", "", { name: "up" });
			expect(picker.selected).toBe(1);
			screen.render();
			// Deliver a click through blessed's normal coordinate dispatch to row D.
			emit(screen.program, "mouse", { action: "mousedown", x: 2, y: 3 });
			emit(screen.program, "mouse", { action: "mouseup", x: 2, y: 3 });
			expect(picker.selected).toBe(3);
		});
	});

	it("coalesces queued reports after a slow list selection refresh", () => {
		withScreen((screen, setTime) => {
			const picker = list({
				parent: screen,
				width: 50,
				height: 20,
				mouse: true,
				items: ["A", "B", "C", "D"],
			});
			configureMouseWheel(picker, (direction) => {
				picker.select((picker.selected ?? 0) + direction);
				// The task viewer also rebuilds its detail pane when selection changes.
				setTime(40);
			});
			emit(picker, "wheeldown");
			setTime(43);
			emit(picker, "wheeldown");
			expect(picker.selected).toBe(1);
		});
	});

	it("moves grouped task lists by one logical item, skips headings and clamps at boundaries", () => {
		withScreen((screen, setTime) => {
			const selected: number[] = [];
			const tasks = new GenericList({
				parent: screen,
				items: [
					{ id: "A", group: "One" },
					{ id: "B", group: "Two" },
				],
				groupBy: (item) => item.group,
				itemRenderer: (item) => item.id,
				onHighlight: (_item, index) => selected.push(index),
				showHelp: false,
			});
			const widget = tasks.getListBox();
			emit(widget, "element wheeldown");
			expect(tasks.getSelectedIndex()).toBe(1);
			expect(selected.at(-1)).toBe(1);
			setTime(30);
			emit(widget, "wheeldown");
			expect(tasks.getSelectedIndex()).toBe(1);
			emit(widget, "wheelup");
			expect(tasks.getSelectedIndex()).toBe(0);
			tasks.destroy();
		});
	});
});
