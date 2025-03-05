import { faker } from "@faker-js/faker";
import { Credentials } from "@tests/config/api-tests/variables.config";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { MockCustomer } from "@tests/utils/mock-data/testData";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Create Customer API", () =>
{
    let loginRes: { jwt: string };
    let validCustomerData: Record<string, any> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        validCustomerData = { ...MockCustomer };
    });

    const createCustomer = async (data, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.createEntity("/customer/create", data, jwt);
    };

    test("case 1: should successfully create a customer with valid data", async () =>
    {
        const response = await createCustomer(validCustomerData);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("customer_id");
        expect(response.body.data).toMatchObject({
            first_name: validCustomerData.first_name,
            last_name: validCustomerData.last_name,
            email: validCustomerData.email,
        });
    });

    test("case 2: should return 400 for missing required fields", async () =>
    {
        const incompleteData = { first_name: "John" };
        const response = await createCustomer(incompleteData);
        logger.info("Test case 2: Missing Fields Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid email format", async () =>
    {
        const invalidEmailData = { ...validCustomerData, email: "invalid-email" };
        const response = await createCustomer(invalidEmailData);
        logger.info("Test case 3: Invalid Email Format Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 401 for missing authorization token", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .post("/customer/create")
            .send(validCustomerData);

        logger.info("Test case 4: Missing Token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 401 for invalid authorization token", async () =>
    {
        const response = await createCustomer(validCustomerData, "invalid.token.value");
        logger.info("Test case 5: Invalid Token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should handle null value in a required field", async () =>
    {
        const nullNameData = { ...validCustomerData, onboarding_status: null, email: faker.internet.email() };
        const response = await createCustomer(nullNameData);
        logger.info("Test case 6: Null Field Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should successfully create multiple customers concurrently", async () =>
    {
        const customersData = Array.from({ length: 5 }, () => ({
            ...validCustomerData,
            first_name: faker.person.firstName(),
            last_name: faker.person.lastName(),
            email: faker.internet.email()
        }));

        const createCustomerPromises = customersData.map((customer) => createCustomer(customer));

        const responses = await Promise.all(createCustomerPromises);

        responses.forEach((response, index) =>
        {
            logger.info(`Customer ${index + 1}: Response Status:`, response.statusCode);
            logger.info(`Customer ${index + 1}: Response Body:`, response.body);

            expect(response.statusCode).toBe(201);
            expect(response.body).toHaveProperty("success", true);
            expect(response.body.data).toHaveProperty("customer_id");
        });

        logger.info(`Successfully created ${responses.length} customers.`);
    });

    test("case 8: should return 400 for invalid business_goals type", async () =>
    {
        const invalidArrayData = { ...validCustomerData, business_goals: "not-an-array" };
        const response = await createCustomer(invalidArrayData);
        logger.info("Test case 8: Invalid Array Type Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 9: should return 201 for invalid gender value", async () =>
    {
        const invalidGenderData = { ...validCustomerData, email: faker.internet.email(), gender: "unknown-gender" };
        const response = await createCustomer(invalidGenderData);
        logger.info("Test case 9: Invalid Gender Value Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("customer_id");
    });

    test("case 10: should return 400 for missing required fields", async () =>
    {
        const incompleteData = { ...validCustomerData, onboarding_status: null };
        const response = await createCustomer(incompleteData);
        logger.info("Test case 10: Missing Fields Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 11: should return 201 for invalid phone number format", async () =>
    {
        const invalidPhoneData = { ...validCustomerData, phone_number: "invalid-phone", email: faker.internet.email() };
        const response = await createCustomer(invalidPhoneData);
        logger.info("Test case 11: Invalid Phone Number Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("customer_id");
    });

    test("case 12: should successfully create customer with a valid image URL", async () => {
        const validImageData = {
            ...validCustomerData,
            image: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUA...",
            email: faker.internet.email()
        };
        const response = await createCustomer(validImageData);
        logger.info("Test case 12: Valid Image Response:", response.body, "Status:", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("customer_id");
    });

    test("case 13: should allow null image field", async () => {
        const nullImageData = { ...validCustomerData, image: null, email: faker.internet.email() };
        const response = await createCustomer(nullImageData);
        logger.info("Test case 13: Null Image Response:", response.body, "Status:", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("customer_id");
    });

    test("case 14: should allow empty string as image field", async () => {
        const emptyImageData = { ...validCustomerData, image: "", email: faker.internet.email() };
        const response = await createCustomer(emptyImageData);
        logger.info("Test case 14: Empty String Image Response:", response.body, "Status:", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("customer_id");
    });

    test("case 15: should return 400 for invalid image format", async () => {
        const invalidImageData = { ...validCustomerData, image: "not-a-url", email: faker.internet.email() };
        const response = await createCustomer(invalidImageData);
        logger.info("Test case 15: Invalid Image Format Response:", response.body, "Status:", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 16: should return 201 for normal timestamp", async () => {
        const invalidData = { ...validCustomerData, email: faker.internet.email(), customer_call_date: 1708949465123 };
        const response = await createCustomer(invalidData);
        logger.info("Test case 16: timestamp value Response:", response.body, "Status:", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("customer_id");
        expect(response.body.data).toMatchObject({
            first_name: validCustomerData.first_name,
            last_name: validCustomerData.last_name,
        });
    });
});
