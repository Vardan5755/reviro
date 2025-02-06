import { Credentials } from "@tests/config/api-tests/variables.config";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { LoginTypes } from "@tests/utils/auth/LoginTypes";

const logger: pino.Logger = createLogger(module);

describe("Login API", () =>
{
    let validData: Record<string, any> = {};

    beforeAll(async () =>
    {
        validData = {
            login_type: LoginTypes.USER_LOGIN,
            email: "superadmin@gmail.com",
            password: "12345678"
        };
    });

    const login = async (data) =>
    {
        return request(Credentials.BASE_URL).post("/auth/local/login").send(data);
    };

    test("case 1: should successfully login to system with valid data", async () =>
    {
        const response = await login(validData);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("access_token");
        expect(response.body.data).toHaveProperty("password");
        expect(response.body.data).toHaveProperty("email");
        expect(response.body.data).toHaveProperty("roles");
        expect(Array.isArray(response.body.data.roles)).toBe(true);
    });

    test("case 2: should return 400 for missing required fields", async () =>
    {
        const incompleteData = { email: "superadmin@gmail.com", password: "12345678" };
        const response = await login(incompleteData);
        logger.info("Test case 2: Missing Fields Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid date format", async () =>
    {
        const invalidData = { ...validData, login_type: 1 };
        const response = await login(invalidData);
        logger.info("Test case 3: Invalid date Format Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 4: should handle null value in a required field", async () =>
    {
        const nullValueData = { ...validData, login_type: null, };
        const response = await login(nullValueData);
        logger.info("Test case 4: Null value Field Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 5: should return 400 for invalid value ", async () =>
    {
        const invalidValueData = { ...validData, login_type: "invalid_login_type", };
        const response = await login(invalidValueData);
        logger.info("Test case 5: Invalid value Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 6: should return 400 for missing required fields", async () =>
    {
        const invalidTypeData = { login_type: LoginTypes.USER_LOGIN, password: "12345678" };
        const response = await login(invalidTypeData);
        logger.info("Test case 6: Missing required field Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 7: should return 400 for invalid value", async () =>
    {
        const invalidLocationIdData = { ...validData, email: "Test.anshnik.gmail.com", };
        const response = await login(invalidLocationIdData);
        logger.info("Test case 7: Invalid Value Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should return 400 for required value", async () =>
    {
        const incompleteData = { email: "superadmin@gmail.com", login_type: LoginTypes.USER_LOGIN };
        const response = await login(incompleteData);
        logger.info("Test case 8: required field Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 9: should return 400 for null value", async () =>
    {
        const incompleteData = { email: "superadmin@gmail.com", login_type: LoginTypes.USER_LOGIN, password: null };
        const response = await login(incompleteData);
        logger.info("Test case 9: Null value in field Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 10: should return 400 for incorrect value", async () =>
    {
        const incompleteData = { email: "superadmin@gmail.com", login_type: LoginTypes.USER_LOGIN, password: "incorrect_password" };
        const response = await login(incompleteData);
        logger.info("Test case 10: incorrect value in field Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 11: should return 404 for non compatible value", async () =>
    {
        const invalidValueData = { email: "superadmin@gmail.com", login_type: LoginTypes.CUSTOMER_LOGIN, password: "12345678" };
        const response = await login(invalidValueData);
        logger.info("Test case 11: Non compatible Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
