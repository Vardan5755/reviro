import { faker } from "@faker-js/faker";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { v4 as uuidv4 } from "uuid";
import { MockOnboard } from "@tests/utils/mock-data/testData";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Onboard Customer API", () =>
{
    let loginRes: { jwt: string };

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();
    });

    const onboardCustomer = async (data: Record<string, any> = {}, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.createEntity("/customer/onboard", data, jwt);
    };

    const validCustomerData = { ...MockOnboard }

    test("case 1: should successfully onboard customer with valid data", async () =>
    {
        const response = await onboardCustomer(validCustomerData);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("customer_id");
        expect(response.body.data).toHaveProperty("first_name", validCustomerData.customer.first_name);
        expect(response.body.data).toHaveProperty("email", validCustomerData.customer.email);
    });

    test("case 2: should return 400 for missing required fields", async () =>
    {
        const incompleteData = { first_name: "John" };
        const response = await onboardCustomer(incompleteData);
        logger.info("Test case 2: Missing Fields Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid email format", async () =>
    {
        const invalidEmailData = {
            ...validCustomerData,
            customer: {
                ...validCustomerData.customer,
                email: "invalid-email"
            }
        };
        const response = await onboardCustomer(invalidEmailData);
        logger.info("Test case 3: Invalid Email Format Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 400 for invalid data types", async () =>
    {
        const invalidData = {
            ...validCustomerData,
            customer: {
                ...validCustomerData.customer,
                email: faker.internet.email(),
                landline_number: "not-a-number"
            },
            companies: {
                ...validCustomerData.companies,
            }
        };

        const response = await onboardCustomer(invalidData);
        logger.info("Test case 4: Invalid Data Types Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 400 for large field", async () =>
    {
        const largePayload = {
            ...validCustomerData,
            customer: {
                ...validCustomerData.customer,
                first_name: "testName".repeat(10000),
                email: faker.internet.email()
            }
        };
        largePayload.companies[0].locations[0].place_id = uuidv4();
        largePayload.companies[0].locations[0].slug = faker.company.name();

        const response = await onboardCustomer(largePayload);
        logger.info("Test case 5: Large field Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 400 for null value in name", async () =>
    {
        const nullNameData = {
            ...validCustomerData,
            customer: {
                ...validCustomerData.customer,
                first_name: null,
                email: faker.internet.email()
            }
        };

        const response = await onboardCustomer(nullNameData);
        logger.info("Test case 6: Null Value in Name Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should return 400 for empty string in required field", async () =>
    {
        const emptyStringData = {
            ...validCustomerData,
            customer: {
                ...validCustomerData.customer,
                first_name: "",
                email: faker.internet.email()
            }
        };
        const response = await onboardCustomer(emptyStringData);
        logger.info("Test case 7: Empty String in Required Field Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 8: should reflect updated data in the response", async () =>
    {
        const updateData = {
            ...validCustomerData,
            first_name: "Jane",
            customer: {
                ...validCustomerData.customer,
                email: faker.internet.email()
            }
        };
        updateData.companies[0].locations[0].place_id = uuidv4();
        updateData.companies[0].locations[0].slug = faker.company.name();

        const response = await onboardCustomer(updateData);
        logger.info("Test case 8: Reflect Updated Data Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body.data).toHaveProperty("first_name", "Jane");
    });

    test("case 9: should return 400 when required field 'first_name' is missing", async () =>
    {
        const invalidData = {
            ...validCustomerData,
            customer: {
                ...validCustomerData.customer,
                first_name: undefined,
                email: faker.internet.email()
            }
        };

        const response = await onboardCustomer(invalidData);
        logger.info("Test case 9: Missing 'first_name' Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 10: should return 400 when 'companies' is missing", async () =>
    {
        const invalidData = { ...validCustomerData, companies: undefined };
        const response = await onboardCustomer(invalidData);
        logger.info("Test case 10: Missing 'companies' Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 11: should return 400 when 'landline_number' is not a number", async () =>
    {
        const invalidData = {
            ...validCustomerData,
            customer: {
                ...validCustomerData.customer,
                email: faker.internet.email(),
                landline_number: 9876543210
            }
        };
        invalidData.companies[0].locations[0].place_id = uuidv4();
        invalidData.companies[0].locations[0].slug = faker.company.name();

        const response = await onboardCustomer(invalidData);
        logger.info("Test case 11: Invalid 'landline_number' Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 12: should return 401 when Cookie is missing", async () =>
    {
        const customerData = {
            ...validCustomerData,
            customer: {
                ...validCustomerData.customer,
                email: faker.internet.email()
            }
        };
        const response = await DataProvider.createEntity("/customer/onboard", customerData);
        logger.info("Test case 12: Jwt token is missing Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 13: should return 401 when Jwt token is invalid", async () =>
    {
        const customerData = {
            ...validCustomerData,
            customer: {
                ...validCustomerData.customer,
                email: faker.internet.email()
            }
        };
        const response = await onboardCustomer(customerData, "invalid.token.value");
        logger.info("Test case 13: invalid Jwt token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 14: should return 400 for invalid website URL", async () =>
    {
        const invalidUrlData = {
            ...validCustomerData,
            companies: [
                {
                    ...validCustomerData.companies[0],
                    website: "invalid-url"
                }
            ]
        };

        const response = await onboardCustomer(invalidUrlData);
        logger.info("Test case 14: Invalid Website URL Response:", response.body, "Status:", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
