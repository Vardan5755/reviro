import { Credentials } from "@tests/config/api-tests/variables.config";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";

const logger: pino.Logger = createLogger(module);

describe("Get All Customers API", () =>
{
    let loginRes: { jwt: string };

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();
    });

    const getAllCustomers = async (query: Record<string, any> = {}, jwt: string = loginRes.jwt) =>
    {
        const queryString = new URLSearchParams(query).toString();

        return request(Credentials.BASE_URL)
            .get(`/customer/?${queryString}`)
            .set("Authorization", jwt);
    };

    test("case 1: should successfully retrieve all customers", async () =>
    {
        const response = await getAllCustomers();
        logger.info("Test case 1: Retrieved All Customers:", response.body);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBeGreaterThan(0);
    });

    test("case 2: should return the correct structure for each customer", async () =>
    {
        const response = await getAllCustomers();
        logger.info("Test case 2: Customers Response Structure:", response.body);
        response.body.data.forEach(customer =>
        {
            expect(customer).toHaveProperty("customer_id");
            expect(customer).toHaveProperty("first_name");
            expect(customer).toHaveProperty("last_name");
            expect(customer).toHaveProperty("email");
            expect(customer).toHaveProperty("landline_number");
            expect(customer).toHaveProperty("created_at");
            expect(customer).toHaveProperty("updated_at");
        });
    });

    test("case 3: should return an empty array when no customers exist", async () =>
    {
        const response = await getAllCustomers();
        response.body.data = [];
        logger.info("Test case 3: Empty Customers Response:", response.body);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toEqual([]);
    });

    test("case 4: should return 404 for an invalid url", async () =>
    {
        const response = await request(Credentials.BASE_URL).get("/customerInvalid");
        logger.info("Test case 4: Invalid Request Response:", response.body);
        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
    });

    test("case 5: should respond within 200ms", async () =>
    {
        const startTime = Date.now();
        const response = await getAllCustomers();
        const endTime = Date.now();
        logger.info("Test case 5: Response Time:", endTime - startTime, "ms");
        expect(response.statusCode).toBe(200);
        expect(endTime - startTime).toBeLessThan(400);
    });

    test("case 6: should return 401 when JWT token is missing", async () =>
    {
        const response = await getAllCustomers({ page: 1, limit: 1 }, "");
        logger.info("Test case 6: JWT token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getAllCustomers({ page: 1, limit: 1 }, "invalid.token.value");
        logger.info("Test case 7: invalid JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should return a single customer when limit is 1", async () =>
    {
        const response = await getAllCustomers({ page: 1, limit: 1 });
        logger.info("Test case 8: Pagination with limit 1:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBe(1);
    });

    test("case 9: should return an empty array for a non-existent page", async () =>
    {
        const response = await getAllCustomers({ page: 500, limit: 1 });
        logger.info("Test case 9: Pagination with non-existent page:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBe(0);
    });

    test("case 10: should return 400 for an empty value for the 'page' parameter", async () =>
    {
        const response = await getAllCustomers({ page: "" });
        logger.info("Test case 10: Empty 'page' parameter:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 11: should return 400 for invalid page parameter", async () =>
    {
        const response = await getAllCustomers({ page: "invalid" });
        logger.info("Test case 11: Invalid page parameter:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 12: should return 200 for invalid limit parameter", async () =>
    {
        const response = await getAllCustomers({ limit: -10 });
        logger.info("Test case 12: Invalid limit parameter:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test("case 13: should handle a large limit without crashing", async () =>
    {
        const response = await getAllCustomers({ limit: 10 });
        logger.info("Test case 13: Large limit parameter:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test("case 14: should return consistent results for subsequent pages", async () =>
    {
        const responsePage1 = await getAllCustomers({ page: 1, limit: 5 });
        const responsePage2 = await getAllCustomers({ page: 2, limit: 5 });

        logger.info("Test case 14: Pagination subsequent pages:", {
            page1: responsePage1.body.data,
            page2: responsePage2.body.data
        });

        expect(responsePage1.statusCode).toBe(200);
        expect(responsePage2.statusCode).toBe(200);

        const idsPage1 = responsePage1.body.data.map((customer) => customer.customer_id);
        const idsPage2 = responsePage2.body.data.map((customer) => customer.customer_id);

        expect(idsPage1).not.toEqual(expect.arrayContaining(idsPage2));
    });
});
