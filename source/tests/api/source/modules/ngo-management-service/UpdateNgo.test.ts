import { AuthManager } from "@tests/utils/auth/AuthManager";
import { DataProvider } from "@tests/utils/auth/DataProvider";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { Credentials } from "@tests/config/api-tests/variables.config";

const logger: pino.Logger = createLogger(module);

describe("Update NGO API", () =>
{
    let loginRes: { jwt: string };
    let ngoId: string;
    let locationId: string;
    let validData: Record<string, string> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        const ngo = await DataProvider.fetchNgos(loginRes.jwt);
        ngoId = ngo.ngo_id;

        const location = await DataProvider.fetchLocations(loginRes.jwt);
        locationId = location.location_id;

        validData = {
            location_id: locationId
        };
    });

    const updateNgo = async (data, id: string = ngoId, jwt: string = loginRes.jwt) =>
    {
        return request(Credentials.BASE_URL)
            .put(`/ngo/${id}`)
            .send(data)
            .set("Authorization", jwt);
    };

    test("case 1: should successfully update NGO with valid data", async () =>
    {
        const response = await updateNgo(validData);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("ngo_id", ngoId);
        expect(response.body.data).toHaveProperty("location_id", validData.location_id);
    });

    test("case 2: should return 400 for invalid NGO ID format", async () =>
    {
        const response = await updateNgo(validData, "invalid-id");
        logger.info("Test case 2: Invalid ID Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body).toHaveProperty("errors");
    });

    test("case 3: should return 200 for missing required field", async () =>
    {
        const response = await updateNgo({});
        logger.info("Test case 3: Missing Field Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("ngo_id", ngoId);
        expect(response.body.data).toHaveProperty("location_id", validData.location_id);
    });

    test("case 4: should return 400 for invalid `location_id` format", async () =>
    {
        const invalidData = { location_id: "invalid-location-id" };
        const response = await updateNgo(invalidData);
        logger.info("Test case 4: Invalid Location ID Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 401 for missing Jwt token", async () =>
    {
        const response = await updateNgo(validData, ngoId, "");
        logger.info("Test case 5: Missing Jwt token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 401 for invalid Jwt token", async () =>
    {
        const response = await updateNgo(validData, ngoId, "invalid.token.value");
        logger.info("Test case 6: Invalid Jwt token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 400 for non-valid NGO ID", async () =>
    {
        const response = await updateNgo(validData, "00000000-0000-0000-0000-000000000000");
        logger.info("Test case 7: Non-valid NGO ID Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should reflect updated data in subsequent GET request", async () =>
    {
        const updateData = { location_id: "8d1b62d6-9cd2-4d18-912c-bf2a9bafbb8c" };
        await updateNgo(updateData, ngoId);

        const response = await request(Credentials.BASE_URL)
            .get(`/ngo/${ngoId}`)
            .set("Authorization", loginRes.jwt);

        logger.info("Test case 8: Reflect Updated Data Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveProperty("location_id", updateData.location_id);
    });
});
