module.exports = {
    rootDir: "./",
    preset: "ts-jest",
    testEnvironment: "node",
    moduleFileExtensions: [
        "js",
        "ts"
    ],
    transform: {
        "^.+\\.tsx?$": "ts-jest"
    },
    moduleNameMapper: {
        "@config/(.*)": "<rootDir>/../../source/config/$1",
        "@configs/(.*)": "<rootDir>/../../source/configs/$1",
        "@common/(.*)": "<rootDir>/../../source/common/$1",
        "@utils/(.*)": "<rootDir>/../../source/utils/$1",
        "@errors/(.*)": "<rootDir>/../../source/errors/$1",
        "@modules/(.*)": "<rootDir>/../../source/modules/$1"
    },
    collectCoverage: true,
    collectCoverageFrom: [
        "<rootDir>../../source/**/*.{ts,tsx}",
        "!<rootDir>../../source/**/*.d.ts",
        "!<rootDir>../../source/**/index.ts",
        "!<rootDir>../../source/**/tests/**"
    ],
    coverageDirectory: "<rootDir>../../coverage",
    testMatch: ["**/?(*.)+(spec|test).ts"],
    globals: {
        "ts-jest": {
            tsconfig: "tsconfig.json"
        }
    },
    setupFiles: ["<rootDir>/jest.setup.ts"],
    verbose: true
};
