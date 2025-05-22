import {StringFormatter} from "@utils/formatter/string/StringFormatter";
import {createLogger} from "@utils/logger/Log";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

describe("StringFormatter", (): void => {
    let result: string;

    beforeEach((): void => {
        jest.clearAllMocks();
    });

    describe("toBase64", (): void => {
        it("should successfully convert a buffer to base64", (): void => {
            const buffer: Buffer = Buffer.from("test data");
            result = StringFormatter.toBase64(buffer);
            expect(result).toBe("dGVzdCBkYXRh");
            expect(createLogger().error).not.toHaveBeenCalled();
        });

        it("should call logger.error and return null for invalid base64 conversion", (): void => {
            const invalidBuffer: any = undefined;
            const result: string | null = StringFormatter.toBase64(invalidBuffer);
            expect(result).toBeNull();
            expect(createLogger().error).toHaveBeenCalledWith(
                "Failed to parse message as base64: 'undefined'"
            );
        });
    });

    describe("toJson", (): void => {
        let result: {};

        it("should successfully parse a valid JSON string", (): void => {
            const validJson = "{\"key\": \"value\"}";
            result = StringFormatter.toJson(validJson);
            expect(result).toEqual({key: "value"});
            expect(createLogger().error).not.toHaveBeenCalled();
        });

        it("should call logger.error and return null for invalid JSON", (): void => {
            const invalidJson = "{\"key\": }";
            const result: {} | null = StringFormatter.toJson(invalidJson);
            expect(result).toBeNull();
            expect(createLogger().error).toHaveBeenCalled();
        });
    });

    describe("stringify", (): void => {
        it("should successfully stringify a valid object", (): void => {
            const obj = {key: "value"};
            const result: string = StringFormatter.stringify(obj);
            expect(result).toBe(JSON.stringify(obj));
            expect(createLogger().error).not.toHaveBeenCalled();
        });

        it("should call logger.error and return null for circular references", (): void => {
            const circularObj: any = {};
            circularObj.self = circularObj;

            const result: string = StringFormatter.stringify(circularObj);
            expect(result).toBeNull();
            expect(createLogger().error).toHaveBeenCalledWith(
                expect.stringContaining("Failed to stringify data")
            );
        });
    });

    describe("toUtf8", (): void => {
        it("should successfully convert a buffer to utf8 string", (): void => {
            const buffer: Buffer = Buffer.from("hello world");
            const result: string = StringFormatter.toUtf8(buffer);
            expect(result).toBe("hello world");
            expect(createLogger().error).not.toHaveBeenCalled();
        });

        it("should call logger.error and return null for invalid input", (): void => {
            const invalidBuffer: any = undefined;
            const result: string = StringFormatter.toUtf8(invalidBuffer);
            expect(result).toBeNull();
            expect(createLogger().error).toHaveBeenCalledWith(
                "Failed to parse message as utf8: 'undefined'"
            );
        });
    });
});
