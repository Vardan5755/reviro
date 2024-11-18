import bcrypt from "bcrypt";
import crypto from "crypto";
import { PasswordPayload } from "./io/PasswordPayload";

/**
 * Class to handle password management
 */
export class PasswordManager
{
    /**
     * Generate a one time password (OTP) for the user
     *
     * @returns The hashed password
     */
    public static async generateOTP(): Promise<PasswordPayload>
    {
        const otp: string = crypto.randomBytes(6).toString("hex");
        const hashedOTP: string = await bcrypt.hash(otp, 10);

        return { otp, hashedOTP };
    }
}
