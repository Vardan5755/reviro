import {
    ReviewConstants
} from "@modules/review-service/services/io/ReviewConstants";
import crypto, { BinaryToTextEncoding } from "crypto";

/**
 * Utility class for hashing values.
 */
export class HashUtils
{
    /**
     * Generates a hash for the provided value using the specified algorithm and digest.
     *
     * @param value - The value to hash.
     * @param algorithm - The algorithm to use for hashing.
     * @param digest - The digest encoding to use.
     * @returns The generated hash.
     */
    public static generateHash(value: string, algorithm: string = ReviewConstants.SHA_256, digest: BinaryToTextEncoding = ReviewConstants.HEX): string
    {
        return crypto.createHash(algorithm).update(value).digest(digest);
    }
}
