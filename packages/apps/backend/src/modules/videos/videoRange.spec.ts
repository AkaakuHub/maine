import { expect, it } from "vite-plus/test";
import { parseVideoRange } from "./videoRange";

it.each([
	["bytes=-20", 80, 99],
	["bytes=-150", 0, 99],
	["bytes=20-", 20, 99],
	["bytes=20-120", 20, 99],
	["bytes=0-0", 0, 0],
])("メディアの要求範囲 %s をファイルサイズ内に収める", (value, start, end) => {
	expect(parseVideoRange(value, 100)).toEqual({ start, end });
});

it.each([
	"bytes=-",
	"bytes=-0",
	"bytes=100-",
	"bytes=3-2",
	"bytes=1x-2",
	"bytes=0-2,4-8",
])("無効な要求範囲 %s を拒否する", (value) =>
	expect(parseVideoRange(value, 100)).toBeNull(),
);
