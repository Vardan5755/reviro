import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { DataProvider } from "@tests/utils/auth/DataProvider";
import { MockCompanyUpdate } from "@tests/utils/mock-data/testData";

const logger: pino.Logger = createLogger(module);

describe("Update Company API", () =>
{
    let loginRes: { jwt: string };
    let companyId: string;
    let company: Record<string, any> = {};
    let customerId: string;
    let customer: Record<string, any> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        customer = await DataProvider.createCustomer(loginRes.jwt);
        customerId = customer.body.data.customer_id;

        company = await DataProvider.createCompany({ customerId }, loginRes.jwt);
        companyId = company.body.data.company_id;
    });

    const updateCompany = async (id: string = companyId, data: Record<string, any> = {}, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.updateEntity(`/company/${id}`, data, jwt);
    };

    const validData = { ...MockCompanyUpdate };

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

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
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

    test("case 6: should return 400 for invalid website URL", async () =>
    {
        const invalidWebsiteData = { ...validData, website: "invalid-url" };
        const response = await updateCompany(companyId, invalidWebsiteData);
        logger.info("Test case 6: Invalid Website URL Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should reflect updated data in the response", async () =>
    {
        const updateData = { ...validData, name: "Updated Company Name" };
        await updateCompany(companyId, updateData);
        const response = await DataProvider.getEntityById(`/company/${companyId}`, loginRes.jwt);
        logger.info("Test case 7: Reflect Updated Data Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveProperty("name", updateData.name);
    });

    test("case 8: should return 401 when Jwt token is missing", async () =>
    {
        const response = await updateCompany(companyId, validData, "");
        logger.info("Test case 8: Jwt token is missing Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 9: should return 401 when Jwt token is invalid", async () =>
    {
        const response = await updateCompany(companyId, validData, "invalid.token.value");
        logger.info("Test case 9: invalid Jwt token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
