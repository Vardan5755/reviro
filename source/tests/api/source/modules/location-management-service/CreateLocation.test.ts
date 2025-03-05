import { faker } from "@faker-js/faker";
import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { DataProvider } from "@tests/utils/auth/DataProvider";
import { MockLocation } from "@tests/utils/mock-data/testData";

const logger: pino.Logger = createLogger(module);

describe("Create Location API", () =>
{
    let loginRes: { jwt: string };
    let validLocationData: Record<string, any> = {};
    let customerId: string;
    let customer: Record<string, any> = {};
    let companyId: string;
    let company: Record<string, any> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        customer = await DataProvider.createCustomer(loginRes.jwt);
        customerId = customer.body.data.customer_id;

        company = await DataProvider.createCompany({customerId}, loginRes.jwt);
        companyId = company.body.data.company_id;

        validLocationData = {
            customer_id: customerId,
            company_id: companyId,
            ...MockLocation
        }
    });

    const createLocation = async (data, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.createEntity("/location/create", data, jwt);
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
        const response = await DataProvider.createEntity("/location/create", validLocationData);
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
