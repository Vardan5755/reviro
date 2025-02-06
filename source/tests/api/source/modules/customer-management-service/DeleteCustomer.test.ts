import { Credentials } from "@tests/config/api-tests/variables.config";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { v4 as uuidv4 } from "uuid";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Delete Customer API", () =>
{
    let loginRes: { jwt: string };
    let customerId: string;

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        const customer = await DataProvider.fetchCustomers(loginRes.jwt);
        customerId = customer.customer_id;
    });

    const deleteUser = async (id: string | boolean, jwt: string = loginRes.jwt) =>
    {
        return request(Credentials.BASE_URL)
            .delete(`/customer/${id}`)
            .set("Authorization", jwt);
    };

    test("case 1: should successfully delete a user by ID", async () =>
    {
        const response = await deleteUser(customerId);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("id", customerId);
    });

    test("case 2: should return 404 for invalid user ID", async () =>
    {
        const response = await deleteUser(uuidv4());
        logger.info("Test case 2: Invalid ID Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid user ID format", async () =>
    {
        const response = await deleteUser(false);
        logger.info("Test case 3: Invalid ID format Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 404 for invalid URL endpoint", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .delete("/customerInvalidEndpoint/")
            .set("Authorization", loginRes.jwt);
        logger.info("Test case 5: Invalid URL Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
    });

    test("case 6: should return 401 when JWT token is missing", async () =>
    {
        const response = await deleteUser(customerId, "");
        logger.info("Test case 6: JWT token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 401 when JWT token is invalid", async () =>
    {
        const response = await deleteUser(customerId, "invalid.token.value");
        logger.info("Test case 7: invalid JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
