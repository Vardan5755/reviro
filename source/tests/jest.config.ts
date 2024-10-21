module.exports = {
    rootDir: "./",
    preset: "ts-jest",
    testEnvironment: "node",
    moduleFileExtensions: [
        "js",
        "ts"
    ],
    transform: {
        "^.+\\.ts?$": "ts-jest"
    },
    collectCoverageFrom: ["source/**/*.ts"],
    coverageDirectory: "<rootDir>../../coverage",
    testMatch: ["**/?(*.)+(spec|test).ts"],
    setupFiles: ["<rootDir>/jest.setup.ts"],
    verbose: true
};
