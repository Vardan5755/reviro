import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { v4 as uuidv4 } from "uuid";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Get Review By ID API", () =>
{
    let loginRes: { jwt: string };
    let reviewId: string;
    let review: Record<string, any> = {};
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
    });

    const getReviewById = async (id = reviewId, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.getEntityById(`/review/${id}`, jwt);
    };

    test("case 1: should successfully retrieve review details with a valid ID", async () =>
    {
        const response = await getReviewById();
        logger.info("Test Case 1: Success Response:", response.body, "Status: ", response.statusCode);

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
        const response = await DataProvider.getEntityById(`/review/${reviewId}?extra=unexpected`, loginRes.jwt);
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
        expect(data).toHaveProperty("reviewer_id");
        expect(data).toHaveProperty("location_id");
        expect(data).toHaveProperty("text");
        expect(data).toHaveProperty("review_hash");
        expect(data).toHaveProperty("author_url");
        expect(data).toHaveProperty("created_at");
        expect(data).toHaveProperty("updated_at");
    });

    test("case 6: should return 401 when JWT token is missing", async () =>
    {
        const response = await getReviewById(reviewId, "");
        logger.info("Test Case 6: JWT Missing Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getReviewById(reviewId, "invalid.token.value");
        logger.info("Test Case 7: Invalid JWT Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    // TODO do we have login_type CUSTOMER_LOGIN
    // test("case 9: should return 403 when accessing a review without required permissions", async () =>
    // {
    //     const userWithoutPermissionSession = await AuthManager.login("john.doe@example.com", "password123", "CUSTOMER_LOGIN");
    //     const response = await getReviewById(reviewId, userWithoutPermissionSession.jwt);
    //     logger.info("Test Case 9: Forbidden Response:", response.body, "Status: ", response.statusCode);
    //     expect(response.statusCode).toBe(403);
    //     expect(response.body).toHaveProperty("success", false);
    //     expect(response.body.errors[0]).toHaveProperty("message");
    // });
});
