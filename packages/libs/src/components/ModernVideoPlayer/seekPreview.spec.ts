import { describe, expect, it } from "vite-plus/test";
import { getSeekPreview } from "./seekPreview";

describe("seek preview", () => {
	it("uses the timeline position and the seek bar step", () => {
		expect(getSeekPreview(50, 200, 200, 1)).toEqual({ percent: 25, time: 50 });
		expect(getSeekPreview(53, 200, 200, 5)?.time).toBe(55);
	});

	it("clamps to the seek bar ends and handles unavailable metadata", () => {
		expect(getSeekPreview(-20, 100, 120, 1)?.time).toBe(0);
		expect(getSeekPreview(121, 100, 120, 1)?.time).toBe(120);
		expect(getSeekPreview(50, 0, 120, 1)).toBeNull();
		expect(getSeekPreview(50, 100, Number.NaN, 1)).toBeNull();
	});
});
