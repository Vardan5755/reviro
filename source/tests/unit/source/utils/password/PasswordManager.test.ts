import { ServerError } from '@errors/ServerError';
import { PasswordUtils } from '@utils/password/PasswordUtils';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { IPasswordPayload } from 'source/utils/password/io/IPasswordPayload';

jest.mock("bcryptjs", (): any => ({
    ...jest.requireActual("bcryptjs"),
    hash: jest.fn()
}));

jest.mock("crypto", () => ({
    randomBytes: jest.fn()
}));

describe("PasswordManager", (): void =>
{
    const mockHash = bcrypt.hash as jest.Mock;

    describe("generateOTP", (): void =>
    {
        it("should generate a random OTP and return a hashed OTP", async (): Promise<void> =>
        {
            const mockHashedOTP = "hashedabcdef";

            mockHash.mockResolvedValueOnce(mockHashedOTP);

            const mockRandomBytes = crypto.randomBytes as jest.Mock;
            mockRandomBytes.mockReturnValueOnce(Buffer.from("abcdef", "hex"));

            const result: IPasswordPayload = await PasswordUtils.generatePassword("");

            expect(mockRandomBytes).toHaveBeenCalledWith(6);
            expect(mockHash).toHaveBeenCalledWith("abcdef", 10);
            expect(result).toEqual({
                password: "abcdef",
                hashedPassword: mockHashedOTP
            });
        });

        it("should throw a ServerError when bcrypt.hash fails", async (): Promise<void> =>
        {
            mockHash.mockRejectedValueOnce(new Error("Hashing failed"));

            await expect(PasswordUtils.generatePassword("")).rejects.toThrow(ServerError);
            await expect(PasswordUtils.generatePassword("")).rejects.toThrow(
                "Failed to generate OTP with error:  Cannot read properties of undefined (reading 'toString')"
            );
        });

        it("should throw a ServerError when crypto.randomBytes fails", async (): Promise<void> =>
        {
            const mockRandomBytes = crypto.randomBytes as jest.Mock;
            mockRandomBytes.mockImplementationOnce(() =>
            {
                throw new Error("RandomBytes failed");
            });

            await expect(PasswordUtils.generatePassword("")).rejects.toThrow(ServerError);
            await expect(PasswordUtils.generatePassword("")).rejects.toThrow(
                "Failed to generate OTP with error:  Cannot read properties of undefined (reading 'toString')"
            );
        });
    });
});
