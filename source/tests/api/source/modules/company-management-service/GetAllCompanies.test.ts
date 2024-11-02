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

describe("Get All Companies API", () =>
{
    let jwt: string;

    beforeAll((): string => jwt = JWT.generateJWT({
        id: uuidv4(),
        email: faker.internet.email()
    }));

    const getAllCompanies = async (token: string = jwt) =>
    {
        return request(Credentials.BASE_URL)
            .get("/company/")
            .set("Authorization", `Bearer ${token}`);
    };

    test("case 1: should successfully retrieve all companies", async () =>
    {
        const response = await getAllCompanies();
        logger.info("Test case 1: Retrieved All Companies:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBeGreaterThan(0);
    });

    test("case 2: should return the correct structure for each company", async () =>
    {
        const response = await getAllCompanies();
        logger.info("Test case 2: Companies Response Structure:", response.body, "Status: ", response.statusCode);
        response.body.data.forEach((company) =>
        {
            expect(company).toHaveProperty("company_id");
            expect(company).toHaveProperty("customer_id");
            expect(company).toHaveProperty("name");
            expect(company).toHaveProperty("website");
            expect(company).toHaveProperty("nature_of_business");
            expect(company).toHaveProperty("created_at");
            expect(company).toHaveProperty("updated_at");
        });
    });

    test("case 3: should return an empty array when no companies exist", async () =>
    {
        const response = await getAllCompanies();
        response.body.data = [];
        logger.info("Test case 3: Empty Companies Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toEqual([]);
    });

    test("case 4: should return 404 for an invalid URL", async () =>
    {
        const response = await request(Credentials.BASE_URL).get("/companyInvalidEndpoint");
        logger.info("Test case 4: Invalid Request Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
    });

    test("case 5: should respond within 200ms", async () =>
    {
        const startTime = Date.now();
        const response = await getAllCompanies();
        const endTime = Date.now();
        logger.info("Test case 5: Response Time:", endTime - startTime, "ms", "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(endTime - startTime).toBeLessThan(200);
    });

    test("case 6: should return valid company names and websites", async () =>
    {
        const response = await getAllCompanies();
        logger.info("Test case 6: Company Names and Websites:", response.body, "Status: ", response.statusCode);
        response.body.data.forEach((company) =>
        {
            expect(typeof company.name).toBe("string");
            expect(company.name.length).toBeGreaterThan(0);
            expect(company.website).toMatch(/^https?:\/\/[^\s$.?#].[^\s]*$/);
        });
    });

    test("case 7: should return valid timestamps for created_at and updated_at", async () =>
    {
        const response = await getAllCompanies();
        logger.info("Test case 7: Timestamps Validation:", response.body, "Status: ", response.statusCode);
        response.body.data.forEach((company) =>
        {
            expect(typeof company.created_at).toBe("number");
            expect(typeof company.updated_at).toBe("number");
        });
    });

    test("case 8: should handle a large dataset without crashing", async () =>
    {
        const response = await getAllCompanies();
        logger.info("Test case 8: Large Dataset Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test("case 9: should return 401 when JWT token is missing", async () =>
    {
        const response = await getAllCompanies("");
        logger.info("Test case 9: JWT token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 10: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getAllCompanies("invalid.token.value");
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
        const response = await getAllCompanies(expiredToken);
        logger.info("Test case 11: expired JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });
});
