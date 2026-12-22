import { afterEach, beforeEach, expect, it, setSystemTime } from "bun:test";
import { JSDOM } from "jsdom";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import type { BacklogConfig } from "../types/index.ts";
import DecisionLog from "../web/components/DecisionLog.tsx";
import DocumentationIndex from "../web/components/DocumentationIndex.tsx";
import RecordInspectPanel from "../web/components/RecordInspectPanel.tsx";
import StoredDate from "../web/components/StoredDate.tsx";
import { BrowserAccessProvider } from "../web/contexts/BrowserAccessContext.tsx";
import { DisplayTimezoneProvider, ProjectProvider } from "../web/contexts/ProjectContext.tsx";
import { ThemeProvider } from "../web/contexts/ThemeContext.tsx";

const browserGlobals = ["window", "document", "localStorage"];
let originalGlobals: Map<string, PropertyDescriptor | undefined>;
let dom: JSDOM;

beforeEach(() => {
	originalGlobals = new Map(browserGlobals.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
	dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "http://localhost" });
	globalThis.window = dom.window as unknown as Window & typeof globalThis;
	globalThis.document = dom.window.document as unknown as Document;
	globalThis.localStorage = dom.window.localStorage;
});

afterEach(() => {
	dom.window.close();
	for (const [name, descriptor] of originalGlobals) {
		if (descriptor) Object.defineProperty(globalThis, name, descriptor);
		else Reflect.deleteProperty(globalThis, name);
	}
});

const config: BacklogConfig = {
	projectName: "Timezone example",
	statuses: ["To Do", "Done"],
	labels: [],
	dateFormat: "yyyy-mm-dd",
};

it("renders project timestamps in the configured zone while retaining the canonical UTC hover", () => {
	const markup = renderToStaticMarkup(
		<ProjectProvider config={{ ...config, displayTimezone: "Asia/Singapore" }}>
			<StoredDate value="2026-11-10T23:30:00Z" />
			<StoredDate value="2026-11-10T23:30:00Z" displayTimezone="America/New_York" />
			<StoredDate value="2026-11-12" />
		</ProjectProvider>,
	);
	expect(markup).toContain('title="2026-11-10 23:30 (UTC)"');
	expect(markup).toContain(">2026-11-11 07:30</span>");
	expect(markup).toContain(">2026-11-10 18:30</span>");
	expect(markup).toContain('<span class="font-mono">2026-11-12</span>');
});

it("keeps independently configured projects separate when rendering their stored dates", () => {
	const markup = renderToStaticMarkup(
		<>
			<ProjectProvider config={{ ...config, displayTimezone: "UTC" }}>
				<StoredDate value="2026-11-10T23:30:00Z" />
			</ProjectProvider>
			<ProjectProvider config={{ ...config, displayTimezone: "Asia/Singapore" }}>
				<StoredDate value="2026-11-10T23:30:00Z" />
			</ProjectProvider>
		</>,
	);
	expect(markup).toContain(">2026-11-10 23:30</span>");
	expect(markup).toContain(">2026-11-11 07:30</span>");
});

it("uses record response metadata for workspace inspection panels outside project context", () => {
	const doc = {
		id: "doc-1",
		title: "Zone guide",
		path: "doc-1.md",
		createdDate: "2026-11-10T23:30:00Z",
		rawContent: "",
		displayTimezone: "Asia/Singapore",
	};
	const decision = {
		id: "decision-1",
		title: "Zone choice",
		date: doc.createdDate,
		status: "accepted",
		context: "",
		decision: "",
		consequences: "",
		rawContent: "",
		displayTimezone: "Asia/Singapore",
	};
	for (const location of ["/workspace/documentation?doc=doc-1", "/workspace/decisions?decision=decision-1"]) {
		const markup = renderToStaticMarkup(
			<MemoryRouter initialEntries={[location]}>
				<BrowserAccessProvider workspaceRecords>
					<ThemeProvider>
						<RecordInspectPanel docs={[doc]} decisions={[decision]} />
					</ThemeProvider>
				</BrowserAccessProvider>
			</MemoryRouter>,
		);
		expect(markup).toContain('title="2026-11-10 23:30 (UTC)"');
		expect(markup).toContain(">2026-11-11 07:30</span>");
	}
});

it("counts relative dates using the configured calendar day", () => {
	setSystemTime(new Date("2026-11-10T23:00:00Z"));
	try {
		const markup = renderToStaticMarkup(
			<>
				<ProjectProvider config={{ ...config, displayTimezone: "Asia/Singapore" }}>
					<StoredDate value="2026-11-10T10:00:00Z" compact />
				</ProjectProvider>
				<ProjectProvider config={{ ...config, displayTimezone: "America/New_York" }}>
					<StoredDate value="2026-11-10T10:00:00Z" compact />
				</ProjectProvider>
			</>,
		);
		expect(markup).toContain(">yesterday</span>");
		expect(markup).toContain(">today</span>");
		expect(markup).toContain('title="2026-11-10 10:00 (UTC)"');
	} finally {
		setSystemTime();
	}
});

it("renders workspace record rows in their own project's zone", () => {
	const instant = "2026-11-10T23:30:00Z";
	const owner = {
		id: "api",
		treePath: "api",
		projectName: "API",
		displayTimezone: "Asia/Singapore",
	};
	const decision = {
		id: "decision-1",
		title: "Zone choice",
		date: instant,
		status: "accepted",
		context: "",
		decision: "",
		consequences: "",
		rawContent: "",
		projectScope: owner,
	};
	const doc = {
		id: "doc-1",
		title: "Zone guide",
		path: "doc-1.md",
		createdDate: instant,
		rawContent: "",
		projectScope: owner,
	};
	const markup = renderToStaticMarkup(
		<MemoryRouter initialEntries={["/workspace/decisions"]}>
			<BrowserAccessProvider workspaceRecords>
				<DisplayTimezoneProvider value="UTC">
					<DecisionLog decisions={[decision]} statuses={["accepted"]} />
					<DocumentationIndex docs={[doc]} isLoading={false} onRetry={() => {}} />
				</DisplayTimezoneProvider>
			</BrowserAccessProvider>
		</MemoryRouter>,
	);
	expect(markup.match(/>2026-11-11<\/span>/g)).toHaveLength(2);
	expect(markup.match(/title="2026-11-10 23:30 \(UTC\)"/g)).toHaveLength(2);
});

it("formats the stored timestamp in a document inspection panel", () => {
	const doc = {
		id: "doc-1",
		title: "Zone guide",
		path: "doc-1.md",
		createdDate: "2026-11-10T23:30:00Z",
		rawContent: "",
	};
	const markup = renderToStaticMarkup(
		<MemoryRouter initialEntries={["/tasks?doc=doc-1"]}>
			<ProjectProvider config={{ ...config, displayTimezone: "Asia/Singapore" }}>
				<ThemeProvider>
					<RecordInspectPanel docs={[doc]} />
				</ThemeProvider>
			</ProjectProvider>
		</MemoryRouter>,
	);
	expect(markup).toContain('title="2026-11-10 23:30 (UTC)"');
	expect(markup).toContain(">2026-11-11 07:30</span>");
});
