import request, { Response } from "supertest";
import dotenv from "dotenv";
import { Credentials } from "../../../../config/api-tests/variables.config";
import { JWT } from "../../../../../utils/jwt/JWT";
import { v4 as uuidv4 } from "uuid";
import { faker } from "@faker-js/faker";
import pino from "pino";
import { createLogger } from "../../../../../utils/logger/Log";

const logger: pino.Logger = createLogger(module);

dotenv.config();

describe("UpdateReview API", () =>
{
    let jwt: string;
    let reviewId: string;
    let user_id: string;

    beforeAll(async () =>
    {
        jwt = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email()
        });

        const reviews = await request(Credentials.BASE_URL)
            .get("/review/")
            .set("Authorization", `Bearer ${jwt}`);

        reviewId = reviews.body.data[0].review_id;

        const users = await request(Credentials.BASE_URL)
            .get("/user/")
            .set("Authorization", `Bearer ${jwt}`);

        user_id = users.body.data[0].user_id;
    });

    const updateReview = async (data, id: string = reviewId, token: string = jwt) =>
    {
        return request(Credentials.BASE_URL)
            .put(`/review/${id}`)
            .send(data)
            .set("Authorization", `Bearer ${token}`);
    };

    const validData = {
        comment: "Updated review comment",
        is_paid: "true"
    };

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
        expect(response.body.data).toHaveProperty("comment", validData.comment);
    });

    test("case 2: should return 400 for invalid review ID", async () =>
    {
        const response = await updateReview(validData, "invalid-id");
        logger.info("Test case 2: Invalid ID Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid data types", async () =>
    {
        const invalidData = { comment: 12345, is_paid: "true" };
        const response = await updateReview(invalidData);
        logger.info("Test case 3: Invalid Data Types Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 401 for missing JWT token", async () =>
    {
        const response = await updateReview(validData, reviewId, "");
        logger.info("Test case 4: Missing JWT Token Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 5: should return 401 for invalid JWT token", async () =>
    {
        const response = await updateReview(validData, reviewId, "invalid.token.value");
        logger.info("Test case 5: Invalid JWT Token Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 6: should return 401 for expired JWT token", async () =>
    {
        const expiredToken = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email(),
            expiresIn: "-1h"
        });
        const response = await updateReview(validData, reviewId, expiredToken);
        logger.info("Test case 6: Expired JWT Token Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 7: should return 200 for empty request body", async () =>
    {
        const response = await updateReview({});
        logger.info("Test case 7: Empty Body Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("comment");
        expect(response.body.data).toHaveProperty("user_id");
        expect(response.body.data).toHaveProperty("location_id");
    });

    test("case 8: should not allow unrelated fields in the update", async () =>
    {
        const invalidUpdate = {
            user_id,
            location_id: uuidv4(),
            comment: "Another Comment"
        };
        const response = await updateReview(invalidUpdate);
        logger.info("Test case 8: Unrelated Fields Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveProperty("comment", invalidUpdate.comment);
        expect(response.body.data).toHaveProperty("user_id");
        expect(response.body.data).toHaveProperty("location_id");
    });

    test("case 9: should return 400 for null value in comment", async () =>
    {
        const nullComment = { comment: null };
        const response = await updateReview(nullComment);
        logger.info("Test case 9: Null Comment Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
    });

    test("case 10: should return 400 for exceeding comment length", async () =>
    {
        const largeComment = { comment: "A".repeat(10001) };
        const response = await updateReview(largeComment);
        logger.info("Test case 10: Exceeding Comment Length Response:", response.body, "status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
    });
});
