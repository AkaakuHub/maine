import { describe, expect, it } from "vite-plus/test";
import { isSessionClaims, LOGIN_CHALLENGE_AUDIENCE } from "./token-claims";

describe("JWTの用途", () => {
	const session = { sub: "known-user", username: "viewer", role: "USER" };

	it("発行済みセッションの形式を受け付ける", () => {
		expect(isSessionClaims(session)).toBe(true);
	});

	it("ログイン確認用JWTをセッションとして受け付けない", () => {
		expect(
			isSessionClaims({
				...session,
				challenge: "fixture",
				aud: LOGIN_CHALLENGE_AUDIENCE,
			}),
		).toBe(false);
		expect(isSessionClaims({ sub: "known-user", username: "viewer" })).toBe(
			false,
		);
	});
});
