import { Credentials } from "@tests/config/api-tests/variables.config";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Get Customer By ID API", () =>
{
    let loginRes: { jwt: string };
    let customerId: string;

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        const customer = await DataProvider.fetchCustomers(loginRes.jwt);
        customerId = customer.customer_id;
    });

    const getCustomerById = async (customerId: string | number, jwt: string = loginRes.jwt) =>
    {
        return request(Credentials.BASE_URL)
            .get(`/customer/${customerId}`)
            .set("Authorization", jwt);
    };

    test("case 1: should successfully retrieve a customer by valid ID", async () =>
    {
        const response = await getCustomerById(customerId);
        logger.info("Test case 1: Retrieved Customer by ID:", response.body, response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveProperty("customer_id", customerId);
        expect(response.body.data).toHaveProperty("first_name");
        expect(response.body.data).toHaveProperty("email");
        expect(response.body.data).toHaveProperty("created_at");
        expect(response.body.data).toHaveProperty("updated_at");
    });

    test("case 2: should return 404 for a non-existent customer ID", async () =>
    {
        const response = await getCustomerById("12254b4b-b519-45cc-907e-528edef0d558");
        logger.info("Test case 2: Non-existent Customer ID Response:", response.body, response.statusCode);
        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid customer ID format", async () =>
    {
        const response = await getCustomerById(1);
        logger.info("Test case 3: Invalid ID format Response:", response.body);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return the correct structure for a customer", async () =>
    {
        const response = await getCustomerById(customerId);
        logger.info("Test case 4: Customer Response Structure:", response.body, response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveProperty("customer_id", customerId);
        expect(response.body.data).toHaveProperty("first_name");
        expect(response.body.data).toHaveProperty("email");
        expect(response.body.data).toHaveProperty("created_at");
        expect(response.body.data).toHaveProperty("updated_at");
    });

    test("case 6: should return 400 for customer ID that is too long", async () =>
    {
        const longId = "d450b536-0b6c-4310-b586-6bc412cea505d450b5360b6c4310b5866bc412cea505";
        const response = await getCustomerById(longId);
        logger.info("Test case 6: Long Customer ID Response:", response.body, response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 401 when JWT token is missing", async () =>
    {
        const response = await getCustomerById(customerId, "");
        logger.info("Test case 7: JWT token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getCustomerById(customerId, "invalid.token.value");
        logger.info("Test case 8: invalid JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
