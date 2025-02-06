import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { v4 as uuidv4 } from "uuid";
import { Credentials } from "@tests/config/api-tests/variables.config";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Delete Review API", () =>
{
    let loginRes: { jwt: string };
    let reviewId: string;

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        const review = await DataProvider.fetchReviews(loginRes.jwt);
        reviewId = review.review_id;
    });

    const nonExistentReviewId = uuidv4();

    const deleteReview = async (id: string = reviewId, jwt: string = loginRes.jwt) =>
    {
        return request(Credentials.BASE_URL)
            .delete(`/review/${id}`)
            .set("Authorization", jwt);
    };

    test("case 1: should successfully delete a review by ID", async () =>
    {
        const response = await deleteReview();
        logger.info("Test Case 1: Success Response:", response.body);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("deleteCount", 1);
        expect(response.body.data).toHaveProperty("id", reviewId);
    });

    test("case 2: should return 404 for non-existent review ID", async () =>
    {
        const response = await deleteReview(nonExistentReviewId);
        logger.info("Test Case 2: Non-Existent ID Response:", response.body);

        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid review ID format", async () =>
    {
        const response = await deleteReview("invalid-id");
        logger.info("Test Case 3: Invalid ID Format Response:", response.body);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 404 when trying to delete an already deleted review", async () =>
    {
        await deleteReview();
        const response = await deleteReview();
        logger.info("Test Case 4: Already Deleted Review Response:", response.body);

        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 404 for invalid URL endpoint", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .delete("/invalidEndpoint/");
        logger.info("Test Case 6: Invalid Endpoint Response:", response.body);

        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
    });

    test("case 9: should return 401 when JWT token is missing", async () =>
    {
        const response = await deleteReview(reviewId, "");
        logger.info("Test Case 9: JWT Token Missing Response:", response.body);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 10: should return 401 when JWT token is invalid", async () =>
    {
        const response = await deleteReview(reviewId, "invalid.token.value");
        logger.info("Test Case 10: Invalid JWT Token Response:", response.body);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
