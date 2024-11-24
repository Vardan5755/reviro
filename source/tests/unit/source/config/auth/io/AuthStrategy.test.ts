import { Strategy as LocalStrategy } from "passport-local";
import { AuthStrategy } from "@config/auth/io/AuthStrategy";
import { Strategy } from "passport";

describe("AuthStrategy Interface with LocalStrategy", (): void =>
{
    let mockAuthStrategy: AuthStrategy;

    beforeEach((): void =>
    {
        mockAuthStrategy = {
            getStrategy: jest.fn().mockImplementation((): Strategy =>
            {
                return new LocalStrategy((username: string, password: string, done): void => done(null, { username }));
            }),
            getStrategyName: jest.fn().mockReturnValue("LocalStrategy")
        };
    });

    it("should return an instance of LocalStrategy", (): void =>
    {
        const strategy: LocalStrategy | Strategy = mockAuthStrategy.getStrategy();
        expect(strategy).toBeInstanceOf(LocalStrategy);
    });

    it("should correctly return the strategy name", (): void =>
    {
        expect(mockAuthStrategy.getStrategyName()).toBe("LocalStrategy");
    });

    it("should call getStrategy method", (): void =>
    {
        mockAuthStrategy.getStrategy();
        expect(mockAuthStrategy.getStrategy).toHaveBeenCalled();
    });

    it("should call getStrategyName method", (): void =>
    {
        mockAuthStrategy.getStrategyName();
        expect(mockAuthStrategy.getStrategyName).toHaveBeenCalled();
    });
});
