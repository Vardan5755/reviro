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

describe("Delete Review API", () =>
{
    let jwt: string;
    let validReviewId: string;

    beforeAll(async () =>
    {
        jwt = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email()
        });

        const reviews = await request(Credentials.BASE_URL)
            .get("/review/")
            .set("Authorization", `Bearer ${jwt}`);

        validReviewId = reviews.body.data[0].review_id;
    });

    const nonExistentReviewId = uuidv4();

    const deleteReview = async (id: string, token: string = jwt) =>
    {
        return request(Credentials.BASE_URL)
            .delete(`/review/${id}`)
            .set("Authorization", `Bearer ${token}`);
    };

    test("case 1: should successfully delete a review by ID", async () =>
    {
        const response = await deleteReview(validReviewId);
        logger.info("Test Case 1: Success Response:", response.body);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("deleteCount", 1);
        expect(response.body.data).toHaveProperty("id", validReviewId);
    });

    test("case 2: should return 404 for non-existent review ID", async () =>
    {
        const response = await deleteReview(nonExistentReviewId);
        logger.info("Test Case 2: Non-Existent ID Response:", response.body);

        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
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
        await deleteReview(validReviewId);
        const response = await deleteReview(validReviewId);
        logger.info("Test Case 4: Already Deleted Review Response:", response.body);

        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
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
        const response = await deleteReview(validReviewId, "");
        logger.info("Test Case 9: JWT Token Missing Response:", response.body);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 10: should return 401 when JWT token is invalid", async () =>
    {
        const response = await deleteReview(validReviewId, "invalid.token.value");
        logger.info("Test Case 10: Invalid JWT Token Response:", response.body);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 11: should return 401 when JWT token is expired", async () =>
    {
        const expiredToken = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email(),
            expiresIn: "-10h"
        });

        const response = await deleteReview(validReviewId, expiredToken);
        logger.info("Test Case 11: Expired JWT Token Response:", response.body);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });
});
