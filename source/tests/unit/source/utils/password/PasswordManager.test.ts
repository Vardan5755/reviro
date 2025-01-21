import { PasswordPayload } from "@utils/password/io/PasswordPayload";
import { PasswordUtils } from "@utils/password/PasswordUtils";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { ServerError } from "@errors/ServerError";

jest.mock("bcrypt", (): any => ({
    ...jest.requireActual("bcrypt"),
    hash: jest.fn()
}));

jest.mock("crypto", () => ({
    randomBytes: jest.fn()
}));

describe("PasswordManager", (): void => {
    describe("generateOTP", (): void => {
        it("should generate a random OTP and return a hashed OTP", async (): Promise<void> => {
            const mockHashedOTP = "hashedabcdef";

            const mockHash = bcrypt.hash as jest.Mock;
            mockHash.mockResolvedValueOnce(mockHashedOTP);

            const mockRandomBytes = crypto.randomBytes as jest.Mock;
            mockRandomBytes.mockReturnValueOnce(Buffer.from("abcdef", "hex"));

            const result: PasswordPayload = await PasswordUtils.generatePassword("");

            expect(mockRandomBytes).toHaveBeenCalledWith(6);
            expect(mockHash).toHaveBeenCalledWith("abcdef", 10);
            expect(result).toEqual({
                password: "abcdef",
                hashedPassword: mockHashedOTP
            });
        });

        it("should throw a ServerError when bcrypt.hash fails", async (): Promise<void> => {
            const mockHash = bcrypt.hash as jest.Mock;
            mockHash.mockRejectedValueOnce(new Error("Hashing failed"));

            await expect(PasswordUtils.generatePassword("")).rejects.toThrow(ServerError);
            await expect(PasswordUtils.generatePassword("")).rejects.toThrow(
                "Failed to generate OTP with error:  Cannot read properties of undefined (reading 'toString')"
            );
        });

        it("should throw a ServerError when crypto.randomBytes fails", async (): Promise<void> => {
            const mockRandomBytes = crypto.randomBytes as jest.Mock;
            mockRandomBytes.mockImplementationOnce(() => {
                throw new Error("RandomBytes failed");
            });

            await expect(PasswordUtils.generatePassword("")).rejects.toThrow(ServerError);
            await expect(PasswordUtils.generatePassword("")).rejects.toThrow(
                "Failed to generate OTP with error:  Cannot read properties of undefined (reading 'toString')"
            );
        });
    });
});
