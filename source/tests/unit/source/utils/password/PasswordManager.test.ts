import { PasswordPayload } from "@utils/password/io/PasswordPayload";
import { PasswordUtils } from "@utils/password/PasswordUtils";
import bcrypt from "bcrypt";
import crypto from "crypto";

jest.mock("bcrypt", (): any => ({
    ...jest.requireActual("bcrypt"),
    hash: jest.fn()
}));

jest.mock("crypto", () => ({
    randomBytes: jest.fn((): Buffer => Buffer.from("abcdef", "hex"))
}));

describe("PasswordManager", (): void =>
{
    describe("generateOTP", (): void =>
    {
        it("should generate a random OTP and return a hashed OTP", async (): Promise<void> =>
        {
            const mockHashedOTP = "hashedabcdef";

            const mockHash = bcrypt.hash as jest.Mock;
            mockHash.mockResolvedValueOnce(mockHashedOTP);

            const mockRandomBytes = crypto.randomBytes as jest.Mock;

            console.log("Before generateOTP - Calls to randomBytes:", mockRandomBytes.mock.calls);

            const result: PasswordPayload = await PasswordUtils.generatePassword("");

            console.log("After generateOTP - Calls to randomBytes:", mockRandomBytes.mock.calls);

            expect(mockRandomBytes).toHaveBeenCalledWith(6);
            expect(mockHash).toHaveBeenCalledWith("abcdef", 10);
            expect(result).toEqual({
                password: "abcdef",
                hashedPassword: mockHashedOTP
            });
        });
    });
});
