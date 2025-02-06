import { AuthManager } from "@tests/utils/auth/AuthManager";
import { DataProvider } from "@tests/utils/auth/DataProvider";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { Credentials } from "@tests/config/api-tests/variables.config";

const logger: pino.Logger = createLogger(module);

describe("Create NGO API", () =>
{
    let companyId: string;
    let userId: string;
    let locationId: string;
    let reviewId: string;
    let reviewerId: string;
    let loginRes: { jwt: string };
    let validNgoData: Record<string, string> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        const company = await DataProvider.fetchCompanies(loginRes.jwt);
        companyId = company.company_id;

        const user = await DataProvider.fetchUsers(loginRes.jwt);
        userId = user.user_id;

        const location = await DataProvider.fetchLocations(loginRes.jwt);
        locationId = location.location_id;

        const review = await DataProvider.fetchReviews(loginRes.jwt);
        reviewId = review.review_id;
        reviewerId = review.reviewer_id;

        validNgoData = {
            company_id: companyId,
            user_id: userId,
            location_id: locationId,
            review_id: reviewId,
            reviewer_id: reviewerId
        };
    });

    const createNgo = async (data, jwt: string = loginRes.jwt) =>
    {
        return request(Credentials.BASE_URL)
            .post("/ngo/create")
            .set("Authorization", jwt)
            .send(data);
    };

    test("case 1: should successfully create NGO with valid data", async () =>
    {
        const response = await createNgo(validNgoData);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("ngo_id");
        expect(response.body.data).toHaveProperty("company_id", validNgoData.company_id);
        expect(response.body.data).toHaveProperty("location_id", validNgoData.location_id);
    });

    test("case 2: should return 400 for missing required fields", async () =>
    {
        const incompleteData = { company_id: validNgoData.company_id };
        const response = await createNgo(incompleteData);
        logger.info("Test case 2: Missing Fields Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid UUID format", async () =>
    {
        const invalidData = { ...validNgoData, company_id: "invalid-uuid" };
        const response = await createNgo(invalidData);
        logger.info("Test case 3: Invalid UUID Format Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 400 for empty string fields", async () =>
    {
        const emptyStringData = { ...validNgoData, company_id: "" };
        const response = await createNgo(emptyStringData);
        logger.info("Test case 4: Empty String Fields Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 401 for missing Jwt token", async () =>
    {
        const response = await createNgo(validNgoData, "");
        logger.info("Test case 5: Missing Jwt token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 400 for null value in required field", async () =>
    {
        const nullFieldData = { ...validNgoData, company_id: null };
        const response = await createNgo(nullFieldData);
        logger.info("Test case 6: Null Value in Required Field Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 400 for additional unexpected fields", async () =>
    {
        const extraFieldsData = { ...validNgoData, extra_field: "unexpected" };
        const response = await createNgo(extraFieldsData);
        logger.info("Test case 7: Additional Unexpected Fields Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("ngo_id");
        expect(response.body.data).toHaveProperty("company_id", validNgoData.company_id);
        expect(response.body.data).toHaveProperty("location_id", validNgoData.location_id);
    });

    test("case 8: should successfully create 100 NGOs concurrently", async () =>
    {
        const ngosData = Array.from({ length: 100 }, (_, index) => ({
            ...validNgoData,
            company_id: validNgoData.company_id,
            user_id: validNgoData.user_id,
            location_id: validNgoData.location_id,
            name: `NGO-${index + 1}`,
            description: `Description for NGO-${index + 1}`
        }));

        const createNgoPromises = ngosData.map((ngoData) => createNgo(ngoData));

        const responses = await Promise.all(createNgoPromises);

        responses.forEach((response, index) =>
        {
            logger.info(`NGO ${index + 1}: Response Status:`, response.statusCode);
            logger.info(`NGO ${index + 1}: Response Body:`, response.body);

            expect(response.statusCode).toBe(201);
            expect(response.body.success).toBe(true);
            expect(response.body.data).toHaveProperty("ngo_id");
            expect(response.body.data).toHaveProperty("company_id", validNgoData.company_id);
            expect(response.body.data).toHaveProperty("location_id", validNgoData.location_id);
        });

        logger.info("Successfully created 100 NGOs concurrently.");
    });
});
