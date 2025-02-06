import { faker } from "@faker-js/faker";
import { CommonValues, Credentials } from "@tests/config/api-tests/variables.config";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import request from "supertest";
import { v4 as uuidv4 } from "uuid";

const logger: pino.Logger = createLogger(module);

describe("Onboard Customer API", () =>
{
    let loginRes: { jwt: string };

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();
    });

    const onboardCustomer = async (data, jwt: string = loginRes.jwt) =>
    {
        return request(Credentials.BASE_URL)
            .post("/customer/onboard")
            .set("Authorization", jwt)
            .send(data);
    };

    const validCustomerData = {
        "customer": {
            "gender": "female",
            "first_name": "Jane",
            "last_name": "Doe",
            "phone_number": "1234567890",
            "landline_number": "9876543210",
            "email": faker.internet.email(),
            "source_of_client": "referral",
            "responsible_sales_agent": "John Smith",
            "stripe_account": faker.helpers.arrayElement(CommonValues.STRIPE_ACCOUNT),
            "business_goals": [
                "increase revenue",
                "expand market"
            ],
            "lead_id": "lead123",
            "payment_method": "credit card"
        },
        "companies": [
            {
                "name": "Tech Innovations LLC",
                "image": "",
                "website": "https://www.techinnovations.com",
                "nature_of_business": "technology",
                "size": "medium",
                "billing": {
                    "address": "123 Tech St",
                    "street": "Tech St",
                    "city": "San Francisco",
                    "country_code": "US",
                    "country": "USA",
                    "postcode": "94105",
                    "vat_number": "VAT123456",
                    "payment_method": "credit card"
                },
                "locations": [
                    {
                        "name": "something",
                        "image": "",
                        "startup_box": true,
                        "place_id": uuidv4(),
                        "google_id": "google123",
                        "address": "456 Market St",
                        "slug": faker.company.name(),
                        "link": "https://maps.google.com/?q=456+Market+St",
                        "heroboard_name": "heroboard_name",
                        "same_as_billing": false,
                        "shipping": {
                            "street": "Market St",
                            "city": "San Francisco",
                            "country_code": "US",
                            "country": "USA",
                            "postcode": "94105"
                        }
                    }
                ],
                "subscription": {
                    "duration": 1,
                    "currency": "eur",
                    "price_id": "price_1QEWbkEnVgHngFo4fmcf56w5",
                    "start_date": 1700000000,
                    "billing_start_date": 1700100000,
                    "trial_duration": 34567899874446,
                    "licence_fee": 500,
                    "social_contribution_fee": "10%",
                    "licence_billing_cycle": "monthly",
                    "marketing_materials": "basic",
                    "periods": [
                        {
                            "period": "initial",
                            "licence_fee": 50,
                            "price_id": "price_1234"
                        },
                        {
                            "period": "renewal",
                            "licence_fee": 60,
                            "price_id": "price_5678"
                        }
                    ]
                }
            }
        ]
    };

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

    test("case 5: should return 413 for large payload", async () =>
    {
        const largePayload = {
            ...validCustomerData,
            business_goals: "Goal".repeat(100000),
            customer: {
                ...validCustomerData.customer,
                email: faker.internet.email()
            }
        };
        const response = await onboardCustomer(largePayload);
        logger.info("Test case 5: Large Payload Response:", response.body, "Status: ", response.statusCode);
        expect(response.statusCode).toBe(413);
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

        const response = await request(Credentials.BASE_URL)
            .post("/customer/onboard")
            .set("Authorization", "")
            .send(customerData);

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
