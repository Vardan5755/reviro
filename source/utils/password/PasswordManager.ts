import bcrypt from "bcrypt";
import crypto from "crypto";
import { PasswordPayload } from "./io/PasswordPayload";

export class PasswordManager
{
    public static async generateOTP(): Promise<PasswordPayload>
    {
        const otp: string = crypto.randomBytes(6).toString("hex");
        const hashedOTP: string = await bcrypt.hash(otp, 10);

        return { otp, hashedOTP };
    }
}
