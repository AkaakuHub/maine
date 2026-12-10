const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { parseEnv } = require("node:util");

const backendRoot = process.argv[2];
const env = {};
for (const name of [".env", ".env.local"]) {
	try {
		Object.assign(env, parseEnv(readFileSync(join(backendRoot, name), "utf8")));
	} catch (error) {
		if (error.code !== "ENOENT") {
			throw error;
		}
	}
}

const roots = (env.VIDEO_DIRECTORY ?? "")
	.split(",")
	.map((root) => root.trim().replace(/^["']|["']$/g, ""))
	.filter(Boolean);
const json = JSON.stringify(roots).replace(
	/[^ -~]/g,
	(character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`,
);
process.stdout.write(json);
