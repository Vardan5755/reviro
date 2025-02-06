import { faker } from "@faker-js/faker";
import { Credentials } from "@tests/config/api-tests/variables.config";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import { v4 as uuidv4 } from "uuid";
import pino from "pino";
import request from "supertest";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Create Location API", () =>
{
    let loginRes: { jwt: string };
    let validLocationData: Record<string, any> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        const customer = await DataProvider.fetchCustomers(loginRes.jwt);
        const company = await DataProvider.fetchCompanies(loginRes.jwt);

        validLocationData = {
            customer_id: customer.customer_id,
            company_id: company.company_id,
            startup_box: true,
            image: "joi.string().allow(null).allow('')",
            place_id: uuidv4(),
            address: faker.location.streetAddress(),
            name: "joi.string().max(Constants.MAX_STRING_LENGTH).required()",
            slug: faker.location.streetAddress(),
            heroboard_name: "joi.string().max(Constants.MAX_STRING_LENGTH).required()",
            link: faker.internet.url(),
            same_as_billing: true,
            is_heroboard_active: true,
            is_initial_fetch: true,
            subscription: {
                mode: "custom",
                duration: "1",
                start_date: 1732737600000,
                trial_duration: "1",
                licence_fee: 49.9,
                currency: "eur",
                price_id: "price_1QEWbkEnVgHngFo4fmcf56w5",
                social_contribution_fee: "1.39",
                licence_billing_cycle: "monthly",
                periods: [
                    {
                        period: "1",
                        price_id: "price_1QEWbkEnVgHngFo4fmcf56w5",
                        licence_fee: 49.9
                    },
                    {
                        period: "2",
                        licence_fee: 50,
                        price_id: "price_1PslAwEnVgHngFo4boijaEfN"
                    }
                ]
            },
            locations: [
                {
                    name: faker.location.street(),
                    heroboard_name: "joi.string().max(Constants.MAX_STRING_LENGTH).required()",
                    image: "",
                    place_id: uuidv4(),
                    address: faker.location.streetAddress(),
                    slug: faker.location.streetAddress(),
                    link: faker.internet.url(),
                    same_as_billing: true,
                    startup_box: true,
                    shipping: {
                        street: "",
                        city: "",
                        country: "",
                        postcode: ""
                    }
                },
                {
                    name: faker.location.street(),
                    heroboard_name: "joi.string().max(Constants.MAX_STRING_LENGTH).required()",
                    image: "",
                    google_id: "",
                    place_id: uuidv4(),
                    address: "21 Paronyan poxoc, Yerevan 0015, Armenia",
                    slug: faker.location.streetAddress(),
                    link: "https://www.facebook.com/TESGlassesandMore",
                    same_as_billing: false,
                    startup_box: false,
                    shipping: {
                        street: "",
                        city: "",
                        country: "",
                        postcode: ""
                    }
                }
            ],
        }
    });

    const createLocation = async (data, jwt: string = loginRes.jwt) =>
    {
        return request(Credentials.BASE_URL)
            .post("/location/create")
            .set("Authorization", jwt)
            .send(data);
    };

    test("case 1: should successfully create a location with valid data", async () =>
    {
        const response = await createLocation(validLocationData);
        logger.info("Test case 1: Success Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data[0]).toHaveProperty("location_id");
    });

    test("case 2: should return 400 for missing required fields", async () =>
    {
        const incompleteData = { address: "123 Tech Street" };
        const response = await createLocation(incompleteData);
        logger.info("Test case 2: Missing Fields Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 400 for invalid place_id format", async () =>
    {
        const invalidPlaceIdData = {
            ...validLocationData,
            locations: validLocationData.locations.map(location => ({
                ...location,
                place_id: 123,
                slug: faker.location.streetAddress(),
            })),
        };
        const response = await createLocation(invalidPlaceIdData);
        logger.info("Test case 3: Invalid Place ID Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should return 401 for missing authorization token", async () =>
    {
        const response = await request(Credentials.BASE_URL)
            .post("/location/create")
            .send(validLocationData);

        logger.info("Test case 4: Missing Token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 5: should return 401 for invalid authorization token", async () =>
    {
        const response = await createLocation(validLocationData, "invalid.token.value");
        logger.info("Test case 5: Invalid Token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 6: should return 400 for invalid link format", async () =>
    {
        const invalidLinkData = {
            ...validLocationData,
            locations: validLocationData.locations.map(location => ({
                ...location,
                place_id: faker.location.streetAddress(),
                slug: faker.location.streetAddress(),
                link: 123,
            })),
        };
        const response = await createLocation(invalidLinkData);
        logger.info("Test case 6: Invalid Link Format Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 7: should successfully create multiple locations concurrently", async () =>
    {
        const locationsData = Array.from({ length: 10 }, () => ({
            ...validLocationData,
            address: faker.location.streetAddress(),
            place: faker.location.city(),
            locations: validLocationData.locations.map(location => ({
                ...location,
                place_id: faker.location.streetAddress(),
                slug: faker.location.streetAddress(),
            })),
        }));

        const createLocationPromises = locationsData.map((location) => createLocation(location));

        const responses = await Promise.all(createLocationPromises);

        responses.forEach((response, index) =>
        {
            logger.info(`Location ${index + 1}: Response Status:`, response.statusCode);
            logger.info(`Location ${index + 1}: Response Body:`, response.body);

            expect(response.statusCode).toBe(201);
            expect(response.body).toHaveProperty("success", true);
            expect(response.body.data[0]).toHaveProperty("location_id");
        });

        logger.info(`Successfully created ${responses.length} locations.`);
    });

    test("case 8: should return 400 for invalid customer_id format", async () =>
    {
        const invalidCustomerIdData = { ...validLocationData, customer_id: "invalid-customer-id" };
        const response = await createLocation(invalidCustomerIdData);
        logger.info("Test case 8: Invalid Customer ID Format Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 9: should return 400 for invalid company_id format", async () =>
    {
        const invalidCompanyIdData = { ...validLocationData, company_id: "invalid-company-id" };
        const response = await createLocation(invalidCompanyIdData);
        logger.info("Test case 9: Invalid Company ID Format Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 10: should create location with same_as_billing = true", async () => {
        const data = {
            ...validLocationData,
            place_id: faker.location.streetAddress(),
            same_as_billing: true,
            shipping: {
                street: null,
                city: null,
                country: null,
                postcode: null,
            },
            locations: validLocationData.locations.map(location => ({
                ...location,
                place_id: faker.location.streetAddress(),
                slug: faker.location.streetAddress(),
            })),
        };
        const response = await createLocation(data);
        logger.info("Test case 10: Response:", response.body, "Status:", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        response.body.data.forEach(location => {
            expect(location.shipping).toHaveProperty("street", "");
            expect(location.shipping).toHaveProperty("city", "");
            expect(location.shipping).toHaveProperty("country", "");
            expect(location.shipping).toHaveProperty("postcode", "");
            expect(location.shipping).toHaveProperty("location_id");
        });
    });

    test("case 11: should create location with same_as_billing = false and startup_box = false", async () => {
        const data = {
            ...validLocationData,
            place_id: faker.location.streetAddress(),
            same_as_billing: false,
            startup_box: false,
            shipping: {
                street: null,
                city: null,
                country: null,
                postcode: null,
            },
            locations: validLocationData.locations.map(location => ({
                ...location,
                place_id: faker.location.streetAddress(),
                slug: faker.location.streetAddress(),
            })),
        };
        const response = await createLocation(data);
        logger.info("Test case 11: Response:", response.body, "Status:", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        response.body.data.forEach(location => {
            expect(location.shipping).toHaveProperty("street", "");
            expect(location.shipping).toHaveProperty("city", "");
            expect(location.shipping).toHaveProperty("country", "");
            expect(location.shipping).toHaveProperty("postcode", "");
            expect(location.shipping).toHaveProperty("location_id");
        });
    });

    test("case 12: should create location with same_as_billing = false and startup_box = true", async () => {
        const data = {
            ...validLocationData,
            same_as_billing: false,
            place_id: faker.location.streetAddress(),
            startup_box: true,
            shipping: {
                street: faker.location.streetAddress(),
                city: faker.location.city(),
                country: faker.location.country(),
                postcode: faker.location.zipCode()
            },
            locations: validLocationData.locations.map(location => ({
                ...location,
                place_id: faker.location.streetAddress(),
                slug: faker.location.streetAddress(),
            })),
        };
        const response = await createLocation(data);
        logger.info("Test case 12: Response:", response.body, "Status:", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        response.body.data.forEach(location => {
            expect(location.shipping).toHaveProperty("street");
            expect(location.shipping).toHaveProperty("city");
            expect(location.shipping).toHaveProperty("country");
            expect(location.shipping).toHaveProperty("postcode");
            expect(location.shipping).toHaveProperty("location_id");
        });
    });

    test("case 13: should create location with same_as_billing = false and startup_box = false", async () => {
        const data = {
            ...validLocationData,
            place_id: faker.location.streetAddress(),
            same_as_billing: false,
            startup_box: false,
            shipping: {
                street: null,
                city: null,
                country: null,
                postcode: null,
            },
            locations: validLocationData.locations.map(location => ({
                ...location,
                place_id: faker.location.streetAddress(),
                slug: faker.location.streetAddress(),
            })),
        };
        const response = await createLocation(data);
        logger.info("Test case 13: Response:", response.body, "Status:", response.statusCode);

        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty("success", true);
        response.body.data.forEach(location => {
            expect(location.shipping).toHaveProperty("street", "");
            expect(location.shipping).toHaveProperty("city", "");
            expect(location.shipping).toHaveProperty("country", "");
            expect(location.shipping).toHaveProperty("postcode", "");
            expect(location.shipping).toHaveProperty("location_id");
        });
    });

    test("case 14: no locations array", async () => {
        const data = {
            ...validLocationData,
            locations: validLocationData.locations,
        };
        delete data.locations;

        const response = await createLocation(data);
        logger.info("Test case 14: Response:", response.body, "Status:", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
