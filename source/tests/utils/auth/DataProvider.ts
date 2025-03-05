import request from "supertest";
import { Credentials } from "@tests/config/api-tests/variables.config";

import {
    MockCompany,
    MockCustomer,
    MockLocation,
    MockReview,
    MockUser
} from "../mock-data/testData";
import { createLogger } from "@utils/logger/Log";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

export class DataProvider
{
    static baseUrl = Credentials.BASE_URL;

    static async create(endpoint: string, data: any, jwt: string)
    {
        try
        {
            return await request(this.baseUrl)
                .post(endpoint)
                .set("Authorization", jwt)
                .send(data);
        }
        catch (error)
        {
            logger.error(`Error creating data at ${endpoint}:`, error);
            throw error;
        }
    }

    static async updateEntity(endpoint: string, data: any, jwt: string)
    {
        try
        {
            return await request(this.baseUrl)
                .put(endpoint)
                .set("Authorization", jwt)
                .send(data);
        }
        catch (error)
        {
            logger.error(`Error editing data at ${endpoint}:`, error);
            throw error;
        }
    }

    static async deleteEntity(endpoint: string, jwt: string)
    {
        try
        {
            return await request(this.baseUrl)
                .delete(endpoint)
                .set("Authorization", jwt);
        }
        catch (error)
        {
            logger.error(`Error deleting data at ${endpoint}:`, error);
            throw error;
        }
    }

    static async getAllEntities(endpoint: string, jwt: string)
    {
        try
        {
            return await request(this.baseUrl)
                .get(endpoint)
                .set("Authorization", jwt);
        }
        catch (error)
        {
            logger.error(`Error fetching data from ${endpoint}:`, error);
            throw error;
        }
    }

    static async getEntityById(endpoint: string, jwt: string)
    {
        try
        {
            return await request(this.baseUrl)
                .get(endpoint)
                .set("Authorization", jwt);
        }
        catch (error)
        {
            logger.error(`Error fetching data from ${endpoint}:`, error);
            throw error;
        }
    }

    static async createEntity(endpoint: string, data: any, jwt: string = "", extraData: object = {})
    {
        return this.create(endpoint, { ...data, ...extraData }, jwt);
    }

    static async createLocation(data, jwt: string)
    {
        return this.createEntity("/location/create", MockLocation, jwt, {
            customer_id: data.customerId,
            company_id: data.companyId
        });
    }

    static async createCompany(data, jwt: string)
    {
        return this.createEntity("/company/create", MockCompany, jwt, {
            customer_id: data.customerId
        });
    }

    static async createCustomer(jwt: string)
    {
        return this.create("/customer/create", MockCustomer, jwt);
    }

    static async createReview(data, jwt: string)
    {
        return this.createEntity("/review/create", MockReview, jwt, {
            location_id: data.locationId,
            company_id: data.companyId
        });
    }

    static async createUser(data, jwt: string)
    {
        return this.createEntity("/user/create", MockUser, jwt, {
            location_id: data.locationId
        });
    }
}
