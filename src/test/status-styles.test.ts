import { afterEach, describe, expect, it } from "bun:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { formatConfigGetValue } from "../core/config-schema.ts";
import { FileSystem } from "../file-system/operations.ts";
import { getStatusStyle } from "../ui/status-icon.ts";

const directories: string[] = [];
afterEach(async () => {
	await Promise.all(directories.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

describe("configured status styles", () => {
	it("loads block and inline YAML overrides and preserves them through config saves", async () => {
		const root = await mkdtemp(join(tmpdir(), "status-styles-"));
		directories.push(root);
		const filesystem = new FileSystem(root);
		await filesystem.ensureBacklogStructure();
		const config = filesystem.parseConfig(
			"project_name: Example\nstatuses: [To Do, Needs you, Merged]\nstatus_styles:\n  Needs you: {color: MAGENTA, icon: ◉}\n  Paused:\n    color: gray\n    icon: ‖\n",
		);
		expect(config).toMatchObject({
			statusStyles: { "needs you": { color: "magenta", icon: "◉" }, paused: { color: "gray", icon: "‖" } },
		});
		await filesystem.saveConfig(config);
		filesystem.invalidateConfigCache();
		expect(await filesystem.loadConfig()).toMatchObject({ statusStyles: config.statusStyles });
	});

	it.each([
		["direct", "status_styles:\n  Ready: {icon: A}\n  Ready: {icon: B}\n"],
		["aliased", "palette: &palette\n  Ready: {icon: A}\n  Ready: {icon: B}\nstatus_styles: *palette\n"],
	])("rejects repeated names in a %s YAML status mapping", (_description, yaml) => {
		const filesystem = new FileSystem("/tmp/status-style-validation");
		expect(() => filesystem.parseConfig(`project_name: Example\n${yaml}`)).toThrow("status_styles");
	});

	it.each([
		["a sequence instead of a map", []],
		["an empty status name", { " ": { icon: "!" } }],
		["case-insensitive duplicate names", { Ready: {}, ready: {} }],
		["a scalar instead of an entry", { Ready: "cyan" }],
		["an unsupported entry field", { Ready: { colour: "cyan" } }],
		["an unsupported color", { Ready: { color: "black" } }],
		["a nontext icon", { Ready: { icon: 7 } }],
		["an empty icon", { Ready: { icon: " " } }],
		["terminal control characters", { Ready: { icon: "\u001b[31m!" } }],
		["terminal markup", { Ready: { icon: "{red-fg}!" } }],
	])("rejects %s with a config diagnostic", (_description, value) => {
		const filesystem = new FileSystem("/tmp/status-style-validation");
		expect(() => filesystem.parseConfig(`project_name: Example\nstatus_styles: ${JSON.stringify(value)}\n`)).toThrow(
			"status_styles",
		);
	});

	it("preserves per-field defaults and configured terminal-status semantics", () => {
		const styles = { " Needs You ": { icon: "!" }, merged: { color: "magenta" }, done: { icon: "D" } } as const;
		expect(getStatusStyle("needs you", false, styles)).toEqual({ icon: "!", color: "default" });
		expect(getStatusStyle("MERGED", true, styles)).toEqual({ icon: "✔", color: "magenta" });
		expect(getStatusStyle("Done", false, styles)).toEqual({ icon: "D", color: "default" });
		expect(getStatusStyle("In Progress", false, styles)).toEqual({ icon: "◒", color: "yellow" });
		expect(getStatusStyle("Unknown", false, styles)).toEqual({ icon: "○", color: "default" });
	});

	it("keeps custom styles and their comments through an unrelated config save", async () => {
		const root = await mkdtemp(join(tmpdir(), "status-style-browser-save-"));
		directories.push(root);
		const filesystem = new FileSystem(root);
		await filesystem.ensureBacklogStructure();
		const path = join(root, "backlog/config.yml");
		await writeFile(
			path,
			"project_name: Example\n# my status palette\nstatus_styles:\n  review: {color: magenta, icon: ◉} # keep this\n",
		);
		const current = await filesystem.loadConfig();
		if (!current) throw new Error("Missing test config");
		const updated = { ...current, projectName: "Renamed" };
		await filesystem.saveConfig(updated);
		filesystem.invalidateConfigCache();
		expect(await filesystem.loadConfig()).toMatchObject({ statusStyles: current.statusStyles });
		expect(formatConfigGetValue(updated, "statusStyles")).toMatchObject({
			ok: true,
			output: JSON.stringify(current.statusStyles),
		});
		const saved = await readFile(path, "utf8");
		expect(saved).toContain("# my status palette");
		expect(saved).toContain("review: {color: magenta, icon: ◉} # keep this");
	});
});
