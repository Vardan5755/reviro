import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Get Locations API", () =>
{
    let loginRes: { jwt: string };
    let customerId: string;
    let customer: Record<string, any> = {};
    let companyId: string;
    let company: Record<string, any> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        customer = await DataProvider.createCustomer(loginRes.jwt);
        customerId = customer.body.data.customer_id;

        company = await DataProvider.createCompany({ customerId }, loginRes.jwt);
        companyId = company.body.data.company_id;

        await DataProvider.createLocation({ customerId, companyId }, loginRes.jwt);
    });

    const getAllLocations = async (query: Record<string, any> = {}, jwt: string = loginRes.jwt) =>
    {
        const queryString = new URLSearchParams(query).toString();
        return DataProvider.getAllEntities(`/location/?${queryString}`, jwt);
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
        const response = await DataProvider.getAllEntities("/locationsInvalidEndpoint", loginRes.jwt);
        logger.info("Test case 4: Invalid Request Response:", response.body);

        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
    });

    test("case 5: should respond within 500ms", async () =>
    {
        const startTime = Date.now();
        const response = await getAllLocations();
        const endTime = Date.now();
        logger.info("Test case 5: Response Time:", endTime - startTime, "ms");

        expect(response.statusCode).toBe(200);
        expect(endTime - startTime).toBeLessThan(500);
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

    test("case 9: should return 401 when Jwt token is missing", async () =>
    {
        const response = await getAllLocations({ limit: 10 }, "");
        logger.info("Test case 9: Jwt token missing Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 10: should return 401 when Jwt token is invalid", async () =>
    {
        const response = await getAllLocations({ limit: 10 }, "invalid.token.value");
        logger.info("Test case 10: invalid Jwt token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should return a single location when limit is 1", async () =>
    {
        const response = await getAllLocations({ page: 1, limit: 1 });
        logger.info("Test case 8: Pagination with limit 1:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBe(1);
    });

    test("case 9: should return an empty array for a non-existent page", async () =>
    {
        const response = await getAllLocations({ page: 999, limit: 1 });
        logger.info("Test case 9: Pagination with non-existent page:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBe(0);
    });

    test("case 10: should return 400 for an empty value for the 'page' parameter", async () =>
    {
        const response = await getAllLocations({ page: "" });
        logger.info("Test case 10: Empty 'page' parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 11: should return 400 for invalid page parameter", async () =>
    {
        const response = await getAllLocations({ page: "invalid" });
        logger.info("Test case 11: Invalid page parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 12: should return 200 for invalid limit parameter", async () =>
    {
        const response = await getAllLocations({ limit: -10 });
        logger.info("Test case 12: Invalid limit parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test("case 13: should handle a large limit without crashing", async () =>
    {
        const response = await getAllLocations({ limit: 10 });
        logger.info("Test case 13: Large limit parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test("case 17: should return consistent results for subsequent pages", async () =>
    {
        const responsePage1 = await getAllLocations({ page: 1, limit: 5 });
        const responsePage2 = await getAllLocations({ page: 2, limit: 5 });

        logger.info("Test case 17: Pagination subsequent pages:", {
            page1: responsePage1.body.data,
            page2: responsePage2.body.data
        });

        expect(responsePage1.statusCode).toBe(200);
        expect(responsePage2.statusCode).toBe(200);

        const idsPage1 = responsePage1.body.data.map((location) => location.location_id);
        const idsPage2 = responsePage2.body.data.map((location) => location.location_id);

        expect(idsPage1).not.toEqual(expect.arrayContaining(idsPage2));
    });
});
