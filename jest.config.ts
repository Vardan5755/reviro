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
        "@config/(.*)": "<rootDir>/source/config/$1",
        "@configs/(.*)": "<rootDir>/source/configs/$1",
        "@common/(.*)": "<rootDir>/source/common/$1",
        "@utils/(.*)": "<rootDir>/source/utils/$1",
        "@errors/(.*)": "<rootDir>/source/errors/$1",
        "@modules/(.*)": "<rootDir>/source/modules/$1",
        "@tests/(.*)": "<rootDir>/source/tests/$1"
    },
    collectCoverage: true,
    collectCoverageFrom: ["<rootDir>/source/**/*.ts"],
    coveragePathIgnorePatterns: [
        "/node_modules/",
        "/tests/",
        "<rootDir>/source/config/db/models/.*",
        "\\.test\\.ts$",
        "\\.spec\\.ts$"
    ],
    coverageDirectory: "<rootDir>/coverage",
    testMatch: ["**/?(*.)+(spec|test).ts"],
    setupFiles: ["<rootDir>/source/tests/jest.setup.ts"],
    verbose: true
};
