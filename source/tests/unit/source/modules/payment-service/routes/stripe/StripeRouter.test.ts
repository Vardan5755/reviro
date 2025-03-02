import { InstantiationError } from "@errors/InstantiationError";
import {
    StripeControllerImpl
} from "@modules/payment-service/controllers/stripe/impl/StripeControllerImpl";
import {
    StripeRouter
} from "@modules/payment-service/routes/stripe/StripeRouter";
import {
    StripeSelfRouter
} from "@modules/payment-service/routes/stripe/StripeSelfRouter";
import {
    StripeWebhookRouter
} from "@modules/payment-service/routes/stripe/StripeWebhookRouter";
import express from "express";

jest.mock("node-cron", () => ({
    schedule: jest.fn(() => ({
        stop: jest.fn()
    }))
}));

describe("StripeRouter", (): void =>
{
    let mockController: jest.Mocked<StripeControllerImpl>;

    beforeEach((): void =>
    {
        mockController = {
            fetchAllHandler: jest.fn(),
            createHandler: jest.fn(),
            fetchByIdHandler: jest.fn(),
            updateHandler: jest.fn(),
            deleteHandler: jest.fn()
        } as any;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should apply middlewares and handlers correctly", (): void =>
    {
        const mockRouter = {
            use: jest.fn(),
            route: jest.fn().mockReturnValue({
                all: jest.fn().mockReturnThis(),
                get: jest.fn().mockReturnThis(),
                post: jest.fn().mockReturnThis(),
                put: jest.fn().mockReturnThis(),
                delete: jest.fn().mockReturnThis()
            })
        };

        jest.spyOn(express, "Router").mockReturnValue(mockRouter as any);

        jest.spyOn(StripeSelfRouter, "getInstance").mockReturnValue({
            getRouter: jest.fn().mockReturnValue(mockRouter)
        } as any);

        jest.spyOn(StripeWebhookRouter, "getInstance").mockReturnValue({
            getRouter: jest.fn().mockReturnValue(mockRouter)
        } as any);

        StripeRouter.getInstance();

        expect(mockRouter.use).toHaveBeenCalledWith("/self", expect.anything());
        expect(mockRouter.use).toHaveBeenCalledWith("/webhook", expect.anything());
        expect(mockRouter.route).toHaveBeenCalledWith("/unsubscribe");
        expect(mockRouter.route).toHaveBeenCalledWith("/prices");
        expect(mockRouter.route).toHaveBeenCalledWith("/invoice/:stripe_customer_id");
    });

    it("should throw an error when instantiated directly", (): void =>
    {
        expect((): StripeRouter => new StripeRouter(mockController, (): void =>
        {})).toThrow(InstantiationError);
    });

    it("should return the same instance on multiple calls to getInstance", (): void =>
    {
        const instance1: StripeRouter = StripeRouter.getInstance();
        const instance2: StripeRouter = StripeRouter.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should initialize routes correctly", (): void =>
    {
        jest.spyOn(StripeSelfRouter, "getInstance").mockReturnValue({ getRouter: jest.fn() } as any);
        jest.spyOn(StripeWebhookRouter, "getInstance").mockReturnValue({ getRouter: jest.fn() } as any);

        const routerInstance: StripeRouter = StripeRouter.getInstance();
        expect(routerInstance).toBeInstanceOf(StripeRouter);
    });
});
