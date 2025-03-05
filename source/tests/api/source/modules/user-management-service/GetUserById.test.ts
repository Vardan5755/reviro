import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Get User By ID API", () =>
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

    const getUserById = async (userId: string | number, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.getEntityById(`/user/${userId}`, jwt);
    };

    test("case 1: should successfully retrieve a user by valid ID", async () =>
    {
        const response = await getUserById(userId);
        logger.info("Test case 1: Retrieved User by ID:", response.body, response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveProperty("user_id", userId);
        expect(response.body.data).toHaveProperty("first_name");
        expect(response.body.data).toHaveProperty("email");
        expect(response.body.data).toHaveProperty("created_at");
        expect(response.body.data).toHaveProperty("updated_at");
    });

    test("case 2: should return 404 for a non-existent user ID", async () =>
    {
        const response = await getUserById("12254b4b-b519-45cc-907e-528edef0d558");
        logger.info("Test case 2: Non-existent User ID Response:", response.body, response.statusCode);

        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid user ID format", async () =>
    {
        const response = await getUserById(1);
        logger.info("Test case 3: Invalid ID format Response:", response.body);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return the correct structure for a user", async () =>
    {
        const response = await getUserById(userId);
        logger.info("Test case 4: User Response Structure:", response.body, response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveProperty("user_id", userId);
        expect(response.body.data).toHaveProperty("first_name");
        expect(response.body.data).toHaveProperty("email");
        expect(response.body.data).toHaveProperty("created_at");
        expect(response.body.data).toHaveProperty("updated_at");
    });

    test("case 6: should return 400 for user ID that is too long", async () =>
    {
        const longId = "d450b536-0b6c-4310-b586-6bc412cea505d450b5360b6c4310b5866bc412cea505";
        const response = await getUserById(longId);
        logger.info("Test case 6: Long User ID Response:", response.body, response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 401 when JWT token is missing", async () =>
    {
        const response = await getUserById(userId, "");
        logger.info("Test case 7: JWT token is missing Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getUserById(userId, "invalid.token.value");
        logger.info("Test case 8: invalid JWT token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
