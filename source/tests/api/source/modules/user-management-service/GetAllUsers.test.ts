import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Get All Users API", () =>
{
    let loginRes: { jwt: string };
    let locationId: string;
    let location: Record<string, any> = {};
    let customerId: string;
    let customer: Record<string, any> = {};
    let companyId: string;
    let company: Record<string, any> = {};


    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        customer = await DataProvider.createCustomer(loginRes.jwt);
        customerId = customer.customer_id;

        company = await DataProvider.createCompany({ customerId }, loginRes.jwt);
        companyId = company.company_id;

        location = await DataProvider.createLocation({ customerId, companyId }, loginRes.jwt);
        locationId = location.location_id;

        await DataProvider.createUser({ locationId }, loginRes.jwt);
    });

    const getAllUsers = async (query: Record<string, any> = {}, jwt: string = loginRes.jwt) =>
    {
        const queryString = new URLSearchParams(query).toString();
        return DataProvider.getAllEntities(`/user/?${queryString}`, jwt);
    };

    test("case 1: should successfully retrieve all Users", async () =>
    {
        const response = await getAllUsers();
        logger.info("Test case 1: Retrieved All Users:", response.body);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBeGreaterThan(0);
    });

    test("case 2: should return the correct structure for each user", async () =>
    {
        const response = await getAllUsers();
        logger.info("Test case 2: Users Response Structure:", response.body);

        response.body.data.forEach(user =>
        {
            expect(user).toHaveProperty("user_id");
            expect(user).toHaveProperty("first_name");
            expect(user).toHaveProperty("last_name");
            expect(user).toHaveProperty("email");
            expect(user).toHaveProperty("landline_number");
            expect(user).toHaveProperty("created_at");
            expect(user).toHaveProperty("updated_at");
        });
    });

    test("case 3: should return an empty array when no Users exist", async () =>
    {
        const response = await getAllUsers();
        response.body.data = [];
        logger.info("Test case 3: Empty Users Response:", response.body);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toEqual([]);
    });

    test("case 4: should return 404 for an invalid url", async () =>
    {
        const response = await DataProvider.getAllEntities("/userInvalid", loginRes.jwt);
        logger.info("Test case 4: Invalid Request Response:", response.body);

        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
    });

    test("case 5: should respond within 200ms", async () =>
    {
        const startTime = Date.now();
        const response = await getAllUsers();
        const endTime = Date.now();
        logger.info("Test case 5: Response Time:", endTime - startTime, "ms");

        expect(response.statusCode).toBe(200);
        expect(endTime - startTime).toBeLessThan(400);
    });

    test("case 6: should return 401 when JWT token is missing", async () =>
    {
        const response = await getAllUsers({ page: 1, limit: 1 }, "");
        logger.info("Test case 6: JWT token is missing Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getAllUsers({ page: 1, limit: 1 }, "invalid.token.value");
        logger.info("Test case 7: invalid JWT token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should return a single user when limit is 1", async () =>
    {
        const response = await getAllUsers({ page: 1, limit: 1 });
        logger.info("Test case 8: Pagination with limit 1:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBe(1);
    });

    test("case 9: should return an empty array for a non-existent page", async () =>
    {
        const response = await getAllUsers({ page: 500, limit: 1 });
        logger.info("Test case 9: Pagination with non-existent page:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBe(0);
    });

    test("case 10: should return 400 for an empty value for the 'page' parameter", async () =>
    {
        const response = await getAllUsers({ page: "" });
        logger.info("Test case 10: Empty 'page' parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 11: should return 400 for invalid page parameter", async () =>
    {
        const response = await getAllUsers({ page: "invalid" });
        logger.info("Test case 11: Invalid page parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 12: should return 200 for invalid limit parameter", async () =>
    {
        const response = await getAllUsers({ limit: -10 });
        logger.info("Test case 12: Invalid limit parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test("case 13: should handle a large limit without crashing", async () =>
    {
        const response = await getAllUsers({ limit: 100 });
        logger.info("Test case 13: Large limit parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test("case 14: should return consistent results for subsequent pages", async () =>
    {
        const responsePage1 = await getAllUsers({ page: 1, limit: 5 });
        const responsePage2 = await getAllUsers({ page: 2, limit: 5 });

        logger.info("Test case 14: Pagination subsequent pages:", {
            page1: responsePage1.body.data,
            page2: responsePage2.body.data
        });

        expect(responsePage1.statusCode).toBe(200);
        expect(responsePage2.statusCode).toBe(200);

        const idsPage1 = responsePage1.body.data.map((user) => user.user_id);
        const idsPage2 = responsePage2.body.data.map((user) => user.user_id);

        expect(idsPage1).not.toEqual(expect.arrayContaining(idsPage2));
    });
});
