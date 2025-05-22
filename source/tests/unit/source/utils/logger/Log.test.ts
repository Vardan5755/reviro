import {createLogger} from "@utils/logger/Log";
import pino from "pino";

jest.mock("pino", () => {
    return Object.assign(
        jest.fn().mockReturnValue({
            error: jest.fn()
        }),
        {
            transport: jest.fn().mockReturnValue({}),
            stdTimeFunctions: {
                isoTime: jest.fn((): string => 'mocked-timestamp')
            }
        }
    );
});


describe("Logger", (): void => {
    let mockLogger: jest.Mocked<pino.Logger>;
    const errorObject = {} as Error;
    const errorInstance = new Error("Test uncaught exception");

    beforeEach((): void => {
        mockLogger = pino() as jest.Mocked<pino.Logger>;
    });

    it("should create a logger with a custom string name", (): void => {
        const customLoggerName = "customLogger";
        createLogger(customLoggerName);

        expect(pino).toHaveBeenNthCalledWith(3, expect.objectContaining({
            name: "customLogger"
        }), undefined);

    });

    it("should create a logger with a NodeModule object name", (): void => {
        const mockNodeModule = {filename: "/path/to/image.ts"} as unknown as NodeModule;
        createLogger(mockNodeModule);

        expect(pino).toHaveBeenCalled();
    });

    it("should create a logger with a default name when no name is provided", (): void => {
        createLogger();
        expect(pino).toHaveBeenCalledWith(expect.objectContaining({
            name: "unhandled"
        }), undefined);
    });

    it("should call logger.error when an uncaught exception occurs", (): void => {
        process.emit("uncaughtException", errorInstance);

        expect(mockLogger.error).toHaveBeenCalledWith(errorInstance, errorInstance.message);
    });

    it("should call logger.error when an uncaught exception occurs without a stack trace", (): void => {
        process.emit("uncaughtException", errorObject);

        expect(mockLogger.error).toHaveBeenCalledWith("uncaughtException, no stack trace available");
    });

    it("should call logger.error when an unhandled rejection occurs", (): void => {
        process.emit("unhandledRejection" as any, errorInstance);

        expect(mockLogger.error).toHaveBeenCalledWith(errorInstance, errorInstance.message);
    });

    it("should call logger.error when an unhandled rejection occurs without a stack trace", (): void => {
        process.emit("unhandledRejection" as any, errorObject);

        expect(mockLogger.error).toHaveBeenCalledWith("unhandledRejection, no stack trace available");
    });
});
