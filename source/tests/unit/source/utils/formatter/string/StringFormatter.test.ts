import { StringFormatter } from "@utils/formatter/string/StringFormatter";
import { createLogger } from "@utils/logger/Log";

jest.mock("@utils/logger/Log");
const loggerMock = {
    error: jest.fn(),
};

describe("StringFormatter", ():void => {
    beforeAll(():void => {
        (createLogger as jest.Mock).mockReturnValue(loggerMock);
    });

    describe("toJson", ():void => {
        it("should successfully parse a valid JSON string", ():void => {
            const validJson = '{"key": "value"}';
            const result:{} = StringFormatter.toJson(validJson);
            expect(result).toEqual({ key: "value" });
            expect(loggerMock.error).not.toHaveBeenCalled();
        });

    });

    describe("toBase64", ():void => {
        it("should successfully convert a buffer to base64", ():void => {
            const buffer:Buffer = Buffer.from("test data");
            const result:string = StringFormatter.toBase64(buffer);
            expect(result).toBe("dGVzdCBkYXRh");
            expect(loggerMock.error).not.toHaveBeenCalled();
        });

    });
});
