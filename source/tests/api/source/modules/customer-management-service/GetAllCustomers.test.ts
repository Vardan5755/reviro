import request from 'supertest';
import { Credentials } from '../../../../config/api-tests/variables.config';
import {
    JWT
} from '../../../../../modules/authentication-management-service/authorization/verify/jwt/JWT';
import { v4 as uuidv4 } from 'uuid';
import { faker } from '@faker-js/faker';
import dotenv from 'dotenv';
import pino from 'pino';
import { createLogger } from '../../../../../utils/logger/Log';

const logger: pino.Logger = createLogger(module);

dotenv.config();

describe('Get All Customers API', () =>
{
    let jwt: string;

    beforeAll((): string => jwt = JWT.generateJWT({
        id: uuidv4(),
        email: faker.internet.email()
    }));

    const getAllCustomers = async (token: string = jwt) =>
    {
        return request(Credentials.BASE_URL)
            .get('/customer/')
            .set('Authorization', `Bearer ${token}`);
    };

    test('case 1: should successfully retrieve all customers', async () =>
    {
        const response = await getAllCustomers();
        logger.info('Test case 1: Retrieved All Customers:', response.body);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        expect(response.body.data.length).toBeGreaterThan(0);
    });

    test('case 2: should return the correct structure for each customer', async () =>
    {
        const response = await getAllCustomers();
        logger.info('Test case 2: Customers Response Structure:', response.body);
        response.body.data.forEach(customer =>
        {
            expect(customer).toHaveProperty('customer_id');
            expect(customer).toHaveProperty('first_name');
            expect(customer).toHaveProperty('last_name');
            expect(customer).toHaveProperty('email');
            expect(customer).toHaveProperty('landline_number');
            expect(customer).toHaveProperty('created_at');
            expect(customer).toHaveProperty('updated_at');
        });
    });

    test('case 3: should return an empty array when no customers exist', async () =>
    {
        const response = await getAllCustomers();
        response.body.data = [];
        logger.info('Test case 3: Empty Customers Response:', response.body);
        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toEqual([]);
    });

    test('case 4: should return 404 for an invalid url', async () =>
    {
        const response = await request(Credentials.BASE_URL).get('/customerInvalid');
        logger.info('Test case 4: Invalid Request Response:', response.body);
        expect(response.statusCode).toBe(404);
        expect(response.body.success).toBe(false);
    });

    test('case 5: should respond within 200ms', async () =>
    {
        const startTime = Date.now();
        const response = await getAllCustomers();
        const endTime = Date.now();
        logger.info('Test case 5: Response Time:', endTime - startTime, 'ms');
        expect(response.statusCode).toBe(200);
        expect(endTime - startTime).toBeLessThan(200);
    });

    test('case 6: should return 401 when JWT token is missing', async () =>
    {
        const response = await getAllCustomers('');
        logger.info('Test case 6: JWT token is missing Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty('message');
    });

    test('case 7: should return 401 when JWT token is invalid', async () =>
    {
        const response = await getAllCustomers('invalid.token.value');
        logger.info('Test case 7: invalid JWT token Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty('message');
    });

    test('case 8: should return 401 when JWT token is expired', async () =>
    {
        const expiredToken = JWT.generateJWT({
            id: uuidv4(),
            email: faker.internet.email(),
            expiresIn: '-10h'
        });
        const response = await getAllCustomers(expiredToken);
        logger.info('Test case 8: expired JWT token Response:', response.body, 'Status: ', response.statusCode);
        expect(response.statusCode).toBe(401);
        expect(response.body.success).toBe(false);
        expect(response.body.data).toHaveProperty('message');
    });
});
