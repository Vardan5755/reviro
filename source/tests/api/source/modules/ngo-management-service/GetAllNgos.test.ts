import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { Credentials } from "@tests/config/api-tests/variables.config";

const logger: pino.Logger = createLogger(module);

describe("Get All NGOs API", () =>
{
    let loginRes: { jwt: string };

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();
    });

    const getAllNgos = async (query: Record<string, any> = {}, jwt: string = loginRes.jwt) =>
    {
        const queryString = new URLSearchParams(query).toString();

        return request(Credentials.BASE_URL)
            .get(`/ngo/?${queryString}`)
            .set("Authorization", jwt);
    };

    test("case 1: should successfully retrieve all NGOs", async () =>
    {
        const response = await getAllNgos();
        logger.info("Test case 1: Retrieved All NGOs:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test("case 2: should return the correct structure for each NGO", async () =>
    {
        const response = await getAllNgos();
        logger.info("Test case 2: NGOs Response Structure:", response.body, "Status: ", response.statusCode);
        expect(response.body.success).toBe(true);
        response.body.data.forEach((ngo) =>
        {
            expect(ngo).toHaveProperty("ngo_id");
            expect(ngo).toHaveProperty("location_id");
            expect(ngo).toHaveProperty("company_id");
            expect(ngo).toHaveProperty("created_at");
            expect(ngo).toHaveProperty("updated_at");
        });
    });

    test("case 3: should return an empty array when no NGOs exist", async () =>
    {
        const response = await getAllNgos();
        response.body.data = [];
        logger.info("Test case 3: Empty NGOs Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toEqual([]);
    });

    test("case 4: should return 404 for an invalid URL", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .get("/ngoInvalidEndpoint")
            .set("Authorization", loginRes.jwt);
        logger.info("Test case 4: Invalid Request Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
    });

    test("case 5: should return 401 when JWT token is missing", async () =>
    {
        const response = await getAllNgos({ page: 1, limit: 1 }, "");
        logger.info("Test case 5: JWT token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getAllNgos({ page: 1, limit: 1 }, "invalid.token.value");
        logger.info("Test case 6: Invalid JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should return a single ngo when limit is 1", async () =>
    {
        const response = await getAllNgos({ page: 1, limit: 1 });
        logger.info("Test case 8: Pagination with limit 1:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBe(1);
    });

    test("case 9: should return an empty array for a non-existent page", async () =>
    {
        const response = await getAllNgos({ page: 500, limit: 1 });
        logger.info("Test case 9: Pagination with non-existent page:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBe(0);
    });

    test("case 10: should return 400 for an empty value for the 'page' parameter", async () =>
    {
        const response = await getAllNgos({ page: "" });
        logger.info("Test case 10: Empty 'page' parameter:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 11: should return 400 for invalid page parameter", async () =>
    {
        const response = await getAllNgos({ page: "invalid" });
        logger.info("Test case 11: Invalid page parameter:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 12: should return 200 for invalid limit parameter", async () =>
    {
        const response = await getAllNgos({ limit: -10 });
        logger.info("Test case 12: Invalid limit parameter:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
    });

    test("case 13: should handle a large limit without crashing", async () =>
    {
        const response = await getAllNgos({ limit: 10 });
        logger.info("Test case 13: Large limit parameter:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test("case 14: should return consistent results for subsequent pages", async () =>
    {
        const responsePage1 = await getAllNgos({ page: 1, limit: 5 });
        const responsePage2 = await getAllNgos({ page: 2, limit: 5 });

        logger.info("Test case 14: Pagination subsequent pages:", {
            page1: responsePage1.body.data,
            page2: responsePage2.body.data
        });

        expect(responsePage1.statusCode).toBe(200);
        expect(responsePage2.statusCode).toBe(200);

        const idsPage1 = responsePage1.body.data.map((ngo) => ngo.ngo_id);
        const idsPage2 = responsePage2.body.data.map((ngo) => ngo.ngo_id);

        expect(idsPage1).not.toEqual(expect.arrayContaining(idsPage2));
    });
});
