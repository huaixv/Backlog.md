import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { $ } from "bun";
import { Core } from "../core/backlog.ts";
import { getTestCliPath } from "./test-cli.ts";
import { createTestDirOutsideRepository, initializeFilesystemTestProject, safeCleanup } from "./test-utils.ts";

const CLI_PATH = getTestCliPath();
let root: string;
let core: Core;

beforeEach(async () => {
	root = await createTestDirOutsideRepository("display-timezone");
	core = new Core(root);
	await initializeFilesystemTestProject(core, "Timezone example");
	await core.createTask(
		{
			id: "TASK-1",
			title: "Stored instant",
			status: "To Do",
			assignee: [],
			labels: [],
			dependencies: [],
			createdDate: "2026-11-10T23:30:00Z",
			updatedDate: "2026-11-11T00:30:00Z",
			dueDate: "2026-11-12",
		},
		false,
	);
});

afterEach(async () => {
	await safeCleanup(root);
});

async function viewTask(...args: string[]): Promise<string> {
	const result = await $`${process.execPath} ${CLI_PATH} task view TASK-1 ${args}`
		.cwd(root)
		.env({ ...process.env, TZ: "Asia/Singapore" })
		.quiet();
	return result.stdout.toString();
}

describe("display timezone across configuration and task output", () => {
	it("changes task display across midnight without rewriting storage or JSON instants", async () => {
		const config = await core.filesystem.loadConfig();
		if (!config) throw new Error("Expected the config");
		const task = await core.filesystem.loadTask("TASK-1");
		if (!task) throw new Error("Expected the task");
		const path = await core.filesystem.saveTask(task);
		const original = await Bun.file(path).text();
		const cases = [
			{ zone: undefined, expected: "2026-11-10 23:30 (UTC)" },
			{ zone: "UTC", expected: "2026-11-10 23:30 (UTC)" },
			{ zone: "local", expected: "2026-11-11 07:30 (Asia/Singapore)" },
			{ zone: "Asia/Singapore", expected: "2026-11-11 07:30 (Asia/Singapore)" },
			{ zone: "America/New_York", expected: "2026-11-10 18:30 (America/New_York)" },
		];
		for (const { zone, expected } of cases) {
			await core.filesystem.saveConfig({ ...config, dateFormat: "dd/mm/yyyy", displayTimezone: zone });
			const output = await viewTask("--plain");
			expect(output).toContain(`Created: ${expected}`);
			expect(output).toContain("Due: 2026-11-12");
			const json = await viewTask("--json");
			expect(json).toContain("2026-11-10T23:30:00Z");
			expect(json).toContain("2026-11-11T00:30:00Z");
			expect(await Bun.file(path).text()).toBe(original);
		}
	});

	it("uses the zone offset at the stored instant across daylight-saving changes", async () => {
		const config = await core.filesystem.loadConfig();
		if (!config) throw new Error("Expected the config");
		await core.filesystem.saveConfig({ ...config, displayTimezone: "America/New_York" });
		const cases = [
			["2026-03-08T06:59:00Z", "2026-03-08 01:59"],
			["2026-03-08T07:01:00Z", "2026-03-08 03:01"],
			["2026-11-01T05:30:00Z", "2026-11-01 01:30"],
			["2026-11-01T06:30:00Z", "2026-11-01 01:30"],
		];
		for (const [createdDate, expected] of cases) {
			const task = await core.filesystem.loadTask("TASK-1");
			if (!task || !createdDate) throw new Error("Expected the task and timestamp");
			await core.filesystem.saveTask({ ...task, createdDate });
			expect(await viewTask("--plain")).toContain(`Created: ${expected} (America/New_York)`);
		}
	});

	it("rejects invalid YAML timezone values and invalid programmatic saves", async () => {
		const config = await core.filesystem.loadConfig();
		if (!config) throw new Error("Expected the config");
		const path = core.filesystem.configFilePath;
		const original = await Bun.file(path).text();
		for (const value of ['"Mars/Olympus"', '"+08:00"', "[]", "null", '""']) {
			await Bun.write(path, `${original}\ndisplay_timezone: ${value}\n`);
			core.filesystem.invalidateConfigCache();
			await expect(core.filesystem.loadConfig()).rejects.toThrow("display_timezone");
		}
		await Bun.write(path, original);
		core.filesystem.invalidateConfigCache();
		await expect(core.filesystem.saveConfig({ ...config, displayTimezone: "Mars/Olympus" })).rejects.toThrow(
			"display_timezone",
		);
		expect(await Bun.file(path).text()).toBe(original);
	});
});
