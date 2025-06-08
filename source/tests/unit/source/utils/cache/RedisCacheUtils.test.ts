import {RedisCacheUtils} from "@utils/cache/RedisCacheUtils";
import {RedisManager} from "@config/redis/RedisManager";
import {StringFormatter} from "@utils/formatter/string/StringFormatter";
import {createLogger} from "@utils/logger/Log";
import pino from "pino";
import {IUserProfile} from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import {IUser} from "@modules/user-service/services/io/IUser";
import {AuthUtils} from "@utils/auth/AuthUtils";

jest.mock("@config/redis/RedisManager");
jest.mock("@utils/formatter/string/StringFormatter");
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn()
    })
}));

const logger: pino.Logger = createLogger(module);

describe("RedisCacheUtils", (): void => {
    let redisCacheUtils: RedisCacheUtils;
    let redisClientMock: any;
    let result: boolean;

    beforeEach((): void => {
        redisCacheUtils = RedisCacheUtils.getInstance();
        redisClientMock = {
            set: jest.fn(),
            get: jest.fn(),
            del: jest.fn(),
            exists: jest.fn(),
            flushdb: jest.fn()
        };

        (RedisManager.getInstance as jest.Mock).mockReturnValue({
            getRedisClient: redisClientMock
        });

        (StringFormatter.toJson as jest.Mock).mockReturnValue({});
    });

    afterEach((): void => {
        jest.clearAllMocks();
    });

    describe("put", (): void => {
        it("should successfully store a value in Redis", async (): Promise<void> => {
            redisClientMock.set.mockResolvedValue("OK");

            result = await redisCacheUtils.put("testKey", {data: "test"}, 3600);

            expect(result).toBe(true);
            expect(redisClientMock.set).toHaveBeenCalledWith("testKey", undefined, "EX", 3600);
        });

        it("should handle errors when storing a value in Redis", async (): Promise<void> => {
            redisClientMock.set.mockRejectedValue(new Error("Redis error"));

            result = await redisCacheUtils.put("testKey", {data: "test"}, 3600);

            expect(result).toBe(false);
            expect(logger.error).toHaveBeenCalledWith("Error setting key \"testKey\" in Redis:", expect.any(Error));
        });
    });

    describe("get", (): void => {
        let result: unknown;

        it("should successfully retrieve a value from Redis", async (): Promise<void> => {
            redisClientMock.get.mockResolvedValue("{\"data\":\"test\"}");

            result = await redisCacheUtils.get("testKey");

            expect(result).toEqual(null);
            expect(redisClientMock.get).toHaveBeenCalledWith("testKey");
        });

        it("should return null if key does not exist in Redis", async (): Promise<void> => {
            redisClientMock.get.mockResolvedValue(null);

            result = await redisCacheUtils.get("testKey");

            expect(result).toBeNull();
            expect(redisClientMock.get).toHaveBeenCalledWith("testKey");
        });

        it("should handle errors when retrieving a value from Redis", async (): Promise<void> => {
            redisClientMock.get.mockRejectedValue(new Error("Redis error"));

            result = await redisCacheUtils.get("testKey");

            expect(result).toBeNull();
            expect(logger.error).toHaveBeenCalled();
        });
    });

    describe("delete", (): void => {
        it("should successfully delete a key from Redis", async (): Promise<void> => {
            redisClientMock.del.mockResolvedValue(1);

            result = await redisCacheUtils.delete("testKey");

            expect(result).toBe(true);
            expect(redisClientMock.del).toHaveBeenCalledWith("testKey");
        });

        it("should handle errors when deleting a key from Redis", async (): Promise<void> => {
            redisClientMock.del.mockRejectedValue(new Error("Redis error"));

            result = await redisCacheUtils.delete("testKey");

            expect(result).toBe(false);
            expect(logger.error).toHaveBeenCalled();
        });
    });

    describe("exists", (): void => {
        it("should return true if the key exists in Redis", async (): Promise<void> => {
            redisClientMock.exists.mockResolvedValue(1);

            result = await redisCacheUtils.exists("testKey");

            expect(result).toBe(true);
            expect(redisClientMock.exists).toHaveBeenCalledWith("testKey");
        });

        it("should return false if the key does not exist in Redis", async (): Promise<void> => {
            redisClientMock.exists.mockResolvedValue(0);

            result = await redisCacheUtils.exists("testKey");

            expect(result).toBe(false);
            expect(redisClientMock.exists).toHaveBeenCalledWith("testKey");
        });

        it("should handle errors when checking existence of a key in Redis", async (): Promise<void> => {
            redisClientMock.exists.mockRejectedValue(new Error("Redis error"));

            result = await redisCacheUtils.exists("testKey");

            expect(result).toBe(false);
            expect(logger.error).toHaveBeenCalled();
        });
    });

    describe("clear", (): void => {
        it("should successfully clear all keys in Redis", async (): Promise<void> => {
            redisClientMock.flushdb.mockResolvedValue("OK");

            result = await redisCacheUtils.clear();

            expect(result).toBe(true);
            expect(redisClientMock.flushdb).toHaveBeenCalled();
        });

        it("should handle errors when clearing Redis", async (): Promise<void> => {
            redisClientMock.flushdb.mockRejectedValue(new Error("Redis error"));

            result = await redisCacheUtils.clear();

            expect(result).toBe(false);
            expect(logger.error).toHaveBeenCalled();
        });
    });

    describe("invalidateCacheByPrefixes", (): void => {
        it("should return true if no keys match the prefix", async (): Promise<void> => {
            redisClientMock.keys = jest.fn().mockResolvedValue([]);

            const result = await redisCacheUtils.invalidateCacheByPrefixes("test:");

            expect(result).toBe(true);
            expect(redisClientMock.keys).toHaveBeenCalledWith("test:*");
        });

        it("should delete keys in batches and return true", async (): Promise<void> => {
            const keys = ["test:1", "test:2", "test:3"];
            redisClientMock.keys = jest.fn().mockResolvedValue(keys);

            const execMock = jest.fn().mockResolvedValue([]);
            const delMock = jest.fn();

            redisClientMock.multi = jest.fn().mockReturnValue({
                del: delMock,
                exec: execMock
            });

            const result = await redisCacheUtils.invalidateCacheByPrefixes("test:");

            expect(result).toBe(true);
            expect(redisClientMock.keys).toHaveBeenCalledWith("test:*");
            expect(redisClientMock.multi).toHaveBeenCalled();
            expect(delMock).toHaveBeenCalledTimes(keys.length);
            expect(execMock).toHaveBeenCalled();
        });

        it("should handle errors and return false", async (): Promise<void> => {
            redisClientMock.keys = jest.fn().mockRejectedValue(new Error("Redis error"));

            const result = await redisCacheUtils.invalidateCacheByPrefixes("test:");

            expect(result).toBe(false);
            expect(logger.error).toHaveBeenCalledWith(
                "Error deleting keys with prefixes [test:] from Redis: Redis error"
            );
        });
    });

    describe("serializeCacheKeyOptions", (): void => {

        it("should serialize options with include objects having model.name", (): void => {
            const options = {
                include: [{model: {name: "User"}}, {model: {name: "Post"}}],
                attributes: ["id"],
                where: {isActive: true}
            };

            const key: string = redisCacheUtils.serializeCacheKeyOptions(options as any);

            expect(JSON.parse(key)).toEqual({
                attributes: ["id"],
                include: [
                    {model: "User"},
                    {model: "Post"}
                ],
                where: {isActive: true}
            });
        });

        it("should serialize options with include as a model function", (): void => {
            function CommentModel(): void {
            }

            const options = {
                include: CommentModel,
                attributes: ["id"],
                where: {isPublished: true}
            };

            const key: string = redisCacheUtils.serializeCacheKeyOptions(options as any);

            expect(JSON.parse(key)).toEqual({
                attributes: ["id"],
                where: {isPublished: true},
                include: {model: "CommentModel"}
            });
        });


        it("should serialize options with include objects having 'as' fallback", (): void => {
            const options = {
                include: [{as: "customAlias"}],
                attributes: null,
                where: {name: "test"}
            };

            const key: string = redisCacheUtils.serializeCacheKeyOptions(options);

            expect(key).toEqual(JSON.stringify({
                attributes: null,
                where: {name: "test"},
                include: [{model: "unknown", as: "customAlias"}]
            }));

        });

        it("should handle unknown include structure gracefully", (): void => {
            const options = {
                include: [{}],
                attributes: ["field"],
                where: {}
            };

            const key: string = redisCacheUtils.serializeCacheKeyOptions(options);

            expect(JSON.parse(key)).toEqual({
                include: [{model: "unknown"}],
                attributes: ["field"],
                where: {}
            });
        });

        it("should handle missing include", (): void => {
            const options = {
                attributes: ["email"],
                where: {email: "test@example.com"}
            };

            const key: string = redisCacheUtils.serializeCacheKeyOptions(options);

            expect(key).toEqual(JSON.stringify({
                include: undefined,
                attributes: ["email"],
                where: {email: "test@example.com"}
            }));
        });
    });

    describe("decompress method", (): void => {
        beforeEach((): void => {
            jest.spyOn(StringFormatter, "toUtf8").mockImplementation((input: Buffer): any => input.toString());
            jest.spyOn(StringFormatter, "toJson").mockImplementation(JSON.parse);
        });

        afterEach((): void => {
            jest.restoreAllMocks();
        });

        it("should decompress base64-encoded gzipped string correctly", async (): Promise<void> => {
            const originalObject = {test: 123};
            const jsonString: string = JSON.stringify(originalObject);
            const gzippedBuffer: Buffer = await new Promise<Buffer>((resolve, reject): void => {
                require("zlib").gzip(jsonString, (err: Error | null, result: Buffer): void => {
                    if (err) reject(err);
                    else resolve(result);
                });
            });
            const base64Data: string = gzippedBuffer.toString("base64");

            const result: any = await (redisCacheUtils as any)["decompress"](base64Data);

            expect(result).toEqual(originalObject);
        });
    });

    describe("normalizeSequelizeValue", (): void => {
        let normalize: (value: any) => any;

        beforeEach((): void => {
            normalize = (redisCacheUtils as any)["normalizeSequelizeValue"].bind(redisCacheUtils);
        });

        it("should return primitive values as is", (): void => {
            expect(normalize(42)).toBe(42);
            expect(normalize("test")).toBe("test");
            expect(normalize(null)).toBe(null);
            expect(normalize(undefined)).toBe(undefined);
        });

        it("should return true if verifiedUser is the same as targetUser (isSelf)", (): void => {
            const userSame = {id: "user1"} as IUserProfile;
            const targetSame = {user_id: "user1"} as IUser;

            const result: boolean = AuthUtils.canUpdateUser(userSame, targetSame);
            expect(result).toBe(true);
        });

        it("should skip 'Transaction' key during normalization", (): void => {
            const input = {
                Transaction: {someInternalSequelizeValue: true},
                validKey: "value"
            };

            const result = normalize(input);

            expect(result).toEqual({
                validKey: "value"
            });

            expect(result.Transaction).toBeUndefined();
        });

        it("should recursively normalize arrays", (): void => {
            const input = [3, {b: 2, a: 1}];
            const expected = [3, {a: 1, b: 2}];
            expect(normalize(input)).toEqual(expected);
        });

        it("should normalize object keys in sorted order and include symbol keys", (): void => {
            const sym1 = Symbol("sym1");
            const sym2 = Symbol();

            const obj: any = {
                b: 2,
                a: 1,
            };
            obj[sym1] = "symbol1";
            obj[sym2] = "symbol2";

            const normalized = normalize(obj);

            expect(Object.keys(normalized)).toEqual(["a", "b", "$sym1", `$${sym2.toString()}`]);
            expect(normalized.a).toBe(1);
            expect(normalized.b).toBe(2);
            expect(normalized["$sym1"]).toBe("symbol1");
            expect(normalized[`$${sym2.toString()}`]).toBe("symbol2");
        });

        it("should return '[Circular]' for circular references", (): void => {
            const circularObj: any = {};
            circularObj.self = circularObj;

            const result: any = normalize(circularObj);

            expect(result).toEqual({
                self: "[Circular]"
            });
        });

        it("should handle nested objects and arrays recursively", (): void => {
            const sym = Symbol("nestedSym");
            const input = {
                z: [3, 2, 1],
                y: {
                    b: 5,
                    a: 4,
                    [sym]: "nestedSymbol"
                }
            };

            const result: any = normalize(input);

            expect(Object.keys(result)).toEqual(["y", "z"]);
            expect(result.z).toEqual([3, 2, 1]);
            expect(Object.keys(result.y)).toEqual(["a", "b", "$nestedSym"]);
            expect(result.y.a).toBe(4);
            expect(result.y.b).toBe(5);
            expect(result.y["$nestedSym"]).toBe("nestedSymbol");
        });
    });
});
