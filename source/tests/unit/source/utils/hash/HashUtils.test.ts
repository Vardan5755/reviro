import { HashUtils } from "@utils/hash/HashUtils";
import { ReviewConstants } from "@modules/review-service/services/io/ReviewConstants";
import crypto from "crypto";

jest.mock("crypto", () => ({
    createHash: jest.fn().mockReturnValue({
        update: jest.fn().mockReturnThis(),
        digest: jest.fn().mockReturnValue("hashed_value")
    })
}));

describe("HashUtils", (): void =>
{
    describe("generateHash", (): void =>
    {
        const value = "test_value";
        let result: string;
        let hashInstance;

        it("should generate a hash with default algorithm and digest", (): void =>
        {
            result = HashUtils.generateHash(value);

            expect(crypto.createHash).toHaveBeenCalledWith(ReviewConstants.SHA_256);
            hashInstance = crypto.createHash(ReviewConstants.SHA_256);
            expect(hashInstance.update).toHaveBeenCalledWith(value);
            expect(hashInstance.digest).toHaveBeenCalledWith(ReviewConstants.HEX);
            expect(result).toBe("hashed_value");
        });

        it("should generate a hash with a custom algorithm", (): void =>
        {
            const algorithm = "sha512";
            result = HashUtils.generateHash(value, algorithm);

            expect(crypto.createHash).toHaveBeenCalledWith(algorithm);
            hashInstance = crypto.createHash(algorithm);
            expect(hashInstance.update).toHaveBeenCalledWith(value);
            expect(hashInstance.digest).toHaveBeenCalledWith(ReviewConstants.HEX);
            expect(result).toBe("hashed_value");
        });

        it("should generate a hash with a custom digest encoding", (): void =>
        {
            const digest = "base64";
            result = HashUtils.generateHash(value, ReviewConstants.SHA_256, digest);

            expect(crypto.createHash).toHaveBeenCalledWith(ReviewConstants.SHA_256);
            hashInstance = crypto.createHash(ReviewConstants.SHA_256);
            expect(hashInstance.update).toHaveBeenCalledWith(value);
            expect(hashInstance.digest).toHaveBeenCalledWith(digest);
            expect(result).toBe("hashed_value");
        });
    });
});
