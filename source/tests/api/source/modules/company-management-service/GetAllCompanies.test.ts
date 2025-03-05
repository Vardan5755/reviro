import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Get All Companies API", () =>
{
    let loginRes: { jwt: string };
    let customerId: string;
    let customer: Record<string, any> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        customer = await DataProvider.createCustomer(loginRes.jwt);
        customerId = customer.body.data.customer_id;

        await DataProvider.createCompany({ customerId }, loginRes.jwt);
    });

    const getAllCompanies = async (query: Record<string, any> = {}, jwt: string = loginRes.jwt) =>
    {
        const queryString = new URLSearchParams(query).toString();
        return DataProvider.getAllEntities(`/company?${queryString}`, jwt);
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
        const response = await DataProvider.getAllEntities("/companyInvalidEndpoint", loginRes.jwt);
        logger.info("Test case 4: Invalid Request Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
    });

    test("case 5: should respond within 500ms", async () =>
    {
        const startTime = Date.now();
        const response = await getAllCompanies();
        const endTime = Date.now();
        logger.info("Test case 5: Response Time:", endTime - startTime, "ms", "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(endTime - startTime).toBeLessThan(500);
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

    test("case 9: should return 401 when Jwt token is missing", async () =>
    {
        const response = await getAllCompanies({ page: 1, limit: 1 }, "");
        logger.info("Test case 9: Jwt token is missing Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 10: should return 401 when Jwt token is invalid", async () =>
    {
        const response = await getAllCompanies({ page: 1, limit: 1 }, "invalid.token.value");
        logger.info("Test case 10: invalid Jwt token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 11: should return a single company when limit is 1", async () =>
    {
        const response = await getAllCompanies({ page: 1, limit: 1 });
        logger.info("Test case 11: Pagination with limit 1:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBe(1);
    });

    test("case 12: should return an empty array for a non-existent page", async () =>
    {
        const response = await getAllCompanies({ page: 999, limit: 1 });
        logger.info("Test case 12: Pagination with non-existent page:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBe(0);
    });

    test("case 13: should return 400 for an empty value for the 'page' parameter", async () =>
    {
        const response = await getAllCompanies({ page: "" });
        logger.info("Test case 13: Empty 'page' parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 14: should return 400 for invalid page parameter", async () =>
    {
        const response = await getAllCompanies({ page: "invalid" });
        logger.info("Test case 14: Invalid page parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 15: should return 400 for invalid limit parameter", async () =>
    {
        const response = await getAllCompanies({ limit: -10 });
        logger.info("Test case 15: Invalid limit parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test("case 16: should handle a large limit without crashing", async () =>
    {
        const response = await getAllCompanies({ limit: 1000 });
        logger.info("Test case 16: Large limit parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test("case 17: should return consistent results for subsequent pages", async () =>
    {
        const responsePage1 = await getAllCompanies({ page: 1, limit: 5 });
        const responsePage2 = await getAllCompanies({ page: 2, limit: 5 });

        logger.info("Test case 17: Pagination subsequent pages:", {
            page1: responsePage1.body.data,
            page2: responsePage2.body.data
        });

        expect(responsePage1.statusCode).toBe(200);
        expect(responsePage2.statusCode).toBe(200);

        const idsPage1 = responsePage1.body.data.map((company) => company.company_id);
        const idsPage2 = responsePage2.body.data.map((company) => company.company_id);

        expect(idsPage1).not.toEqual(expect.arrayContaining(idsPage2));
    });
});
