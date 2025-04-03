import { ServerError } from "@errors/ServerError";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { IPasswordPayload } from "source/utils/password/io/IPasswordPayload";

/**
 * Class to handle password management
 */
export class PasswordUtils
{
    /**
     * Generate a one time password (OTP) for the user
     *
     * @returns The hashed password
     */
    public static async generatePassword(otp?: string): Promise<IPasswordPayload>
    {
        try
        {
            otp = otp ? otp : crypto.randomBytes(6).toString("hex");
            const hashedOTP: string = await bcrypt.hash(otp, 10);

            return { password: otp, hashedPassword: hashedOTP };
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to generate OTP with error:  ${error.message}`);
        }
    }
}
