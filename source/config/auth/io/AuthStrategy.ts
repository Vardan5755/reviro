import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as LocalStrategy } from "passport-local";

export interface AuthStrategy
{
    getStrategy(): GoogleStrategy | LocalStrategy;

    getStrategyName(): string;
}
