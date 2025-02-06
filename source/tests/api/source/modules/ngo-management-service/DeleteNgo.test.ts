import { AuthManager } from "@tests/utils/auth/AuthManager";
import { DataProvider } from "@tests/utils/auth/DataProvider";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { v4 as uuidv4 } from "uuid";
import { Credentials } from "@tests/config/api-tests/variables.config";

const logger: pino.Logger = createLogger(module);

describe("Delete NGO API", () =>
{
    let loginRes: { jwt: string };
    let ngoId: string;

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        const ngo = await DataProvider.fetchNgos(loginRes.jwt);
        ngoId = ngo.ngo_id;
    });

    const deleteNgo = async (id: string = ngoId, jwt: string = loginRes.jwt) =>
    {
        return request(Credentials.BASE_URL)
            .delete(`/ngo/${id}`)
            .set("Authorization", jwt);
    };

    test("case 1: should successfully delete an NGO by ID", async () =>
    {
        const response = await deleteNgo();
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("deleteCount", 1);
        expect(response.body.data).toHaveProperty("id", ngoId);
    });

    test("case 2: should return 404 for non-existent NGO ID", async () =>
    {
        const response = await deleteNgo(uuidv4());
        logger.info("Test case 2: Non-existent ID Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid NGO ID format", async () =>
    {
        const response = await deleteNgo("invalid-id");
        logger.info("Test case 3: Invalid ID Format Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 404 when deleting an already deleted NGO", async () =>
    {
        const response = await deleteNgo();
        logger.info("Test case 4: Already Deleted NGO Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 404 for invalid URL endpoint", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .delete("/invalidEndpoint/");
        logger.info("Test case 5: Invalid Endpoint Response:", response.body, "Status: ", response.statusCode);
        expect(response.body.success).toBe(false);
        expect(response.statusCode).toBe(404);
    });

    test("case 6: should return 401 Jwt token token is missing", async () =>
    {
        const response = await deleteNgo(ngoId, "");
        logger.info("Test case 6: Jwt token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 401 when Jwt token is invalid", async () =>
    {
        const response = await deleteNgo(ngoId, "invalid.token.value");
        logger.info("Test case 7: Invalid Jwt token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
