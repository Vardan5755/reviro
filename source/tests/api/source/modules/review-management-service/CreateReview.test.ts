import { Credentials } from "@tests/config/api-tests/variables.config";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { DataProvider } from "@tests/utils/auth/DataProvider";
import { MockReview } from "@tests/utils/mock-data/testData";

const logger: pino.Logger = createLogger(module);

describe("Create Review API", () =>
{
    let loginRes: { jwt: string };
    let companyId: string
    let company: Record<string, any> = {};
    let customerId: string;
    let customer: Record<string, any> = {};
    let locationId: string;
    let location: Record<string, any> = {};
    let validData: Record<string, any> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        customer = await DataProvider.createCustomer(loginRes.jwt);
        customerId = customer.body.data.customer_id;

        company = await DataProvider.createCompany({ customerId }, loginRes.jwt);
        companyId = company.body.data.company_id;

        location = await DataProvider.createLocation({ customerId, companyId }, loginRes.jwt);
        locationId = location.body.data[0].location_id;

        validData = {
            ...MockReview,
            location_id: locationId,
            company_id: companyId,
        }
    });

    const createReview = async (data, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.createEntity("/review/create", data, jwt);
    };

    test("case 1: should successfully create with valid data", async () =>
    {
        const response = await createReview(validData);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("review_id");
        expect(response.body.data).toHaveProperty("rating", validData.rating);
        expect(response.body.data).toHaveProperty("source", validData.source);
    });

    test("case 2: should return 400 for missing required fields", async () =>
    {
        const incompleteData = { name: "InPoint" };
        const response = await createReview(incompleteData);
        logger.info("Test case 2: Missing Fields Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid value", async () =>
    {
        const invalidUrlData = {
            ...validData,
            source: "invalid_source"
        };
        const response = await createReview(invalidUrlData);
        logger.info("Test case 3: Invalid value Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 201 for missing authorization token", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .post("/review/create")
            .send(validData);

        logger.info("Test case 4: Missing Token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("review_id");
        expect(response.body.data).toHaveProperty("rating", validData.rating);
        expect(response.body.data).toHaveProperty("source", validData.source);
    });

    test("case 5: should return 201 for invalid authorization token", async () =>
    {
        const response = await createReview(validData, "invalid.token.value");
        logger.info("Test case 5: Invalid Token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("review_id");
        expect(response.body.data).toHaveProperty("rating", validData.rating);
        expect(response.body.data).toHaveProperty("source", validData.source);
    });

    test("case 6: should return 400 for invalid id format", async () =>
    {
        const invalidData = {
            ...validData,
            location_id: "invalid_id"
        };
        const response = await createReview(invalidData);
        logger.info("Test case 6: Invalid ID Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 400 for missing payload", async () =>
    {
        const response = await createReview({});
        logger.info("Test case 7: Missing Payload Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should handle null value in a required field", async () =>
    {
        const nullNameData = {
            ...validData,
            company_id: null
        };
        const response = await createReview(nullNameData);
        logger.info("Test case 8: Null Field Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 9: should successfully create 10 item concurrently", async () =>
    {
        const Data = Array.from({ length: 10 }, () => ({
            ...MockReview,
            location_id: locationId,
            company_id: companyId,
        }));

        const createReviewPromises = Data.map((review) => createReview(review));

        const responses = await Promise.all(createReviewPromises);

        responses.forEach((response, index) =>
        {
            logger.info(`Company ${index + 1}: Response Status:`, response.statusCode);
            logger.info(`Company ${index + 1}: Response Body:`, response.body);

            expect(response.statusCode).toBe(201);
            expect(response.body).toHaveProperty("success", true);
            expect(response.body.data).toHaveProperty("review_id");
            expect(response.body.data).toHaveProperty("location_id");
            expect(response.body.data).toHaveProperty("company_id");
        });

        logger.info(`Successfully created ${responses.length} companies.`);
    });
});
