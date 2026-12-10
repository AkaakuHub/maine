export const LOGIN_CHALLENGE_AUDIENCE = "maine:login-challenge";

export function isSessionClaims(
	payload: unknown,
): payload is { sub: string; username: string; role: "ADMIN" | "USER" } {
	return (
		typeof payload === "object" &&
		payload !== null &&
		"sub" in payload &&
		typeof payload.sub === "string" &&
		payload.sub.length > 0 &&
		"username" in payload &&
		typeof payload.username === "string" &&
		"role" in payload &&
		(payload.role === "ADMIN" || payload.role === "USER") &&
		!("challenge" in payload) &&
		!("aud" in payload)
	);
}
