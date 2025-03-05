import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { v4 as uuidv4 } from "uuid";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Delete Company API", () =>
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

    const deleteCompany = async (id: string = companyId, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.deleteEntity(`/company/${id}`, jwt)
    };

    test("case 1: should successfully delete a company by ID", async () =>
    {
        const response = await deleteCompany();
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("id", companyId);
    });

    test("case 2: should return 404 for non-existent company ID", async () =>
    {
        const response = await deleteCompany(uuidv4());
        logger.info("Test case 2: Non-existent ID Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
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
        await deleteCompany();
        const response = await deleteCompany();
        logger.info("Test case 4: Already Deleted Company Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 404 for invalid URL endpoint", async () =>
    {
        const response = await DataProvider.deleteEntity("/invalidEndpoint/", loginRes.jwt)

        logger.info("Test case 5: Invalid Endpoint Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
    });

    test("case 6: should return 401 when Jwt token is missing", async () =>
    {
        const response = await deleteCompany(companyId, "");
        logger.info("Test case 6: Jwt token is missing Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 401 when Jwt token is invalid", async () =>
    {
        const response = await deleteCompany(companyId, "invalid.token.value");
        logger.info("Test case 7: invalid Jwt token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
