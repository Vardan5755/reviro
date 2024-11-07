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
    moduleNameMapper: {
        "~/(.*)": "<rootDir>/src/$1"
    },
    collectCoverageFrom: ["source/**/*.ts"],
    coverageDirectory: "<rootDir>../../coverage",
    testMatch: ["**/?(*.)+(spec|test).ts"],
    setupFiles: ["<rootDir>/jest.setup.ts"],
    verbose: true
};
