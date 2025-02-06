import { Credentials } from "@tests/config/api-tests/variables.config";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Update Company API", () =>
{
    let loginRes: { jwt: string };
    let companyId: string;

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        const company = await DataProvider.fetchCompanies(loginRes.jwt);
        companyId = company.company_id;
    });

    const updateCompany = async (id: string = companyId, data, jwt: string = loginRes.jwt) =>
    {
        return request(Credentials.BASE_URL)
            .put(`/company/${id}`)
            .send(data)
            .set("Authorization", jwt);
    };

    const validData = {
        name: "Hello123",
        website: "https://techcorp.com",
        nature_of_business: "Technology",
        id: ""
    };

    test("case 1: should successfully update company with valid data", async () =>
    {
        validData.id = companyId;
        const response = await updateCompany(companyId, validData);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("company_id", companyId);
        expect(response.body.data).toHaveProperty("name", validData.name);
        expect(response.body.data).toHaveProperty("website", validData.website);
    });

    test("case 2: should return 200 for empty request body", async () =>
    {
        const response = await updateCompany(companyId, {});
        logger.info("Test case 2: Empty request body Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid company ID format", async () =>
    {
        const response = await updateCompany("invalid-id", validData);
        logger.info("Test case 3: Invalid ID Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 400 for invalid data types", async () =>
    {
        const invalidData = { name: 12345, website: true };
        const response = await updateCompany(companyId, invalidData);
        logger.info("Test case 4: Invalid Data Types Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 400 for large payload", async () =>
    {
        const largePayload = { name: "Hello".repeat(1000) };
        const response = await updateCompany(companyId, largePayload);
        logger.info("Test case 5: Large Payload Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 400 for null value in name", async () =>
    {
        const nullValueData = { name: null };
        const response = await updateCompany(companyId, nullValueData);
        logger.info("Test case 6: Null Value in Name Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 400 for minimum length string in name", async () =>
    {
        const minLengthData = { name: "" };
        const response = await updateCompany(companyId, minLengthData);
        logger.info("Test case 7: Minimum Length String Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should return 400 for invalid website URL", async () =>
    {
        const invalidWebsiteData = { ...validData, website: "invalid-url" };
        const response = await updateCompany(companyId, invalidWebsiteData);
        logger.info("Test case 8: Invalid Website URL Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 9: should reflect updated data in the response", async () =>
    {
        const updateData = { ...validData, name: "Updated Company Name" };
        await updateCompany(companyId, updateData);
        const response = await request(Credentials.BASE_URL)
            .get(`/company/${companyId}`)
            .set("Authorization", loginRes.jwt);
        logger.info("Test case 9: Reflect Updated Data Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveProperty("name", updateData.name);
    });

    test("case 10: should return 401 when Jwt token is missing", async () =>
    {
        const response = await updateCompany(companyId, validData, "");
        logger.info("Test case 10: Jwt token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 11: should return 401 when Jwt token is invalid", async () =>
    {
        const response = await updateCompany(companyId, validData, "invalid.token.value");
        logger.info("Test case 11: invalid Jwt token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
