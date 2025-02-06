import { faker } from "@faker-js/faker";
import { Credentials } from "@tests/config/api-tests/variables.config";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import { v4 as uuidv4 } from "uuid";
import pino from "pino";
import request from "supertest";
import {DataProvider} from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Create User API", () =>
{
    let loginRes: { jwt: string };
    let locationId: string;
    let validUserData: Record<string, any> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        const location = await DataProvider.fetchLocations(loginRes.jwt);
        locationId = location.location_id;

        validUserData = {
            google_id: uuidv4(),
            location_id: locationId,
            first_name: faker.person.firstName(),
            image: "joi.string().allow(null).allow('')",
            last_name: faker.person.lastName(),
            phone_number: "+37478945612",
            landline_number: "+37478945612",
            email: faker.internet.email(),
            profile_picture: "joi.string().max(Constants.MAX_STRING_LENGTH)",
            password: "password123",
        };
    });

    const createUser = async (data, jwt: string = loginRes.jwt) =>
    {
        return request(Credentials.BASE_URL)
            .post("/user/create")
            .set("Authorization", jwt)
            .send(data);
    };

    test("case 1: should successfully create a user with valid data", async () =>
    {
        const response = await createUser(validUserData);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toMatchObject({
            first_name: validUserData.first_name,
            last_name: validUserData.last_name,
            email: validUserData.email,
        });
    });

    test("case 2: should return 400 for missing required fields", async () =>
    {
        const incompleteData = { first_name: "John" };
        const response = await createUser(incompleteData);
        logger.info("Test case 2: Missing Fields Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid email format", async () =>
    {
        const invalidEmailData = { ...validUserData, email: "invalid-email" };
        const response = await createUser(invalidEmailData);
        logger.info("Test case 3: Invalid Email Format Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 401 for missing authorization token", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .post("/user/create")
            .send(validUserData);

        logger.info("Test case 4: Missing Token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 401 for invalid authorization token", async () =>
    {
        const response = await createUser(validUserData, "invalid.token.value");
        logger.info("Test case 5: Invalid Token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should handle null value in a required field", async () =>
    {
        const nullNameData = {
            ...validUserData,
            password: null,
            email: faker.internet.email(),
            google_id: uuidv4(),
        };
        const response = await createUser(nullNameData);
        logger.info("Test case 6: Null Field Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should successfully create multiple users concurrently", async () =>
    {
        const usersData = Array.from({ length: 5 }, () => ({
            ...validUserData,
            first_name: faker.person.firstName(),
            last_name: faker.person.lastName(),
            google_id: uuidv4(),
            email: faker.internet.email()
        }));

        const createUserPromises = usersData.map((user) => createUser(user));

        const responses = await Promise.all(createUserPromises);

        responses.forEach((response, index) =>
        {
            logger.info(`User ${index + 1}: Response Status:`, response.statusCode);
            logger.info(`User ${index + 1}: Response Body:`, response.body);

            expect(response.statusCode).toBe(201);
            expect(response.body).toHaveProperty("success", true);
            expect(response.body.data).toHaveProperty("user_id", response.body.data.user_id);
        });

        logger.info(`Successfully created ${responses.length} users.`);
    });

    test("case 8: should return 400 for invalid phone_number type", async () =>
    {
        const invalidArrayData = {
            ...validUserData,
            google_id: uuidv4(),
            phone_number: +37477466579
        };
        const response = await createUser(invalidArrayData);
        logger.info("Test case 8: Invalid Array Type Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 9: should return 400 for invalid locationId value", async () =>
    {
        const invalidLocationIdData = {
            ...validUserData,
            google_id: uuidv4(),
            location_id: 123,
            email: faker.internet.email(),
        };
        const response = await createUser(invalidLocationIdData);
        logger.info("Test case 9: Invalid locationId Value Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 10: should return 400 for null value in google_id field", async () =>
    {
        const incompleteData = {
            ...validUserData,
            google_id: null,
            email: faker.internet.email(),
        };
        const response = await createUser(incompleteData);
        logger.info("Test case 10: Null value Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 11: should return 201 for invalid phone number format", async () =>
    {
        const invalidPhoneData = {
            ...validUserData,
            google_id: uuidv4(),
            phone_number: "invalid-phone",
            email: faker.internet.email()
        };
        const response = await createUser(invalidPhoneData);
        logger.info("Test case 11: Invalid Phone Number Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("user_id", response.body.data.user_id);
    });

    test("case 12: should return 500 for non unique google_id", async () =>
    {
        const nullNameData = { ...validUserData, email: faker.internet.email() };
        const response = await createUser(nullNameData);
        logger.info("Test case 12: non unique google_id Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(500);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
