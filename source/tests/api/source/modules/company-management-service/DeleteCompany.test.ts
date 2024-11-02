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

describe("Delete Company API", () =>
{
    let jwt: string;
    let validCompanyId: string;

    beforeAll(async () =>
    {
        jwt = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email()
        });

        const companies = await request(Credentials.BASE_URL)
            .get("/company/")
            .set("Authorization", `Bearer ${jwt}`);

        validCompanyId = companies.body.data[0].company_id;
    });

    const deleteCompany = async (id: string, token: string = jwt) =>
    {
        return request(Credentials.BASE_URL)
            .delete(`/company/${id}`)
            .set("Authorization", `Bearer ${token}`);
    };

    test("case 1: should successfully delete a company by ID", async () =>
    {
        const response = await deleteCompany(validCompanyId);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("deleteCount", 1);
        expect(response.body.data).toHaveProperty("id", validCompanyId);
    });

    test("case 2: should return 404 for non-existent company ID", async () =>
    {
        const response = await deleteCompany(uuidv4());
        logger.info("Test case 2: Non-existent ID Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid company ID format", async () =>
    {
        const response = await deleteCompany("invalid-id");
        logger.info("Test case 3: Invalid ID Format Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 404 when deleting an already deleted company", async () =>
    {
        await deleteCompany(validCompanyId);
        const response = await deleteCompany(validCompanyId);
        logger.info("Test case 4: Already Deleted Company Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 5: should return 404 for invalid URL endpoint", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .delete("/invalidEndpoint/");
        logger.info("Test case 5: Invalid Endpoint Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
    });

    test("case 6: should return 401 when JWT token is missing", async () =>
    {
        const response = await deleteCompany(validCompanyId, "");
        logger.info("Test case 6: JWT token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 7: should return 401 when JWT token is invalid", async () =>
    {
        const response = await deleteCompany(validCompanyId, "invalid.token.value");
        logger.info("Test case 7: invalid JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 8: should return 401 when JWT token is expired", async () =>
    {
        const expiredToken = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email(),
            expiresIn: "-10h"
        });
        const response = await deleteCompany(validCompanyId, expiredToken);
        logger.info("Test case 12: expired JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });
});
