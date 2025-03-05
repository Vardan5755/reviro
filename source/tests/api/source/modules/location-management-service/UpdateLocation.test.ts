import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { Response } from "supertest";
import { DataProvider } from "@tests/utils/auth/DataProvider";
import { v4 as uuidv4 } from "uuid";

const logger: pino.Logger = createLogger(module);

describe("Update Location API", () =>
{
    let loginRes: { jwt: string };
    let customerId: string;
    let customer: Record<string, any> = {};
    let companyId: string;
    let company: Record<string, any> = {};
    let locationId: string;
    let location: Record<string, any> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        customer = await DataProvider.createCustomer(loginRes.jwt);
        customerId = customer.body.data.customer_id;

        company = await DataProvider.createCompany({ customerId }, loginRes.jwt);
        companyId = company.body.data.company_id;

        location = await DataProvider.createLocation({ customerId, companyId }, loginRes.jwt);
        locationId = location.body.data[0].location_id;
    });

    const updateLocation = async (data: Record<string, any> = {}, id: string = locationId, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.updateEntity(`/location/${id}`, data, jwt);
    };

    const validData = { address: "Sayat Nova" };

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

    test("case 6: should return 200 for null value in address", async () =>
    {
        const nullValueData = { address: null };
        const response = await updateLocation(nullValueData);
        logger.info("Test case 6: Null Value in Address Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
    });

    test("case 7: should return 200 for minimum length string in address", async () =>
    {
        const minLengthData = { address: "" };
        const response = await updateLocation(minLengthData);
        logger.info("Test case 7: Minimum Length String Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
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
            location_id: uuidv4(),
            company_id: uuidv4(),
            address: "Another updated Address",
            customer_id: uuidv4(),
            place_id: uuidv4()
        };
        const response = await updateLocation(invalidUpdate);
        logger.info("Test case 9: Unexpected Data Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
    });

    test("case 10: should return 401 when Jwt token is missing", async () =>
    {
        const response = await updateLocation(validData, locationId, "");
        logger.info("Test case 10: Jwt token is missing Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 11: should return 401 when Jwt token is invalid", async () =>
    {
        const response = await updateLocation(validData, locationId, "invalid.token.value");
        logger.info("Test case 11: invalid Jwt token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
