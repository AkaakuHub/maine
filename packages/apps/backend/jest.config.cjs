module.exports = {
	rootDir: "src",
	testMatch: ["**/*.spec.ts"],
	transform: { "^.+\\.ts$": "@swc/jest" },
	collectCoverageFrom: ["**/*.ts"],
	coverageDirectory: "../coverage",
};
