import request from 'supertest';
import dotenv from 'dotenv';
import { Credentials } from '../../../../config/api-tests/variables.config';
import { v4 as uuidv4 } from 'uuid';
import { faker } from '@faker-js/faker';
import {
    JWT
} from '../../../../../modules/authentication-management-service/authorization/verify/jwt/JWT';
import pino from 'pino';
import { createLogger } from '../../../../../utils/logger/Log';

const logger: pino.Logger = createLogger(module);

dotenv.config();

describe('Onboard Customer API', () =>
{
    let jwt: string;

    beforeAll((): string => jwt = JWT.generateJWT({
        id: uuidv4(),
        email: faker.internet.email()
    }));

    const onboardCustomer = async (data, token: string = jwt) =>
    {
        return request(Credentials.BASE_URL)
            .post('/customer/onboard')
            .set('Authorization', `Bearer ${token}`)
            .send(data);
    };

    const validCustomerData = {
        first_name: 'John',
        last_name: 'Doe',
        email: faker.internet.email(),
        gender: 'male',
        landline_number: 1234567890,
        source_of_client: 'online',
        responsible_sales_agent: 'agent007',
        business_goals: 'Increase market share and customer engagement.',
        lead_id: 'lead-12345',
        companies: [
            {
                name: 'Tech Innovations Ltd.',
                website: 'https://techinnovations.com',
                nature_of_business: 'Technology Solutions',
                locations: [
                    {
                        google_id: 'google_id_1234',
                        name: 'Main Office',
                        address: '123 Tech Lane',
                        state: 'CA',
                        slug: 'main-office',
                        link: 'https://techinnovations.com/locations/main-office',
                        place: 'test place',
                        place_id: 'test_place_id_1'
                    }
                ],
                billings: [
                    {
                        address: '123 Tech Lane',
                        street: '123 Tech Lane',
                        city: 'San Francisco',
                        country: 'USA',
                        postcode: '94107',
                        vat_number: 'VAT-12345678',
                        payment_method: 'credit_card',
                        tax_id: 'TAX-987654321'
                    }
                ],
                subscriptions: [
                    {
                        duration: '12 months',
                        start_date: 1690000000000,
                        billing_start_date: 1690000000000,
                        licence_fee: '1000',
                        social_contribution_fee: '50',
                        licence_billing_cycle: 'monthly'
                    }
                ]
            }
        ]
    };

    test('case 1: should successfully onboard customer with valid data', async () =>
    {
        const response = await onboardCustomer(validCustomerData);
        logger.info('Test case 1: Success Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(201);
        expect(response.body).toHaveProperty('success', true);
        expect(response.body.data).toHaveProperty('customer_id');
        expect(response.body.data).toHaveProperty('first_name', validCustomerData.first_name);
        expect(response.body.data).toHaveProperty('email', validCustomerData.email);
    });

    test('case 2: should return 400 for missing required fields', async () =>
    {
        const incompleteData = { first_name: 'John' };
        const response = await onboardCustomer(incompleteData);
        logger.info('Test case 2: Missing Fields Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty('message');
    });

    test('case 3: should return 400 for invalid email format', async () =>
    {
        const invalidEmailData = {
            ...validCustomerData,
            email: 'invalid-email'
        };
        const response = await onboardCustomer(invalidEmailData);
        logger.info('Test case 3: Invalid Email Format Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty('message');
    });

    test('case 4: should return 400 for invalid data types', async () =>
    {
        const invalidData = {
            ...validCustomerData,
            landline_number: 'not-a-number'
        };
        const response = await onboardCustomer(invalidData);
        logger.info('Test case 4: Invalid Data Types Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty('message');
    });

    test('case 5: should return 400 for large payload', async () =>
    {
        const largePayload = {
            ...validCustomerData,
            business_goals: 'Goal'.repeat(10000)
        };
        const response = await onboardCustomer(largePayload);
        logger.info('Test case 5: Large Payload Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty('message');
    });

    test('case 6: should return 400 for null value in name', async () =>
    {
        const nullNameData = { ...validCustomerData, first_name: null };
        const response = await onboardCustomer(nullNameData);
        logger.info('Test case 6: Null Value in Name Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty('message');
    });

    test('case 7: should return 400 for empty string in required field', async () =>
    {
        const emptyStringData = { ...validCustomerData, first_name: '' };
        const response = await onboardCustomer(emptyStringData);
        logger.info('Test case 7: Empty String in Required Field Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty('message');
    });

    test('case 8: should reflect updated data in the response', async () =>
    {
        const updateData = { ...validCustomerData, first_name: 'Jane' };
        updateData.email = faker.internet.email();
        const response = await onboardCustomer(updateData);
        logger.info('Test case 8: Reflect Updated Data Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(201);
        expect(response.body.data).toHaveProperty('first_name', 'Jane');
    });

    test('case 9: should return 400 when required field \'first_name\' is missing', async () =>
    {
        const invalidData = { ...validCustomerData, first_name: undefined };
        const response = await onboardCustomer(invalidData);
        logger.info('Test case 9: Missing \'first_name\' Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty('message');
    });

    test('case 10: should return 400 when \'companies\' is missing', async () =>
    {
        const invalidData = { ...validCustomerData, companies: undefined };
        const response = await onboardCustomer(invalidData);
        logger.info('Test case 10: Missing \'companies\' Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty('message');
    });

    test('case 11: should return 400 when \'landline_number\' is not a number', async () =>
    {
        const invalidData = {
            ...validCustomerData,
            landline_number: 'invalid_number'
        };
        const response = await onboardCustomer(invalidData);
        logger.info('Test case 11: Invalid \'landline_number\' Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty('message');
    });

    test('case 12: should return 401 when JWT token is missing', async () =>
    {
        const response = await onboardCustomer(validCustomerData, '');
        logger.info('Test case 12: JWT token is missing Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty('message');
    });

    test('case 13: should return 401 when JWT token is invalid', async () =>
    {
        const response = await onboardCustomer(validCustomerData, 'invalid.token.value');
        logger.info('Test case 13: invalid JWT token Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty('message');
    });

    test('case 14: should return 401 when JWT token is expired', async () =>
    {
        validCustomerData.email = faker.internet.email();
        const expiredToken: string = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email(),
            expiresIn: '-10h'
        });
        const response = await onboardCustomer(validCustomerData, expiredToken);
        logger.info('Test case 14: expired JWT token Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty('message');
    });

    test('case 15: should return 400 for invalid website URL', async () =>
    {
        const invalidUrlData = {
            ...validCustomerData,
            companies: [
                {
                    ...validCustomerData.companies[0],
                    website: 'invalid-url'
                }
            ]
        };

        const response = await onboardCustomer(invalidUrlData);
        logger.info('Test case 15: Invalid Website URL Response:', response.body, 'Status:', response.statusCode);
        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.errors[0]).toHaveProperty('message');
    });
});
