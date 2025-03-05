import { faker } from "@faker-js/faker";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { DataProvider } from "@tests/utils/auth/DataProvider";
import { MockUserUpdate } from "@tests/utils/mock-data/testData";

const logger: pino.Logger = createLogger(module);

describe("Update User API", () =>
{
    let loginRes: { jwt: string };
    let userId: string;
    let user: Record<string, any> = {};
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

        user = await DataProvider.createUser({ locationId }, loginRes.jwt);
        userId = user.body.data.user_id;
    });

    const updateUser = async (id: string = userId, data: Record<string, any> = {}, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.updateEntity(`/user/${id}`, data, jwt);
    };

    const validData = { ...MockUserUpdate };

    test("case 1: should successfully update user with valid data", async () =>
    {
        const response = await updateUser(userId, validData);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("user_id", userId);
        expect(response.body.data).toHaveProperty("first_name", validData.first_name);
        expect(response.body.data).toHaveProperty("last_name", validData.last_name);
        expect(response.body.data).toHaveProperty("email");
    });

    test("case 2: should return 200 for Empty request body", async () =>
    {
        const response = await updateUser(userId, {});
        logger.info("Test case 2: Empty request body Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("user_id", userId);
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
        const response = await updateUser(userId, invalidData);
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
        const response = await updateUser(userId, largePayload);
        logger.info("Test case 5: Large payload Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should reflect updated data in the database", async () =>
    {
        await updateUser(userId, validData);
        const response = await DataProvider.getEntityById(`/user/${userId}`, loginRes.jwt);

        logger.info("Test case 6: reflect updated data in the database Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveProperty("first_name", validData.first_name);
        expect(response.body.data).toHaveProperty("last_name", validData.last_name);
    });

    test("case 7: should successfully update user with complete user object", async () =>
    {
        const completeData = {
            first_name: "test_first_name",
            last_name: "test_last_name",
            email: faker.internet.email(),
            password: "test_password",
        };
        const response = await updateUser(userId, completeData);
        logger.info("Test case 7: Complete User Object Success Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("email");
    });

    test("case 8: should return 401 when Jwt token is missing", async () =>
    {
        const response = await updateUser(userId, validData, "");
        logger.info("Test case 8: Jwt token is missing Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 9: should return 401 when Jwt token is invalid", async () =>
    {
        const response = await updateUser(userId, validData, "invalid.token.value");
        logger.info("Test case 9: invalid Jwt token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
