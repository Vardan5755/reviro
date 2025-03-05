import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { v4 as uuidv4 } from "uuid";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Delete Location API", () =>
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

    const deleteLocation = async (id: string | boolean = locationId, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.deleteEntity(`/location/${id}`, jwt)
    };

    test("case 1: should successfully delete a location by ID", async () =>
    {
        const response = await deleteLocation();
        logger.info("Test case 1: Success Response:", response.body);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("id", locationId);
    });

    test("case 2: should return 404 for non-existent location ID", async () =>
    {
        const response = await deleteLocation(uuidv4());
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
        await deleteLocation();
        const response = await deleteLocation();
        logger.info("Test case 4: Already Deleted Location Response:", response.body);

        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 404 for invalid URL endpoint", async () =>
    {
        const response = await DataProvider.deleteEntity("/invalidEndpoint/", loginRes.jwt)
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
