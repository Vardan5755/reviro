import { AuthManager } from "@tests/utils/auth/AuthManager";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";
import { v4 as uuidv4 } from "uuid";
import { DataProvider } from "@tests/utils/auth/DataProvider";

const logger: pino.Logger = createLogger(module);

describe("Get Company By ID API", () =>
{
    let loginRes: { jwt: string };
    let companyId: string;
    let company: Record<string, any> = {};
    let customerId: string;
    let customer: Record<string, any> = {};

    beforeAll(async () =>
    {
        loginRes = await AuthManager.login();

        customer = await DataProvider.createCustomer(loginRes.jwt);
        customerId = customer.body.data.customer_id;

        company = await DataProvider.createCompany({ customerId }, loginRes.jwt);
        companyId = company.body.data.company_id;
    });

    const getCompanyById = async (id: string = companyId, jwt: string = loginRes.jwt) =>
    {
        return DataProvider.getEntityById(`/company/${id}`, jwt);
    };

    test("case 1: should successfully retrieve company details with valid ID", async () =>
    {
        const response = await getCompanyById();
        logger.info("Test Case 1: Success Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
        expect(response.body.data).toHaveProperty("company_id", companyId);
        expect(response.body.data).toHaveProperty("name");
    });

    test("case 2: should return 400 for invalid company ID", async () =>
    {
        const response = await getCompanyById("invalid-id");
        logger.info("Test Case 2: Invalid ID Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(400);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 3: should return 404 for non-existing company ID", async () =>
    {
        const response = await getCompanyById(uuidv4());
        logger.info("Test Case 3: Not Found Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 4: should ignore extra query parameters and return 200", async () =>
    {
        const response = await DataProvider.getEntityById(`/company/${companyId}?extra=unexpected`, loginRes.jwt);
        logger.info("Test Case 4: Extra Query Params Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(200);
        expect(response.body).toHaveProperty("success", true);
    });

    test("case 5: should return a response matching the expected schema", async () =>
    {
        const response = await getCompanyById();
        logger.info("Test Case 5: Schema Check Response:", response.body, "Status: ", response.statusCode);

        const { data } = response.body;
        expect(response.statusCode).toBe(200);
        expect(data).toHaveProperty("company_id");
        expect(data).toHaveProperty("customer_id");
        expect(data).toHaveProperty("name");
        expect(data).toHaveProperty("website");
        expect(data).toHaveProperty("nature_of_business");
        expect(data).toHaveProperty("created_at");
        expect(data).toHaveProperty("updated_at");
    });

    test("case 7: should return 404 for a deleted company", async () =>
    {
        const response = await getCompanyById("a3cc5bbf-65af-4cba-974d-5068de9de267");
        logger.info("Test Case 7: Deleted Company Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(404);
        expect(response.body).toHaveProperty("success", false);
    });

    test("case 8: should return 401 when JWT token is missing", async () =>
    {
        const response = await getCompanyById(companyId, "");
        logger.info("Test case 8: JWT token is missing Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });

    test("case 9: should return 401 when JWT token is invalid", async () =>
    {
        const response = await getCompanyById(companyId, "invalid.token.value");
        logger.info("Test case 9: invalid JWT token Response:", response.body, "Status: ", response.statusCode);

        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty("message");
    });
});
