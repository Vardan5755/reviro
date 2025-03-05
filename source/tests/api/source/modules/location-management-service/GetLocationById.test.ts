import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { v4 as uuidv4 } from "uuid";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Get Location By ID API", () =>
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

    const getLocationById = async (id = locationId, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.getEntityById(`/location/${id}`, jwt);
    };

    test("case 1: should successfully retrieve location details with valid ID", async () =>
    {
        const response = await getLocationById(locationId);
        logger.info("Test Case 1: Success Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("location_id", locationId);
        expect(response.body.data).toHaveProperty("company_id");
        expect(response.body.data).toHaveProperty("address");
        expect(response.body.data).toHaveProperty("created_at");
        expect(response.body.data).toHaveProperty("updated_at");
    });

    test("case 2: should return 404 for invalid location ID format", async () =>
    {
        const response = await getLocationById("invalid-id");
        logger.info("Test Case 2: Invalid ID Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 404 for non-existing location ID", async () =>
    {
        const response = await getLocationById(uuidv4());
        logger.info("Test Case 3: Not Found Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should ignore extra query parameters and return 200", async () =>
    {
        const response = await DataProvider.getEntityById(`/location/${locationId}?extra=unexpected`, loginRes.jwt);
        logger.info("Test Case 4: Extra Query Params Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
    });

    test("case 5: should return a response matching the expected schema", async () =>
    {
        const response = await getLocationById();
        logger.info("Test Case 5: Schema Check Response:", response.body, "status: ", response.statusCode);

        const { data } = response.body;
        expect(response.statusCode).toBe(200);
        expect(data).toHaveProperty("location_id");
        expect(data).toHaveProperty("company_id");
        expect(data).toHaveProperty("address");
        expect(data).toHaveProperty("created_at");
        expect(data).toHaveProperty("updated_at");
    });

    test("case 7: should return 200 when Jwt token is missing", async () =>
    {
        const response = await getLocationById(locationId, "");
        logger.info("Test case 7: Jwt token is missing Response:", response.body, "Status: ", response.statusCode);

        expect(response.body).toHaveProperty("success", true);
        expect(response.statusCode).toBe(200);
    });

    test("case 8: should return 200 when Jwt token is invalid", async () =>
    {
        const response = await getLocationById(locationId, "invalid.token.value");
        logger.info("Test case 8: invalid Jwt token Response:", response.body, "Status: ", response.statusCode);

        expect(response.body).toHaveProperty("success", true);
        expect(response.statusCode).toBe(200);
    });
});
