import {
    validateAppConfig,
    validateAuthConfig,
    validatePostgresConfig,
    validateRedisConfig,
    validateReviewsConfig,
    validateStripeConfig
} from "@config/system-config/ConfigValidator";
import { ValidationResult } from "joi";

describe("Configuration Validators", (): void =>
{
    describe("validateAppConfig", (): void =>
    {
        it("should validate valid app config", (): void =>
        {
            const validData = {
                port: 3000,
                debug: true,
                start_delay: 10,
                name: "MyApp",
                origins: { enabled: true, domains: ["example.com"] },
                k8s: {
                    readiness: { period: 10, threshold: 3 },
                    liveness: { period: 10, threshold: 3 }
                }
            };

            const result: ValidationResult = validateAppConfig(validData);
            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });

        it("should fail if required fields are missing", (): void =>
        {
            const invalidData = {
                debug: true,
                start_delay: 10,
                name: "MyApp",
                origins: { enabled: true, domains: ["example.com"] },
                k8s: {
                    readiness: { period: 10, threshold: 3 },
                    liveness: { period: 10, threshold: 3 }
                }
            };

            const result: ValidationResult = validateAppConfig(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("\"port\" is required");
        });
    });

    describe("validatePostgresConfig", (): void =>
    {
        it("should validate valid Postgres config", (): void =>
        {
            const validData = {
                host: "localhost",
                port: 5432,
                username: "admin",
                password: "password",
                database: "test_db",
                dialect: "postgres",
                logging: true,
                pool: {
                    max: 10,
                    min: 0,
                    acquire: 30000,
                    idle: 10000
                },
                retry: {
                    max_retry: 3,
                    match_options: [
                        "host",
                        "database"
                    ]
                }
            };

            const result: ValidationResult = validatePostgresConfig(validData);
            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });

        it("should fail if required fields are missing or invalid", (): void =>
        {
            const invalidData = {
                host: "localhost",
                username: "admin",
                password: "password",
                database: "test_db",
                dialect: "postgres",
                logging: true,
                pool: {
                    max: 10,
                    min: 0,
                    acquire: 30000,
                    idle: 10000
                },
                retry: {
                    max_retry: 3,
                    match_options: [
                        "host",
                        "database"
                    ]
                }
            };

            const result: ValidationResult = validatePostgresConfig(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("\"port\" is required");
        });
    });

    describe("validateRedisConfig", (): void =>
    {
        it("should validate valid Redis config", (): void =>
        {
            const validData = {
                host: "localhost",
                port: 6379,
                password: "password",
                timeout: 5000,
                isLazyConnect: true
            };

            const result: ValidationResult = validateRedisConfig(validData);
            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });

        it("should fail if required fields are missing or invalid", (): void =>
        {
            const invalidData = {
                host: "localhost",
                password: "password",
                timeout: 5000,
                isLazyConnect: true
            };

            const result: ValidationResult = validateRedisConfig(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("\"port\" is required");
        });
    });

    describe("validateAuthConfig", (): void =>
    {
        it("should validate valid Auth config", (): void =>
        {
            const validData = {
                clientId: "client-id",
                clientSecret: "client-secret",
                callbackUrl: "http://example.com/callback",
                sessionSecret: "session-secret",
                frontend_url: "http://example.com",
                reviro_host:"reviro.com",
                jwt_secret: "super-secret-key"
            };

            const result: ValidationResult = validateAuthConfig(validData);
            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });

        it("should fail if required fields are missing or invalid", (): void =>
        {
            const invalidData = {
                clientId: "client-id",
                clientSecret: "client-secret",
                callbackUrl: "http://example.com/callback",
                sessionSecret: "session-secret",
                jwt_secret: "super-secret-key"
            };

            const result: ValidationResult = validateAuthConfig(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("\"frontend_url\" is required");
        });
    });

    describe("validateReviewsConfig", (): void =>
    {
        it("should validate valid Reviews config", (): void =>
        {
            const validData: Record<string, string> = {
                apiKey: "valid-api-key",
                review_page_url: "http://example.com/reviews",
                reviews_callback_url: "http://locahost:3000/api/v1/review/webhook"
            };

            const result: ValidationResult = validateReviewsConfig(validData);
            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });

        it("should fail if required fields are missing` apiKey", (): void =>
        {
            const invalidData: {} = {};

            const result: ValidationResult = validateReviewsConfig(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("\"apiKey\" is required");
        });

        it("should fail if required fields are missing` review_page_url", (): void =>
        {
            const invalidData: {} = { apiKey: "valid-api-key" };

            const result: ValidationResult = validateReviewsConfig(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("\"review_page_url\" is required");
        });

        it("should fail if required fields are missing` reviews_callback_url", (): void =>
        {
            const invalidData: {} = {
                apiKey: "valid-api-key",
                review_page_url: "http://example.com/reviews"
            };

            const result: ValidationResult = validateReviewsConfig(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("\"reviews_callback_url\" is required");
        });
    });

    describe("validateStripeConfig", (): void =>
    {
        it("should validate valid Stripe config", (): void =>
        {
            const validData = {
                secretKeyReviro: "secret-key-secretKeyReviro",
                secretKeySocialWave: "secret-key-secretKeySocialWave",
                webhookSecret: "webhook-secret"
            };

            const result: ValidationResult = validateStripeConfig(validData);
            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });

        it("should fail if required fields are missing secretKeyReviro", (): void =>
        {
            const invalidData: {} = {};

            const result: ValidationResult = validateStripeConfig(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("\"secretKeyReviro\" is required");
        });

        it("should fail if required fields are missing secretKeySocialWave", (): void =>
        {
            const invalidData: {
                secretKeyReviro: string;
            } = { secretKeyReviro: "secretKeyReviro" };

            const result: ValidationResult = validateStripeConfig(invalidData);
            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("\"secretKeySocialWave\" is required");
        });
    });
});
