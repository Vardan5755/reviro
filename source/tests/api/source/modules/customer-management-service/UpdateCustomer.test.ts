import request from "supertest";
import { Credentials } from "../../../../config/api-tests/variables.config";
import { faker } from "@faker-js/faker";
import dotenv from "dotenv";
import { JWT } from "../../../../../modules/authentication-management-service/authorization/verify/jwt/JWT";
import { v4 as uuidv4 } from "uuid";
import pino from "pino";
import { createLogger } from "../../../../../utils/logger/Log";

const logger: pino.Logger = createLogger(module);

dotenv.config();

describe("Update User API", () =>
{
    let jwt: string;
    let userId: string;

    beforeAll(async () =>
    {
        jwt = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email()
        });

        const customers = await request(Credentials.BASE_URL)
            .get("/customer/")
            .set("Authorization", `Bearer ${jwt}`);

        userId = customers.body.data[0].customer_id;
    });

    const updateUser = async (id: string = userId, data: {}, token: string = jwt) =>
    {
        return request(Credentials.BASE_URL)
            .put(`/customer/${id}`)
            .send(data)
            .set("Authorization", `Bearer ${token}`);
    };

    const validData = {
        first_name: "Hayko",
        last_name: "Hambarcumyan",
        email: faker.internet.email()
    };

    test("case 1: should successfully update user with valid data", async () =>
    {
        const response = await updateUser(userId, validData);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("customer_id", userId);
        expect(response.body.data).toHaveProperty("first_name", validData.first_name);
        expect(response.body.data).toHaveProperty("last_name", validData.last_name);
        expect(response.body.data).toHaveProperty("email");
    });

    test("case 2: should return 200 for Empty request body", async () =>
    {
        const response = await updateUser(userId, {});
        logger.info("Test case 2: Empty request body Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("customer_id", userId);
        expect(response.body.data).toHaveProperty("first_name", validData.first_name);
        expect(response.body.data).toHaveProperty("last_name", validData.last_name);
    });

    test("case 3: should return 400 for invalid ID", async () =>
    {
        const response = await updateUser("invalid-id", validData);
        logger.info("Test case 3: invalid ID Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 400 for invalid data types", async () =>
    {
        const invalidData = { first_name: 12345, last_name: true };
        const response = await updateUser(userId, invalidData);
        logger.info("Test case 4: invalid data types Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 400 for large payload", async () =>
    {
        const largePayload = { first_name: "Hayko".repeat(1000), last_name: "Hambarcumyan" };
        const response = await updateUser(userId, largePayload);
        logger.info("Test case 5: Large payload Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 400 for null value in first_name", async () =>
    {
        const nullValueData = { first_name: null, last_name: "Hambarcumyan" };
        const response = await updateUser(userId, nullValueData);
        logger.info("Test case 6: null value in first_name Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 400 for minimum length string", async () =>
    {
        const minLengthData = { first_name: "", last_name: "Hambarcumyan" };
        const response = await updateUser(userId, minLengthData);
        logger.info("Test case 7: Minimum Length String Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should reflect updated data in the database", async () =>
    {
        await updateUser(userId, validData);
        const response = await request(Credentials.BASE_URL)
            .get(`/customer/${userId}`)
            .set("Authorization", `Bearer ${jwt}`);
        logger.info("Test case 8: reflect updated data in the database Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.data).toHaveProperty("first_name", validData.first_name);
        expect(response.body.data).toHaveProperty("last_name", validData.last_name);
    });

    test("case 10: should successfully update user with complete user object", async () =>
    {
        const completeData = {
            first_name: "Vardan",
            last_name: "Babajanyan",
            name: "Vardan Babajanyan",
            email: "vardan.5755@gmail.com",
            password: "1234",
            status: "Good",
            gender: "male"
        };
        const response = await updateUser(userId, completeData);
        logger.info("Test case 10: Complete User Object Success Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveProperty("email");
    });

    test("case 11: should return 400 for short password", async () =>
    {
        const weakPasswordData = { ...validData, password: "1" };
        const response = await updateUser(userId, weakPasswordData);
        logger.info("Test case 11: Short Password Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 12: should return 400 for invalid status value", async () =>
    {
        const invalidStatusData = { ...validData, email: faker.internet.email(), status: "InvalidStatus" };
        const response = await updateUser(userId, invalidStatusData);
        logger.info("Test case 12: Invalid Status Value Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 13: should return 400 for invalid gender value", async () =>
    {
        const invalidGenderData = { ...validData, gender: "unknownInvalidGender" };
        const response = await updateUser(userId, invalidGenderData);
        logger.info("Test case 13: Invalid Gender Value Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 14: should return 400 for empty string in email", async () =>
    {
        const emptyEmailData = { ...validData, email: "" };
        const response = await updateUser(userId, emptyEmailData);
        logger.info("Test case 14: Empty String in Email Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 15: should return 500 for duplicate email", async () =>
    {
        const duplicateEmailData = {
            ...validData,
            email: "test@gmail.com"
        };

        await updateUser(userId, duplicateEmailData);
        const response2 = await updateUser(userId, duplicateEmailData);
        logger.info("Test case 15: Duplicate Email Response:", response2.body, "Status: ", response2.statusCode);

        expect(response2.statusCode).toBe(500);
        expect(response2.body.success).toBe(false);
        expect(response2.body.errors[0]).toHaveProperty("message");
    });

    test("case 16: should return 400 for invalid email format", async () =>
    {
        const invalidEmailData = { ...validData, email: "invalid-email-format" };
        const response = await updateUser(userId, invalidEmailData);
        logger.info("Test case 16: Invalid Email Format Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 17: should return 401 when JWT token is missing", async () =>
    {
        const response = await updateUser(userId, validData, "");
        logger.info("Test case 17: JWT token is missing Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 18: should return 401 when JWT token is invalid", async () =>
    {
        const response = await updateUser(userId, validData, "invalid.token.value");
        logger.info("Test case 18: invalid JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });

    test("case 19: should return 401 when JWT token is expired", async () =>
    {
        const expiredToken = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email(),
            expiresIn: "-10h"
        });
        const response = await updateUser(userId, validData, expiredToken);
        logger.info("Test case 19: expired JWT token Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty("message");
    });
});
