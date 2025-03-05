import { createLogger } from "@utils/logger/Log";
import dotenv from "dotenv";
import pino from "pino";
import request, { Response } from "supertest";
import { Credentials } from "@tests/config/api-tests/variables.config";

dotenv.config();

const logger: pino.Logger = createLogger(module);

export class AuthManager
{
    /**
     * Static method to retrieve a JWT token for API tests
     * @param login_type Optional login_type to override default credentials
     * @param email Optional email to override default credentials
     * @param password Optional password to override default credentials
     * @returns An object containing the token and the user credentials used
     */
    public static async login(email: string = Credentials.SUPER_USER_EMAIL, password: string = Credentials.SUPER_USER_PASS, login_type: string = "USER_LOGIN"): Promise<{
        jwt: string;
    }>
    {
        let loginResponse: Response;
        let jwt: string;

        try
        {
            loginResponse = await request(Credentials.BASE_URL)
                .post("/auth/local/login")
                .send({
                    email, // USER_LOGIN - johndoe@example.com, CUSTOMER_LOGIN - john.doe@example.com
                    password, // johndoe@example.com - password123, john.doe@example.com - password123,
                    login_type // USER_LOGIN, CUSTOMER_LOGIN
                });

            logger.info("Successfully retrieved JWT token");
            jwt = loginResponse.body.data.access_token;
        }
        catch (error)
        {
            logger.error("Error retrieving JWT token:", error);
            throw error;
        }

        if (!loginResponse.body)
        {
            throw new Error(
                `Failed to retrieve JWT from login API. Status: ${loginResponse.statusCode}, Body: ${JSON.stringify(
                    loginResponse.body
                )}`
            );
        }

        return { jwt };
    }
}
