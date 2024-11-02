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

describe("Get Review By ID API", () =>
{
    let jwt: string;
    let reviewId: string;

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
    });

    const getReviewById = async (id = reviewId, token: string = jwt) =>
    {
        return request(Credentials.BASE_URL)
            .get(`/review/${id}`)
            .set("Authorization", `Bearer ${token}`);
    };

    test("case 1: should successfully retrieve review details with a valid ID", async () =>
    {
        const response = await getReviewById();
        logger.info("Test Case 1: Success Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("review_id", reviewId);
        expect(response.body.data).toHaveProperty("user_id");
        expect(response.body.data).toHaveProperty("location_id");
        expect(response.body.data).toHaveProperty("comment");
        expect(response.body.data).toHaveProperty("is_paid");
        expect(response.body.data).toHaveProperty("created_at");
        expect(response.body.data).toHaveProperty("updated_at");
    });

    test("case 2: should return 400 for an invalid review ID format", async () =>
    {
        const response = await getReviewById("invalid-id");
        logger.info("Test Case 2: Invalid ID Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 404 for a non-existent review ID", async () =>
    {
        const response = await getReviewById(uuidv4());
        logger.info("Test Case 3: Not Found Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should ignore extra query parameters and return 200", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .get(`/review/${reviewId}?extra=unexpected`)
            .set("Authorization", `Bearer ${jwt}`);
        logger.info("Test Case 4: Extra Query Params Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
    });

    test("case 5: should return a valid response structure matching the expected schema", async () =>
    {
        const response = await getReviewById();
        logger.info("Test Case 5: Schema Check Response:", response.body, "Status: ", response.statusCode);

        const { data } = response.body;
        expect(response.statusCode).toBe(200);
        expect(data).toHaveProperty("review_id");
        expect(data).toHaveProperty("user_id");
        expect(data).toHaveProperty("location_id");
        expect(data).toHaveProperty("comment");
        expect(data).toHaveProperty("is_paid");
        expect(data).toHaveProperty("created_at");
        expect(data).toHaveProperty("updated_at");
    });

    test("case 6: should return 401 when JWT token is missing", async () =>
    {
        const response = await getReviewById(reviewId, "");
        logger.info("Test Case 6: JWT Missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 7: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getReviewById(reviewId, "invalid.token.value");
        logger.info("Test Case 7: Invalid JWT Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 8: should return 401 when JWT token is expired", async () =>
    {
        const expiredToken = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email(),
            expiresIn: "-10h"
        });

        const response = await getReviewById(reviewId, expiredToken);
        logger.info("Test Case 8: Expired JWT Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 9: should return 403 when accessing a review without required permissions", async () =>
    {
        const otherUserToken = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email()
        });

        const response = await getReviewById(reviewId, otherUserToken);
        logger.info("Test Case 9: Forbidden Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(403);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
    });
});
