import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { DataProvider } from "@tests/utils/auth/DataProvider";
import { MockCustomerUpdate } from "@tests/utils/mock-data/testData";

const logger: pino.Logger = createLogger(module);

describe("Update Customer API", () =>
{
    let loginRes: { jwt: string };
    let customerId: string;
    let customer: Record<string, any> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        customer = await DataProvider.createCustomer(loginRes.jwt);
        customerId = customer.body.data.customer_id;
    });

    const updateCustomer = async (id: string = customerId, data: Record<string, any> = {}, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.updateEntity(`/customer/${id}`, data, jwt);
    };

    const validData = { ... MockCustomerUpdate };

    test("case 1: should successfully update with valid data", async () =>
    {
        const response = await updateCustomer(customerId, validData);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("customer_id", customerId);
        expect(response.body.data).toHaveProperty("first_name", validData.first_name);
        expect(response.body.data).toHaveProperty("last_name", validData.last_name);
        expect(response.body.data).toHaveProperty("email");
    });

    test("case 2: should return 200 for Empty request body", async () =>
    {
        const response = await updateCustomer(customerId, {});
        logger.info("Test case 2: Empty request body Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("customer_id", customerId);
        expect(response.body.data).toHaveProperty("first_name", validData.first_name);
        expect(response.body.data).toHaveProperty("last_name", validData.last_name);
    });

    test("case 3: should return 400 for invalid ID", async () =>
    {
        const response = await updateCustomer("invalid-id", validData);
        logger.info("Test case 3: invalid ID Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 400 for invalid data types", async () =>
    {
        const invalidData = { first_name: 12345, last_name: true };
        const response = await updateCustomer(customerId, invalidData);
        logger.info("Test case 4: invalid data types Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 400 for large payload", async () =>
    {
        const largePayload = {
            first_name: "Hayko".repeat(1000),
            last_name: "Hambarcumyan"
        };
        const response = await updateCustomer(customerId, largePayload);
        logger.info("Test case 5: Large payload Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 400 for null value in first_name", async () =>
    {
        const nullValueData = { first_name: null, last_name: "Hambarcumyan" };
        const response = await updateCustomer(customerId, nullValueData);
        logger.info("Test case 6: null value in first_name Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 400 for minimum length string", async () =>
    {
        const minLengthData = { first_name: "", last_name: "Hambarcumyan" };
        const response = await updateCustomer(customerId, minLengthData);
        logger.info("Test case 7: Minimum Length String Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should reflect updated data in the database", async () =>
    {
        await updateCustomer(customerId, validData);
        const response = await DataProvider.getEntityById(`/customer/${customerId}`, loginRes.jwt);
        logger.info("Test case 8: reflect updated data in the database Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveProperty("first_name", validData.first_name);
        expect(response.body.data).toHaveProperty("last_name", validData.last_name);
    });

    test("case 10: should successfully update customer with complete object", async () =>
    {
        const completeData = {
            ...MockCustomerUpdate,
            name: "Vardan Babajanyan",
            email: "vardan.5755@gmail.com",
            password: "1234",
            status: "Good",
            gender: "male"
        };
        const response = await updateCustomer(customerId, completeData);
        logger.info("Test case 10: Complete Object Success Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("email");
    });

    test("case 11: should return 401 when Jwt token is missing", async () =>
    {
        const response = await updateCustomer(customerId, validData, "");
        logger.info("Test case 11: Jwt token is missing Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 12: should return 401 when Jwt token is invalid", async () =>
    {
        const response = await updateCustomer(customerId, validData, "invalid.token.value");
        logger.info("Test case 12: invalid Jwt token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
