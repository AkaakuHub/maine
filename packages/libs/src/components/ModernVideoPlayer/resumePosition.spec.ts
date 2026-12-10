import { describe, expect, it } from "vite-plus/test";
import { getResumePosition } from "./resumePosition";

describe("video resume position", () => {
	it("restores the saved position before playback gets underway", () => {
		expect(getResumePosition(42, 0.1, 120)).toBe(42);
	});

	it("keeps the current position once the next video is already playing", () => {
		expect(getResumePosition(42, 5, 120)).toBeNull();
	});

	it("keeps the current position for incomplete metadata or an invalid saved time", () => {
		expect(getResumePosition(42, 0, Number.NaN)).toBeNull();
		expect(getResumePosition(Number.NaN, 0, 120)).toBeNull();
		expect(getResumePosition(120, 0, 120)).toBeNull();
	});
});
