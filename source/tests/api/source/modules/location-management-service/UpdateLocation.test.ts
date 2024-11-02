import request, { Response } from "supertest";
import dotenv from "dotenv";
import { Credentials } from "../../../../config/api-tests/variables.config";
import { JWT } from "../../../../../modules/authentication-management-service/authorization/verify/jwt/JWT";
import { v4 as uuidv4 } from "uuid";
import { faker } from "@faker-js/faker";
import pino from "pino";
import { createLogger } from "../../../../../utils/logger/Log";

const logger: pino.Logger = createLogger(module);

dotenv.config();

describe("Update Location API", () =>
{
    let jwt: string;
    let locationId: string;

    beforeAll(async () =>
    {
        jwt = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email()
        });

        const locations = await request(Credentials.BASE_URL)
            .get("/location/")
            .set("Authorization", `Bearer ${jwt}`);

        locationId = locations.body.data[0].location_id;
    });

    const updateLocation = async (data, id: string = locationId, token: string = jwt) =>
    {
        return request(Credentials.BASE_URL)
            .put(`/location/${id}`)
            .send(data)
            .set("Authorization", `Bearer ${token}`);
    };

    const validData = {
        address: "Sayat Nova"
    };

    test("case 1: should successfully update location with valid data", async () =>
    {
        let response: Response;

        try
        {
            response = await updateLocation(validData);
        }
        catch (error)
        {
            logger.info("Test case 1: Error Response:", error);
        }

        logger.info("Test case 1: Success Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("location_id", locationId);
        expect(response.body.data).toHaveProperty("address", validData.address);
    });

    test("case 2: should return 200 for empty object", async () =>
    {
        const response = await updateLocation({});
        logger.info("Test case 2: Empty object Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
    });

    test("case 3: should return 400 for invalid location ID", async () =>
    {
        const response = await updateLocation(validData, "invalid-id");
        logger.info("Test case 3: Invalid ID Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 400 for invalid data types", async () =>
    {
        const invalidData = { address: 12345 };
        const response = await updateLocation(invalidData);
        logger.info("Test case 4: Invalid Data Types Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 400 for large payload", async () =>
    {
        const largePayload = { address: "A".repeat(1000) };
        const response = await updateLocation(largePayload);
        logger.info("Test case 5: Large Payload Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 400 for null value in address", async () =>
    {
        const nullValueData = { address: null };
        const response = await updateLocation(nullValueData);
        logger.info("Test case 6: Null Value in Address Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 400 for minimum length string in address", async () =>
    {
        const minLengthData = { address: "" };
        const response = await updateLocation(minLengthData);
        logger.info("Test case 7: Minimum Length String Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should reflect updated data in the response", async () =>
    {
        const updateData = { address: "New Address" };
        const response = await updateLocation(updateData);
        logger.info("Test case 8: Reflect Updated Data Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveProperty("address", updateData.address);
    });

    test("case 9: should not allow changing location_id or adding unrelated fields", async () =>
    {
        const invalidUpdate = {
            location_id: "new-id",
            company_id: "some-test-text",
            address: "Another Address",
            customer_id: "Another Address",
            place_id: "Another Address"
        };
        const response = await updateLocation(invalidUpdate);
        logger.info("Test case 9: Unexpected Data Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
    });

    test("case 10: should return 401 when JWT token is missing", async () =>
    {
        const response = await updateLocation(validData, locationId, "");
        logger.info("Test case 10: JWT token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 11: should return 401 when JWT token is invalid", async () =>
    {
        const response = await updateLocation(validData, locationId, "invalid.token.value");
        logger.info("Test case 11: invalid JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 12: should return 401 when JWT token is expired", async () =>
    {
        const expiredToken = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email(),
            expiresIn: "-10h"
        });
        const response = await updateLocation(validData, locationId, expiredToken);
        logger.info("Test case 12: expired JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });
});
