import { CustomRouter } from "@utils/router/CustomRouter";
import { IRoute, Router } from "express";

jest.mock("express", () => ({
    Router: jest.fn().mockImplementation(() => ({
        use: jest.fn(),
        route: jest.fn().mockReturnThis()
    }))
}));

describe("CustomRouter", (): void =>
{
    let customRouter: CustomRouter;
    let mockRouter: Router;

    beforeEach((): void =>
    {
        customRouter = new (CustomRouter as any)();
        mockRouter = customRouter.getRouter();
    });

    it("should instantiate a CustomRouter and create an Express Router", (): void =>
    {
        expect(customRouter).toBeInstanceOf(CustomRouter);
        expect(mockRouter).toBeDefined();
        expect(mockRouter.use).toBeDefined();
        expect(mockRouter.route).toBeDefined();
    });

    it("should return the Express router instance when getRouter is called", (): void =>
    {
        const router: Router = customRouter.getRouter();
        expect(router).toBe(mockRouter);
    });

    it("should call router.use when use is called", (): void =>
    {
        const mockPath = "/test";
        const mockSubRouter = new (CustomRouter as any)();
        customRouter.use(mockPath, mockSubRouter);

        expect(mockRouter.use).toHaveBeenCalledWith(mockPath, mockSubRouter.getRouter());
    });

    it("should call router.route when route is called", (): void =>
    {
        const mockPath = "/test";
        const routeInstance: IRoute = customRouter.route(mockPath);

        expect(mockRouter.route).toHaveBeenCalledWith(mockPath);
        expect(routeInstance).toBe(mockRouter.route(mockPath));
    });
});
