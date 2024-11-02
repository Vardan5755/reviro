import request from "supertest";
import dotenv from "dotenv";
import { Credentials } from "../../../../config/api-tests/variables.config";
import { JWT } from "../../../../../modules/authentication-management-service/authorization/verify/jwt/JWT";
import { v4 as uuidv4 } from "uuid";
import { faker } from "@faker-js/faker";
import pino from "pino";
import { createLogger } from "../../../../../utils/logger/Log";

const logger: pino.Logger = createLogger(module);

dotenv.config();

describe("Get Company By ID API", () =>
{
    let jwt: string;
    let companyId: string;

    beforeAll(async () =>
    {
        jwt = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email()
        });

        const companies = await request(Credentials.BASE_URL)
            .get("/company/")
            .set("Authorization", `Bearer ${jwt}`);

        companyId = companies.body.data[0].company_id;
    });

    const getCompanyById = async (id: string = companyId, token: string = jwt) =>
    {
        return request(Credentials.BASE_URL)
            .get(`/company/${id}`)
            .set("Authorization", `Bearer ${token}`);
    };

    test("case 1: should successfully retrieve company details with valid ID", async () =>
    {
        const response = await getCompanyById(companyId);
        logger.info("Test Case 1: Success Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("company_id", companyId);
        expect(response.body.data).toHaveProperty("name");
    });

    test("case 2: should return 400 for invalid company ID", async () =>
    {
        const response = await getCompanyById("invalid-id");
        logger.info("Test Case 2: Invalid ID Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 404 for non-existing company ID", async () =>
    {
        const response = await getCompanyById(uuidv4());
        logger.info("Test Case 3: Not Found Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should ignore extra query parameters and return 200", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .get(`/company/${companyId}?extra=unexpected`)
            .set("Authorization", `Bearer ${jwt}`);
        logger.info("Test Case 4: Extra Query Params Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
    });

    test("case 5: should return a response matching the expected schema", async () =>
    {
        const response = await getCompanyById();
        logger.info("Test Case 5: Schema Check Response:", response.body, "Status: ", response.statusCode);

        const { data } = response.body;
        expect(response.statusCode).toBe(200);
        expect(data).toHaveProperty("company_id");
        expect(data).toHaveProperty("customer_id");
        expect(data).toHaveProperty("name");
        expect(data).toHaveProperty("website");
        expect(data).toHaveProperty("nature_of_business");
        expect(data).toHaveProperty("created_at");
        expect(data).toHaveProperty("updated_at");
    });

    test("case 7: should return 404 for a deleted company", async () =>
    {
        const response = await getCompanyById("a3cc5bbf-65af-4cba-974d-5068de9de267");
        logger.info("Test Case 7: Deleted Company Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
    });

    test("case 8: should return 401 when JWT token is missing", async () =>
    {
        const response = await getCompanyById(companyId, "");
        logger.info("Test case 8: JWT token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 9: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getCompanyById(companyId, "invalid.token.value");
        logger.info("Test case 9: invalid JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 10: should return 401 when JWT token is expired", async () =>
    {
        const expiredToken = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email(),
            expiresIn: "-10h"
        });
        const response = await getCompanyById(companyId, expiredToken);
        logger.info("Test case 10: expired JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });
});
