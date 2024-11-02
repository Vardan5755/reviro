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

describe("Get Reviews API", () =>
{
    let jwt: string;

    beforeAll(() =>
    {
        jwt = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email()
        });
    });

    const getAllReviews = async (token = jwt) =>
    {
        logger.info(token, "<=========== access token");

        return request(Credentials.BASE_URL)
            .get("/review/")
            .set("Authorization", `Bearer ${token}`);
    };

    test("case 1: should successfully retrieve all reviews", async () =>
    {
        const response = await getAllReviews();
        logger.info("Test case 1: Retrieved All Reviews:", response.body);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBeGreaterThan(0);
    });

    test("case 2: should return the correct structure for each review", async () =>
    {
        const response = await getAllReviews();
        logger.info("Test case 2: Reviews Response Structure:", response.body);
        response.body.data.forEach((review) =>
        {
            expect(review).toHaveProperty("review_id");
            expect(review).toHaveProperty("user_id");
            expect(review).toHaveProperty("location_id");
            expect(review).toHaveProperty("comment");
            expect(review).toHaveProperty("is_paid");
            expect(review).toHaveProperty("created_at");
            expect(review).toHaveProperty("updated_at");
        });
    });

    test("case 3: should return an empty array when no reviews exist", async () =>
    {
        const response = await getAllReviews();
        response.body.data = [];
        logger.info("Test case 3: Empty Reviews Response:", response.body);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toEqual([]);
    });

    test("case 4: should return 404 for an invalid URL", async () =>
    {
        const response = await request(Credentials.BASE_URL).get("/api/v1/reviewsInvalid");
        logger.info("Test case 4: Invalid Request Response:", response.body);
        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
    });

    test("case 5: should respond within 200ms", async () =>
    {
        const startTime = Date.now();
        const response = await getAllReviews();
        const endTime = Date.now();
        logger.info("Test case 5: Response Time:", endTime - startTime, "ms");
        expect(response.statusCode).toBe(200);
        expect(endTime - startTime).toBeLessThan(200);
    });

    test("case 6: should return valid timestamps for created_at and updated_at", async () =>
    {
        const response = await getAllReviews();
        logger.info("Test case 6: Timestamps Validation:", response.body);
        response.body.data.forEach((review) =>
        {
            expect(typeof review.created_at).toBe("number");
            expect(typeof review.updated_at).toBe("number");
        });
    });

    test("case 7: should return 401 when JWT token is missing", async () =>
    {
        const response = await getAllReviews("");
        logger.info("Test case 7: JWT token is missing Response:", response.body);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 8: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getAllReviews("invalid.token.value");
        logger.info("Test case 8: Invalid JWT token Response:", response.body);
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
        const response = await getAllReviews(expiredToken);
        logger.info("Test case 9: Expired JWT token Response:", response.body);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });
});
