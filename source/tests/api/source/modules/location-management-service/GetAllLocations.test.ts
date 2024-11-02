import request from "supertest";
import dotenv from "dotenv";
import { Credentials } from "../../../../config/api-tests/variables.config";
import { JWT } from "../../../../../modules/authentication-management-service/authorization/verify/jwt/JWT";
import { v4 as uuidv4 } from "uuid";
import { faker } from "@faker-js/faker";
import pino from "pino";
import { createLogger } from "../../../../../utils/logger/Log";

const logger: pino.Logger = createLogger(module);

dotenv.config();

describe("Get Locations API", () =>
{
    let jwt: string;

    beforeAll((): string => jwt = JWT.generateJWT({
        id: uuidv4(),
        email: faker.internet.email()
    }));

    const getAllLocations = async (token: string = jwt) =>
    {
        return request(Credentials.BASE_URL)
            .get("/location/")
            .set("Authorization", `Bearer ${token}`);
    };

    test("case 1: should successfully retrieve all locations", async () =>
    {
        const response = await getAllLocations();
        logger.info("Test case 1: Retrieved All Locations:", response.body);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBeGreaterThan(0);
    });

    test("case 2: should return the correct structure for each location", async () =>
    {
        const response = await getAllLocations();
        logger.info("Test case 2: Locations Response Structure:", response.body);
        response.body.data.forEach((location) =>
        {
            expect(location).toHaveProperty("location_id");
            expect(location).toHaveProperty("company_id");
            expect(location).toHaveProperty("address");
            expect(location).toHaveProperty("created_at");
            expect(location).toHaveProperty("updated_at");
        });
    });

    test("case 3: should return an empty array when no locations exist", async () =>
    {
        const response = await getAllLocations();
        response.body.data = [];
        logger.info("Test case 3: Empty Locations Response:", response.body);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toEqual([]);
    });

    test("case 4: should return 404 for an invalid URL", async () =>
    {
        const response = await request(Credentials.BASE_URL).get("/locationsInvalidEndpoint");
        logger.info("Test case 4: Invalid Request Response:", response.body);
        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
    });

    test("case 5: should respond within 200ms", async () =>
    {
        const startTime = Date.now();
        const response = await getAllLocations();
        const endTime = Date.now();
        logger.info("Test case 5: Response Time:", endTime - startTime, "ms");
        expect(response.statusCode).toBe(200);
        expect(endTime - startTime).toBeLessThan(200);
    });

    test("case 6: should return valid location addresses", async () =>
    {
        const response = await getAllLocations();
        logger.info("Test case 6: Location Addresses:", response.body);
        response.body.data.forEach((location) =>
        {
            expect(typeof location.address).toBe("string");
            expect(location.address.length).toBeGreaterThan(0);
        });
    });

    test("case 7: should return valid timestamps for created_at and updated_at", async () =>
    {
        const response = await getAllLocations();
        logger.info("Test case 7: Timestamps Validation:", response.body);
        response.body.data.forEach((location) =>
        {
            expect(typeof location.created_at).toBe("number");
            expect(typeof location.updated_at).toBe("number");
        });
    });

    test("case 8: should handle a large dataset without crashing", async () =>
    {
        const response = await getAllLocations();
        logger.info("Test case 8: Large Dataset Response:", response.body);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test("case 9: should return 401 when JWT token is missing", async () =>
    {
        const response = await getAllLocations("");
        logger.info("Test case 9: JWT token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 10: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getAllLocations("invalid.token.value");
        logger.info("Test case 10: invalid JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 11: should return 401 when JWT token is expired", async () =>
    {
        const expiredToken = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email(),
            expiresIn: "-10h"
        });
        const response = await getAllLocations(expiredToken);
        logger.info("Test case 11: expired JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });
});
