import { expect, it } from "vite-plus/test";
import { getPlaylistMembershipChange } from "./playlistMembership";

it("動画の所属が同じならDBに書き込まない", () => {
	expect(getPlaylistMembershipChange(["a"], "a")).toBeUndefined();
	expect(getPlaylistMembershipChange([], undefined)).toBeUndefined();
});

it("所属の移動では必要な関係だけを追加または削除する", () => {
	expect(getPlaylistMembershipChange(["a", "b"], "b")).toEqual({
		add: undefined,
		remove: ["a"],
	});
	expect(getPlaylistMembershipChange(["a"], "b")).toEqual({
		add: "b",
		remove: ["a"],
	});
});
