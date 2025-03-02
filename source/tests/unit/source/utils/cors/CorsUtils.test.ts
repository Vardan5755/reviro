import Config from "@config/system-config/Config";
import { CorsUtils } from "@utils/cors/CorsUtils";
import { createLogger } from "@utils/logger/Log";
import cors from "cors";
import dotenv from "dotenv";
import pino from "pino";
import { ServerError } from "@errors/ServerError";

jest.mock("@config/system-config/Config", () => ({
    getInstance: jest.fn().mockReturnValue({
        appConfig: {
            origins: {
                enabled: true,
                domains: [
                    "example.com",
                    "another-domain.com"
                ]
            }
        }
    })
}));
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        error: jest.fn()
    })
}));
jest.mock("dotenv", () => ({
    config: jest.fn()
}));
jest.mock("cors", () => jest.fn());

describe("CorsUtils", (): void =>
{
    let logger: pino.Logger;
    let allowedDomains: RegExp[];

    beforeAll((): void =>
    {
        dotenv.config();
        logger = createLogger(module);
    });

    describe("getAllowedDomains", (): void =>
    {
        it("should handle errors and log them in getAllowedDomains", (): void =>
        {
            jest.spyOn(Config, "getInstance").mockImplementationOnce((): never =>
            {
                throw new Error("Test error in Config");
            });

            const allowedDomains: string[] = CorsUtils.getAllowedDomains();

            expect(logger.error).toHaveBeenCalledWith("Error getting CORS domains Test error in Config");

            expect(allowedDomains).toEqual([]);
        });

        it("should return domains from process.env.CORS_DOMAINS", (): void =>
        {
            process.env.CORS_DOMAINS = "example.com,another-domain.com";

            jest.spyOn(Config, "getInstance").mockReturnValueOnce({
                appConfig: {
                    origins: {
                        enabled: true,
                        domains: ["fallback.com"]
                    }
                }
            } as any);

            const allowedDomains: string[] = CorsUtils.getAllowedDomains();

            expect(allowedDomains).toEqual([
                "example.com",
                "another-domain.com"
            ]);
        });

        it("should return domains from appConfig.origins.domains when process.env.CORS_DOMAINS is not set", (): void =>
        {
            process.env.CORS_DOMAINS = "";

            jest.spyOn(Config, "getInstance").mockReturnValueOnce({
                appConfig: {
                    origins: {
                        enabled: true,
                        domains: [
                            "example.com",
                            "another-domain.com"
                        ]
                    }
                }
            } as any);

            const allowedDomains: string[] = CorsUtils.getAllowedDomains();

            expect(allowedDomains).toEqual([
                "example.com",
                "another-domain.com"
            ]);
        });

        it("should handle errors and log them when an error occurs", (): void =>
        {
            jest.spyOn(Config, "getInstance").mockImplementationOnce((): never =>
            {
                throw new Error("Test error in Config");
            });

            const allowedDomains: string[] = CorsUtils.getAllowedDomains();

            expect(logger.error).toHaveBeenCalledWith("Error getting CORS domains Test error in Config");

            expect(allowedDomains).toEqual([]);
        });
    });

    describe("getAllowedDomainsRegExp", (): void =>
    {
        beforeEach((): void =>
        {
            process.env.CORS_ENABLED = "true";
            process.env.CORS_DOMAINS = "example.com, another-domain.com";
        });

        it("should handle errors when invalid regex patterns are provided and log them", (): void =>
        {
            process.env.CORS_DOMAINS = "invalid[regex, another-valid-domain.com";

            (Config.getInstance as jest.Mock).mockImplementationOnce(() => ({
                appConfig: {
                    origins: {
                        enabled: true,
                        domains: [
                            "invalid[regex",
                            "another-valid-domain.com"
                        ]
                    }
                }
            }));

            allowedDomains = CorsUtils["getAllowedDomainsRegExp"]();

            expect(allowedDomains).toEqual([expect.any(RegExp)]);
            expect(logger.error).toHaveBeenCalled();
        });

        it("should return an array of RegExp when CORS is enabled and valid domains are provided", (): void =>
        {
            allowedDomains = CorsUtils["getAllowedDomainsRegExp"]();

            expect(allowedDomains).toHaveLength(2);
            expect(allowedDomains[0]).toBeInstanceOf(RegExp);
            expect(allowedDomains[1]).toBeInstanceOf(RegExp);
            expect(allowedDomains[0].source).toBe("example.com");
            expect(allowedDomains[1].source).toBe(" another-domain.com");
        });

        it("should return domains from appConfig if process.env.CORS_DOMAINS is not set", (): void =>
        {
            process.env.CORS_DOMAINS = "";

            allowedDomains = CorsUtils["getAllowedDomainsRegExp"]();

            expect(allowedDomains).toHaveLength(2);
            expect(allowedDomains[0].source).toBe("example.com");
            expect(allowedDomains[1].source).toBe("another-domain.com");
        });

        it("should handle errors and log them", (): void =>
        {
            (Config.getInstance as jest.Mock).mockImplementationOnce((): never =>
            {
                throw new Error("Test error");
            });

            allowedDomains = CorsUtils["getAllowedDomainsRegExp"]();

            expect(allowedDomains).toEqual([]);
            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining("Error getting CORS domains"));
        });

        it("should return an empty array when CORS is not enabled", (): void =>
        {
            process.env.CORS_ENABLED = "false";
            (Config.getInstance as jest.Mock).mockImplementationOnce(() => ({
                appConfig: {
                    origins: {
                        enabled: false,
                        domains: [
                            "example.com",
                            "another-domain.com"
                        ]
                    }
                }
            }));

            jest.spyOn(CorsUtils as any, "getAllowedDomains").mockReturnValue([]);

            allowedDomains = CorsUtils["getAllowedDomainsRegExp"]();

            expect(allowedDomains).toEqual(expect.arrayContaining([
                /example.com/,
                / another-domain.com/
            ]));
        });
    });

    describe("setupCors", (): void =>
    {
        it("should return the CORS middleware with correct options", (): void =>
        {
            jest.spyOn(CorsUtils as any, "getAllowedDomains").mockReturnValue([/example\.com/]);

            process.env.CORS_DOMAINS = "example.com";
            process.env.CORS_ENABLED = "true";

            CorsUtils.setupCors();

            expect(cors).toHaveBeenCalledWith({
                optionsSuccessStatus: 200,
                origin: [/example.com/],
                credentials: true
            });
        });

        it("should throw a ServerError if there is an error", (): void =>
        {
            jest.spyOn(CorsUtils as any, "getAllowedDomainsRegExp").mockImplementationOnce((): never =>
            {
                throw new Error("Test error");
            });

            expect(() => CorsUtils.setupCors()).toThrow(ServerError);

            expect(logger.error).toHaveBeenCalledWith("Error setting up CORS Test error");
        });
    });

    describe("setupCorsSocket", (): void =>
    {
        it("should return the correct Socket.IO CORS options", (): void =>
        {
            process.env.CORS_DOMAINS = "example.com";
            process.env.CORS_ENABLED = "true";

            const corsSocketOptions = CorsUtils.setupCorsSocket();

            expect(corsSocketOptions).toEqual({
                "credentials": true,
                origin: [/example.com/]
            });
        });

        it("should handle errors gracefully in setupCorsSocket", (): void =>
        {
            jest.spyOn(CorsUtils as any, "getAllowedDomainsRegExp").mockImplementationOnce((): never =>
            {
                throw new Error("Test error");
            });

            const corsSocketOptions = CorsUtils.setupCorsSocket();

            expect(logger.error).toHaveBeenCalledWith("Error setting up CORS for Socket.IO Test error");

            expect(corsSocketOptions).toBeUndefined();
        });
    });
});
