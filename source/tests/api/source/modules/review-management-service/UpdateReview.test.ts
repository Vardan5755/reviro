import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { Response } from "supertest";
import { v4 as uuidv4 } from "uuid";
import { DataProvider } from "@tests/utils/auth/DataProvider";
import { MockReviewUpdate } from "@tests/utils/mock-data/testData";

const logger: pino.Logger = createLogger(module);

describe("UpdateReview API", () =>
{
    let loginRes: { jwt: string };
    let reviewId: string;
    let review: Record<string, any> = {};
    let userId: string;
    let user: Record<string, any> = {};
    let locationId: string;
    let location: Record<string, any> = {};
    let companyId: string;
    let company: Record<string, any> = {};
    let customerId: string;
    let customer: Record<string, any> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        customer = await DataProvider.createCustomer(loginRes.jwt);
        customerId = customer.body.data.customer_id;

        company = await DataProvider.createCompany({ customerId }, loginRes.jwt);
        companyId = company.body.data.company_id;

        location = await DataProvider.createLocation({ customerId, companyId }, loginRes.jwt);
        locationId = location.body.data[0].location_id;

        review = await DataProvider.createReview({ locationId, companyId }, loginRes.jwt);
        reviewId = review.body.data.review_id;

        user = await DataProvider.createUser({ locationId }, loginRes.jwt);
        userId = user.body.data.user_id;
    });

    const updateReview = async (data: Record<string, any> = {}, id: string = reviewId, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.updateEntity(`/review/${id}`, data, jwt);
    };

    const validData = { ...MockReviewUpdate };

    test("case 1: should successfully update review with valid data", async () =>
    {
        let response: Response;

        try
        {
            response = await updateReview(validData);
        }
        catch (error)
        {
            logger.info("Test case 1: Error Response:", error);
        }

        logger.info("Test case 1: Success Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("review_id", reviewId);
        expect(response.body.data).toHaveProperty("reviewer_id");
        expect(response.body.data).toHaveProperty("location_id");
        expect(response.body.data).toHaveProperty("text");
        expect(response.body.data).toHaveProperty("review_hash");
        expect(response.body.data).toHaveProperty("author_url");
        expect(response.body.data).toHaveProperty("created_at");
        expect(response.body.data).toHaveProperty("updated_at");
    });

    test("case 2: should return 400 for invalid review ID", async () =>
    {
        const response = await updateReview(validData, "invalid-id");
        logger.info("Test case 2: Invalid ID Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 401 for missing Jwt token", async () =>
    {
        const response = await updateReview(validData, reviewId, "");
        logger.info("Test case 3: Missing Jwt token Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 401 for invalid Jwt token", async () =>
    {
        const response = await updateReview(validData, reviewId, "invalid.token.value");
        logger.info("Test case 4: Invalid Jwt token Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 200 for empty request body", async () =>
    {
        const response = await updateReview({});
        logger.info("Test case 5: Empty Body Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("review_id", reviewId);
        expect(response.body.data).toHaveProperty("reviewer_id");
        expect(response.body.data).toHaveProperty("location_id");
        expect(response.body.data).toHaveProperty("text");
        expect(response.body.data).toHaveProperty("review_hash");
        expect(response.body.data).toHaveProperty("author_url");
        expect(response.body.data).toHaveProperty("created_at");
        expect(response.body.data).toHaveProperty("updated_at");
    });

    test("case 6: should disregard unrelated fields in the update", async () =>
    {
        const invalidUpdate = {
            user_id: userId,
            location_id: uuidv4(),
            comment: "Another Comment"
        };
        const response = await updateReview(invalidUpdate);
        logger.info("Test case 6: Unrelated Fields Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("review_id", reviewId);
        expect(response.body.data).toHaveProperty("reviewer_id");
        expect(response.body.data).toHaveProperty("location_id");
        expect(response.body.data).toHaveProperty("text");
        expect(response.body.data).toHaveProperty("review_hash");
        expect(response.body.data).toHaveProperty("author_url");
        expect(response.body.data).toHaveProperty("created_at");
        expect(response.body.data).toHaveProperty("updated_at");
    });

    test("case 7: should return 200 for null value in comment", async () =>
    {
        const nullComment = { comment: null };
        const response = await updateReview(nullComment);
        logger.info("Test case 7: Null Comment Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("review_id", reviewId);
        expect(response.body.data).toHaveProperty("reviewer_id");
        expect(response.body.data).toHaveProperty("location_id");
        expect(response.body.data).toHaveProperty("text");
        expect(response.body.data).toHaveProperty("review_hash");
        expect(response.body.data).toHaveProperty("author_url");
        expect(response.body.data).toHaveProperty("created_at");
        expect(response.body.data).toHaveProperty("updated_at");
    });

    test("case 8: should return 200 for exceeding comment length", async () =>
    {
        const largeComment = { comment: "A".repeat(10001) };
        const response = await updateReview(largeComment);
        logger.info("Test case 8: Exceeding Comment Length Response:", response.body, "status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("review_id", reviewId);
        expect(response.body.data).toHaveProperty("reviewer_id");
        expect(response.body.data).toHaveProperty("location_id");
        expect(response.body.data).toHaveProperty("text");
        expect(response.body.data).toHaveProperty("review_hash");
        expect(response.body.data).toHaveProperty("author_url");
        expect(response.body.data).toHaveProperty("created_at");
        expect(response.body.data).toHaveProperty("updated_at");
    });
});
