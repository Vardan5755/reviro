import request from "supertest";
import { Credentials } from "../../../../config/api-tests/variables.config";
import { JWT } from "../../../../../modules/authentication-management-service/authorization/verify/jwt/JWT";
import dotenv from "dotenv";
import { v4 as uuidv4 } from "uuid";
import { faker } from "@faker-js/faker";
import pino from "pino";
import { createLogger } from "../../../../../utils/logger/Log";

const logger: pino.Logger = createLogger(module);

dotenv.config();

describe("Delete Location API", () =>
{
    let jwt: string;
    let validLocationId: string;

    beforeAll(async () =>
    {
        jwt = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email()
        });

        const locations = await request(Credentials.BASE_URL)
            .get("/location/")
            .set("Authorization", `Bearer ${jwt}`);

        validLocationId = locations.body.data[0].location_id;
    });

    const nonExistentId = uuidv4();

    const deleteLocation = async (id, token: string = jwt) =>
    {
        return request(Credentials.BASE_URL)
            .delete(`/location/${id}`)
            .set("Authorization", `Bearer ${token}`);
    };

    test("case 1: should successfully delete a location by ID", async () =>
    {
        const response = await deleteLocation(validLocationId);
        logger.info("Test case 1: Success Response:", response.body);
        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("deleteCount", 1);
        expect(response.body.data).toHaveProperty("id", validLocationId);
    });

    test("case 2: should return 404 for non-existent location ID", async () =>
    {
        const response = await deleteLocation(nonExistentId);
        logger.info("Test case 2: Non-existent ID Response:", response.body);
        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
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
        await deleteLocation(validLocationId);
        const response = await deleteLocation(validLocationId);
        logger.info("Test case 4: Already Deleted Location Response:", response.body);
        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 6: should return 404 for invalid URL endpoint", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .delete("/invalidEndpoint/");
        logger.info("Test case 6: Invalid Endpoint Response:", response.body);
        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
    });

    test("case 9: should return 401 when JWT token is missing", async () =>
    {
        const response = await deleteLocation(validLocationId, "");
        logger.info("Test case 9: JWT token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 10: should return 401 when JWT token is invalid", async () =>
    {
        const response = await deleteLocation(validLocationId, "invalid.token.value");
        logger.info("Test case 10: invalid JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 11: should return 401 when JWT token is expired", async () =>
    {
        const expiredToken = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email(),
            expiresIn: "-10h"
        });
        const response = await deleteLocation(validLocationId, expiredToken);
        logger.info("Test case 11: expired JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });
});
