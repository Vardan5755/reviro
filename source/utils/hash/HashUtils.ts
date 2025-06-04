import crypto, { BinaryToTextEncoding } from "crypto";
import { HashAlgorithms, HashAlgorithmsDigest } from "@common/io/enum/Hash";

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
    public static generateHash(value: string, algorithm: string = HashAlgorithms.SHA_256, digest: BinaryToTextEncoding = HashAlgorithmsDigest.HEX): string
    {
        return crypto.createHash(algorithm).update(value).digest(digest);
    }

    /**
     * Generates a hash for the provided value and slices it to the specified length.
     *
     * @param value - The value to hash.
     * @param algorithm - The algorithm to use for hashing.
     * @param digest - The digest encoding to use.
     * @param slice - The number of characters to slice from the hash.
     * @returns The sliced hash.
     */
    public static generateHashAndSlice(value: string, algorithm: string = HashAlgorithms.SHA_256, digest: BinaryToTextEncoding = HashAlgorithmsDigest.HEX, slice: number = 0): string
    {
        const hash: string = this.generateHash(value, algorithm, digest);

        return slice > 0 ? hash.slice(0, slice) : hash;
    }
}
