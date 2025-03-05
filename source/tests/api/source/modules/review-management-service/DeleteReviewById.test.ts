import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { v4 as uuidv4 } from "uuid";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Delete Review API", () =>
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

    const deleteReview = async (id: string | boolean = reviewId, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.deleteEntity(`/review/${id}`, jwt)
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
        const response = await deleteReview(uuidv4());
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
        const response = await DataProvider.deleteEntity("/invalidEndpoint/", loginRes.jwt)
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
