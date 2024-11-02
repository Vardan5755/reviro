import { Strategy as GoogleStrategy } from "passport-google-oauth20";

export interface AuthStrategy
{
    getGoogleStrategy(): GoogleStrategy;

    getStrategyName(): string;
}
