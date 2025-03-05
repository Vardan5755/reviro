import { Credentials } from "@tests/config/api-tests/variables.config";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { DataProvider } from "@tests/utils/auth/DataProvider";
import { MockCompany } from "@tests/utils/mock-data/testData";

const logger: pino.Logger = createLogger(module);

describe("Create Company API", () =>
{
    let loginRes: { jwt: string };
    let customer: Record<string, any> = {};
    let validCompanyData: Record<string, any> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        customer = await DataProvider.createCustomer(loginRes.jwt);

        validCompanyData = {
            ...MockCompany,
            customer_id: customer.body.data.customer_id,
        }
    });

    const createCompany = async (data, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.createEntity("/company/create", data, jwt);
    };

    test("case 1: should successfully create a company with valid data", async () =>
    {
        const response = await createCompany(validCompanyData, loginRes.jwt);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("company_id");
        expect(response.body.data).toHaveProperty("name", validCompanyData.name);
        expect(response.body.data).toHaveProperty("customer_id", validCompanyData.customer_id);
    });

    test("case 2: should return 400 for missing required fields", async () =>
    {
        const incompleteData = { name: "InPoint" };
        const response = await createCompany(incompleteData);
        logger.info("Test case 2: Missing Fields Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid website URL format", async () =>
    {
        const invalidUrlData = {
            ...validCompanyData,
            website: "invalid-url"
        };
        const response = await createCompany(invalidUrlData);
        logger.info("Test case 3: Invalid Website Format Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 401 for missing authorization token", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .post("/company/create")
            .send(validCompanyData);
        logger.info("Test case 4: Missing Token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 401 for invalid authorization token", async () =>
    {
        const response = await createCompany(validCompanyData, "invalid.token.value");
        logger.info("Test case 5: Invalid Token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 400 for invalid customer_id format", async () =>
    {
        const invalidCustomerIdData = {
            ...validCompanyData,
            customer_id: "invalid-customer-id"
        };
        const response = await createCompany(invalidCustomerIdData);
        logger.info("Test case 6: Invalid Customer ID Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 400 for missing payload", async () =>
    {
        const response = await createCompany({});
        logger.info("Test case 7: Missing Payload Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should handle null value in a required field", async () =>
    {
        const nullNameData = {
            ...validCompanyData,
            name: null
        };
        const response = await createCompany(nullNameData);
        logger.info("Test case 8: Null Field Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 9: should successfully create 10 companies concurrently", async () =>
    {
        const companiesData = Array.from({ length: 10 }, () => ({
            ...MockCompany,
            customer_id: validCompanyData.customer_id,
        }));

        const createCompanyPromises = companiesData.map((company) => createCompany(company));

        const responses = await Promise.all(createCompanyPromises);

        responses.forEach((response, index) =>
        {
            logger.info(`Company ${index + 1}: Response Status:`, response.statusCode);
            logger.info(`Company ${index + 1}: Response Body:`, response.body);

            expect(response.statusCode).toBe(201);
            expect(response.body).toHaveProperty("success", true);
            expect(response.body.data).toHaveProperty("company_id");
            expect(response.body.data).toHaveProperty("name", companiesData[index].name);
            expect(response.body.data).toHaveProperty("customer_id", companiesData[index].customer_id);
        });

        logger.info(`Successfully created ${responses.length} companies.`);
    });
});
