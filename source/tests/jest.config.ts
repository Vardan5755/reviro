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
        "@config/(.*)": "<rootDir>/../../source/config/$1",
        "@configs/(.*)": "<rootDir>/../../source/configs/$1",
        "@common/(.*)": "<rootDir>/../../source/common/$1",
        "@utils/(.*)": "<rootDir>/../../source/utils/$1",
        "@errors/(.*)": "<rootDir>/../../source/errors/$1",
        "@modules/(.*)": "<rootDir>/../../source/modules/$1"
    },
    collectCoverageFrom: ["source/**/*.ts"],
    coverageDirectory: "<rootDir>../../coverage",
    testMatch: ["**/?(*.)+(spec|test).ts"],
    setupFiles: ["<rootDir>/jest.setup.ts"],
    verbose: true
};
