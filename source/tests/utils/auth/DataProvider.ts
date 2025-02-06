import request from "supertest";
import { Credentials } from "../../config/api-tests/variables.config";

export class DataProvider
{
    static baseUrl = Credentials.BASE_URL;

    static async fetch(endpoint: string, jwt: string)
    {
        const response = await request(this.baseUrl)
            .get(endpoint)
            .set("Authorization", jwt);

        if (response.statusCode !== 200)
        {
            throw new Error(`Failed to fetch ${endpoint}: ${response.statusCode}`);
        }

        return response.body.data[0];
    }

    static async fetchCompanies(jwt: string)
    {
        return this.fetch("/company/", jwt);
    }

    static async fetchUsers(jwt: string)
    {
        return this.fetch("/user/", jwt);
    }

    static async fetchLocations(jwt: string)
    {
        return this.fetch("/location/", jwt);
    }

    static async fetchNgos(jwt: string)
    {
        return this.fetch("/ngo/", jwt);
    }

    static async fetchReviews(jwt: string)
    {
        return this.fetch("/review/", jwt);
    }

    static async fetchCustomers(jwt: string)
    {
        return this.fetch("/customer/", jwt);
    }
}
