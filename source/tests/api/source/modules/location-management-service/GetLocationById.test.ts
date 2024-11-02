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

describe("Get Location By ID API", () =>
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

    const getLocationById = async (id = locationId, token: string = jwt) =>
    {
        return request(Credentials.BASE_URL)
            .get(`/location/${id}`)
            .set("Authorization", `Bearer ${token}`);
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

    test("case 2: should return 400 for invalid location ID format", async () =>
    {
        const response = await getLocationById("invalid-id");
        logger.info("Test Case 2: Invalid ID Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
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
        const response = await request(Credentials.BASE_URL)
            .get(`/location/${locationId}?extra=unexpected`)
            .set("Authorization", `Bearer ${jwt}`);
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

    test("case 7: should return 401 when JWT token is missing", async () =>
    {
        const response = await getLocationById(locationId, "");
        logger.info("Test case 7: JWT token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 8: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getLocationById(locationId, "invalid.token.value");
        logger.info("Test case 8: invalid JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 9: should return 401 when JWT token is expired", async () =>
    {
        const expiredToken = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email(),
            expiresIn: "-10h"
        });
        const response = await getLocationById(locationId, expiredToken);
        logger.info("Test case 9: expired JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });
});
