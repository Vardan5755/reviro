import { faker } from "@faker-js/faker";
import { Credentials } from "@tests/config/api-tests/variables.config";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Update User API", () =>
{
    let loginRes: { jwt: string };
    let customerId: string;

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        const customer = await DataProvider.fetchCustomers(loginRes.jwt);
        customerId = customer.customer_id;
    });

    const updateUser = async (id: string = customerId, data: {}, jwt: string = loginRes.jwt) =>
    {
        return request(Credentials.BASE_URL)
            .put(`/customer/${id}`)
            .send(data)
            .set("Authorization", jwt);
    };

    const validData = {
        first_name: "Hayko",
        last_name: "Hambarcumyan",
        email: faker.internet.email()
    };

    test("case 1: should successfully update user with valid data", async () =>
    {
        const response = await updateUser(customerId, validData);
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
        const response = await updateUser(customerId, {});
        logger.info("Test case 2: Empty request body Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("customer_id", customerId);
        expect(response.body.data).toHaveProperty("first_name", validData.first_name);
        expect(response.body.data).toHaveProperty("last_name", validData.last_name);
    });

    test("case 3: should return 400 for invalid ID", async () =>
    {
        const response = await updateUser("invalid-id", validData);
        logger.info("Test case 3: invalid ID Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 400 for invalid data types", async () =>
    {
        const invalidData = { first_name: 12345, last_name: true };
        const response = await updateUser(customerId, invalidData);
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
        const response = await updateUser(customerId, largePayload);
        logger.info("Test case 5: Large payload Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 400 for null value in first_name", async () =>
    {
        const nullValueData = { first_name: null, last_name: "Hambarcumyan" };
        const response = await updateUser(customerId, nullValueData);
        logger.info("Test case 6: null value in first_name Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 400 for minimum length string", async () =>
    {
        const minLengthData = { first_name: "", last_name: "Hambarcumyan" };
        const response = await updateUser(customerId, minLengthData);
        logger.info("Test case 7: Minimum Length String Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should reflect updated data in the database", async () =>
    {
        await updateUser(customerId, validData);
        const response = await request(Credentials.BASE_URL)
            .get(`/customer/${customerId}`)
            .set("Authorization", loginRes.jwt);
        logger.info("Test case 8: reflect updated data in the database Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveProperty("first_name", validData.first_name);
        expect(response.body.data).toHaveProperty("last_name", validData.last_name);
    });

    test("case 10: should successfully update user with complete user object", async () =>
    {
        const completeData = {
            first_name: "Vardan",
            last_name: "Babajanyan",
            name: "Vardan Babajanyan",
            email: "vardan.5755@gmail.com",
            password: "1234",
            status: "Good",
            gender: "male"
        };
        const response = await updateUser(customerId, completeData);
        logger.info("Test case 10: Complete User Object Success Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("email");
    });

    test("case 11: should return 401 when Jwt token is missing", async () =>
    {
        const response = await updateUser(customerId, validData, "");
        logger.info("Test case 11: Jwt token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 12: should return 401 when Jwt token is invalid", async () =>
    {
        const response = await updateUser(customerId, validData, "invalid.token.value");
        logger.info("Test case 12: invalid Jwt token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
