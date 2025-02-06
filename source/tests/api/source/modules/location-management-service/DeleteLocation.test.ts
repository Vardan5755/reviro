import { Credentials } from "@tests/config/api-tests/variables.config";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { v4 as uuidv4 } from "uuid";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Delete Location API", () =>
{
    let loginRes: { jwt: string };
    let locationId: string;

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        const location = await DataProvider.fetchLocations(loginRes.jwt);
        locationId = location.location_id;
    });

    const nonExistentId = uuidv4();

    const deleteLocation = async (id, jwt: string = loginRes.jwt) =>
    {
        return request(Credentials.BASE_URL)
            .delete(`/location/${id}`)
            .set("Authorization", jwt);
    };

    test("case 1: should successfully delete a location by ID", async () =>
    {
        const response = await deleteLocation(locationId);
        logger.info("Test case 1: Success Response:", response.body);
        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("id", locationId);
    });

    test("case 2: should return 404 for non-existent location ID", async () =>
    {
        const response = await deleteLocation(nonExistentId);
        logger.info("Test case 2: Non-existent ID Response:", response.body);
        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid location ID format", async () =>
    {
        const response = await deleteLocation("invalid-id");
        logger.info("Test case 3: Invalid ID Format Response:", response.body);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 404 when deleting an already deleted location", async () =>
    {
        await deleteLocation(locationId);
        const response = await deleteLocation(locationId);
        logger.info("Test case 4: Already Deleted Location Response:", response.body);
        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 404 for invalid URL endpoint", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .delete("/invalidEndpoint/");
        logger.info("Test case 6: Invalid Endpoint Response:", response.body);
        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
    });

    test("case 9: should return 401 Jwt token token is missing", async () =>
    {
        const response = await deleteLocation(locationId, "");
        logger.info("Test case 9: Jwt token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 10: should return 401 when Jwt token is invalid", async () =>
    {
        const response = await deleteLocation(locationId, "invalid.token.value");
        logger.info("Test case 10: invalid Jwt token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
