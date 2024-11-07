import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as LocaStrategy } from "passport-local";

export interface AuthStrategy
{
    getGoogleStrategy(): GoogleStrategy | LocaStrategy;

    getStrategyName(): string;
}
