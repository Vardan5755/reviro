import { Credentials } from "@tests/config/api-tests/variables.config";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";

const logger: pino.Logger = createLogger(module);

describe("Get User Profile With JWT API", () =>
{
    let loginRes: { jwt: string };

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();
    });

    const getByJwt = async (jwt: string = loginRes.jwt) =>
    {
        return request(Credentials.BASE_URL)
            .get("/auth/profile")
            .set("Authorization", jwt);
    };

    test("case 1: should successfully retrieve a item by valid JWT", async () =>
    {
        const response = await getByJwt();
        logger.info("Test case 1: Retrieved User with JWT:", response.body, response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveProperty("id");
        expect(response.body.data).toHaveProperty("login_type");
        expect(response.body.data).toHaveProperty("access_token");
        expect(response.body.data).toHaveProperty("password");
        expect(response.body.data).toHaveProperty("email");
        expect(response.body.data).toHaveProperty("roles");
        expect(Array.isArray(response.body.data.roles)).toBe(true);
    });

    test("case 2: should return 401 when JWT token is missing", async () =>
    {
        const response = await getByJwt("");
        logger.info("Test case 2: JWT token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getByJwt("invalid.token.value");
        logger.info("Test case 3: invalid JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getByJwt("BearerJan eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJsb2dpbl90eXBlIjoiVVNFUl9MT0dJTiIsImlhdCI6MTczNzczMzg0NiwiZXhwIjoxNzM3ODIwMjQ2LCJzdWIiOiIyNjEzMmFhYy1iMTZlLTRiOWItOWNmOS01ZGYxYTUzNWI1NTEifQ.FPlA3sRBWf6Lonz0P28A8pKjauFNf33nn9gml5xJIsA");
        logger.info("Test case 4: invalid JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
