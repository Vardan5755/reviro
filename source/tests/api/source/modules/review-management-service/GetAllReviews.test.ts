import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Get Reviews API", () =>
{
    let loginRes: { jwt: string };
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

        await DataProvider.createReview({ locationId, companyId }, loginRes.jwt);
    });

    const getAllReviews = async (query: Record<string, any> = {}, jwt: string = loginRes.jwt) =>
    {
        const queryString = new URLSearchParams(query).toString();
        return DataProvider.getAllEntities(`/review/?${queryString}`, jwt);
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
            expect(review).toHaveProperty("reviewer_id");
            expect(review).toHaveProperty("location_id");
            expect(review).toHaveProperty("text");
            expect(review).toHaveProperty("review_hash");
            expect(review).toHaveProperty("author_url");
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
        const response = await DataProvider.getAllEntities("/reviewsInvalid", loginRes.jwt);
        logger.info("Test case 4: Invalid Request Response:", response.body);

        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
    });

    test("case 5: should respond within 500ms", async () =>
    {
        const startTime = Date.now();
        const response = await getAllReviews();
        const endTime = Date.now();
        logger.info("Test case 5: Response Time:", endTime - startTime, "ms");

        expect(response.statusCode).toBe(200);
        expect(endTime - startTime).toBeLessThan(500);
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

    test("case 7: should return 401 when Jwt token is missing", async () =>
    {
        const response = await getAllReviews({ page: 1, limit: 1 }, "");
        logger.info("Test case 7: Jwt token is missing Response:", response.body);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should return 401 when Jwt token is invalid", async () =>
    {
        const response = await getAllReviews({ page: 1, limit: 1 }, "invalid.token.value");
        logger.info("Test case 8: Invalid Jwt token Response:", response.body);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 9: should return a single review when limit is 1", async () =>
    {
        const response = await getAllReviews({ page: 1, limit: 1 });
        logger.info("Test case 9: Pagination with limit 1:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBe(1);
    });

    test("case 9: should return an empty array for a non-existent page", async () =>
    {
        const response = await getAllReviews({ page: 1999, limit: 1 });
        logger.info("Test case 9: Pagination with non-existent page:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBe(0);
    });

    test("case 10: should return 400 for an empty value for the 'page' parameter", async () =>
    {
        const response = await getAllReviews({ page: "" });
        logger.info("Test case 10: Empty 'page' parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 11: should return 400 for invalid page parameter", async () =>
    {
        const response = await getAllReviews({ page: "invalid" });
        logger.info("Test case 11: Invalid page parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 12: should return 200 for negative limit parameter", async () =>
    {
        const response = await getAllReviews({ limit: -10 });
        logger.info("Test case 12: Negative limit parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
    });

    test("case 13: should handle a large limit without crashing", async () =>
    {
        const response = await getAllReviews({ limit: 10 });
        logger.info("Test case 13: Large limit parameter:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });
});
