import { AuthManager } from "@tests/utils/auth/AuthManager";
import { DataProvider } from "@tests/utils/auth/DataProvider";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { v4 as uuidv4 } from "uuid";
import { Credentials } from "@tests/config/api-tests/variables.config";

const logger: pino.Logger = createLogger(module);

describe("GetNgoByLocationId API", () =>
{
    let loginRes: { jwt: string };
    let locationId: string;

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        const location = await DataProvider.fetchLocations(loginRes.jwt);
        locationId = location.location_id;
    });

    const getNgoByLocationId = async (id: string = locationId, jwt: string = loginRes.jwt) =>
    {
        return request(Credentials.BASE_URL)
            .get(`/ngo/location/${id}`)
            .set("Authorization", jwt);
    };

    test("case 1: should successfully retrieve NGOs by valid location ID", async () =>
    {
        const response = await getNgoByLocationId();
        logger.info("Test Case 1: Success Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data[0]).toHaveProperty("ngo_id");
        expect(response.body.data[0]).toHaveProperty("location_id", locationId);
    });

    test("case 2: should return 400 for invalid location ID format", async () =>
    {
        const response = await getNgoByLocationId("invalid-id");
        logger.info("Test Case 2: Invalid ID Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 404 for non-existing location ID", async () =>
    {
        const response = await getNgoByLocationId(uuidv4());
        logger.info("Test Case 3: Not Found Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should ignore extra query parameters and return 200", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .get(`/ngo/location/${locationId}?extra=unexpected`)
            .set("Authorization", loginRes.jwt);
        logger.info("Test Case 4: Extra Query Params Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test("case 5: should return 401 when JWT token is missing", async () =>
    {
        const response = await getNgoByLocationId(locationId, "");
        logger.info("Test Case 5: Missing JWT Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getNgoByLocationId(locationId, "invalid.token.value");
        logger.info("Test Case 6: Invalid JWT Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return a response matching the expected schema", async () =>
    {
        const response = await getNgoByLocationId();
        logger.info("Test Case 7: Schema Validation Response:", response.body, "Status: ", response.statusCode);

        const { data } = response.body;
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(data)).toBe(true);

        data.forEach((ngo) =>
        {
            expect(ngo).toHaveProperty("ngo_id");
            expect(ngo).toHaveProperty("user_id");
            expect(ngo).toHaveProperty("location_id");
            expect(ngo).toHaveProperty("created_at");
            expect(ngo).toHaveProperty("updated_at");
        });
    });

    test("case 8: should return 404 for a deleted location", async () =>
    {
        const response = await getNgoByLocationId("a3cc5bbf-65af-4cba-974d-5068de9de267");
        logger.info("Test Case 8: Deleted Location Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
    });
});
