import { ReviewRouter } from "@modules/review-service/routes/ReviewRouter";
import { ReviewControllerImpl } from "@modules/review-service/controllers/impl/ReviewControllerImpl";
import { ReviewController } from "@modules/review-service/controllers/ReviewController";
import { InstantiationError } from "@errors/InstantiationError";
import {ReviewMiddlewares} from "@modules/review-service/routes/io/ReviewMiddlewares";
import {IRoute} from "express";

jest.mock("@modules/review-service/controllers/impl/ReviewControllerImpl");

jest.mock("@modules/review-service/routes/OutscraperWebhookRouter", () => {
    return {
        OutscraperWebhookRouter: {
            getInstance: jest.fn(() => {
                getHandler: jest.fn().mockReturnValue(jest.fn());
            })
        }
    };
});

jest.mock("@modules/review-service/routes/io/ReviewMiddlewares", () => ({
    ReviewMiddlewares: {
        common: {
            fetchAllMiddlewares: ["fetchAllMiddleware1", "fetchAllMiddleware2"],
            createMiddlewares: ["createMiddleware1", "createMiddleware2"],
            fetchByHeroboardIdMiddlewares: ["fetchByHeroboardIdMiddleware1", "fetchByHeroboardIdMiddleware2"],
            initiateFetchReviewsMiddlewares: ["initiateFetchReviewsMiddleware1", "initiateFetchReviewsMiddleware2"],
            idRouteMiddlewares: ["idRouteMiddleware1", "idRouteMiddleware2"],
        },
        all: {
            fetchAllMiddlewares: ["fetchAllMiddleware1", "fetchAllMiddleware2"],
        },
        create: {
            createMiddlewares: ["createMiddleware1", "createMiddleware2"],
        },
        fetch: {
            fetchByHeroboardIdMiddlewares: ["fetchByHeroboardIdMiddleware1", "fetchByHeroboardIdMiddleware2"],
            fetchByIdMiddlewares: ["fetchByIdMiddleware1", "fetchByIdMiddleware2"],
        },
        sync: {
            initiateFetchReviewsMiddlewares: ["initiateFetchReviewsMiddleware1", "initiateFetchReviewsMiddleware2"],
        },
        update: {
            updateByIdMiddlewares: ["updateByIdMiddleware1", "updateByIdMiddleware2"],
        },
        delete: {
            deleteByIdMiddlewares: ["deleteByIdMiddleware1", "deleteByIdMiddleware2"],
        },
    },
}));

jest.mock("@utils/router/CustomRouter", () => {
    return {
        CustomRouter: jest.fn().mockImplementation(() => {
            const mockController = {
                fetchAllHandler: jest.fn(),
                createHandler: jest.fn(),
                fetchByHeroboardIdHandler: jest.fn(),
                initiateFetchReviewsHandler: jest.fn(),
                fetchByIdHandler: jest.fn(),
                updateHandler: jest.fn(),
                deleteHandler: jest.fn(),
            };

            return {
                use: jest.fn(),
                route: jest.fn().mockReturnValue({
                    all: jest.fn().mockReturnThis(),
                    get: jest.fn().mockReturnThis(),
                    post: jest.fn().mockReturnThis(),
                    put: jest.fn().mockReturnThis(),
                    delete: jest.fn().mockReturnThis(),
                }),
                initializeRoutes: jest.fn(function (): void {
                    this.use("/webhook", jest.fn());
                    this.route("/").all(...ReviewMiddlewares.common.fetchAllMiddlewares)
                        .get(...ReviewMiddlewares.all.fetchAllMiddlewares, mockController.fetchAllHandler);
                    this.route("/create").all(...ReviewMiddlewares.common.createMiddlewares)
                        .post(...ReviewMiddlewares.create.createMiddlewares, mockController.createHandler);
                    this.route("/heroboard/:heroboard_id").all(...ReviewMiddlewares.common.fetchByHeroboardIdMiddlewares)
                        .get(...ReviewMiddlewares.fetch.fetchByHeroboardIdMiddlewares, mockController.fetchByHeroboardIdHandler);
                    this.route("/places/sync").all(...ReviewMiddlewares.common.initiateFetchReviewsMiddlewares)
                        .post(...ReviewMiddlewares.sync.initiateFetchReviewsMiddlewares, mockController.initiateFetchReviewsHandler);
                    this.route("/:id").all(...ReviewMiddlewares.common.idRouteMiddlewares)
                        .get(...ReviewMiddlewares.fetch.fetchByIdMiddlewares, mockController.fetchByIdHandler)
                        .put(...ReviewMiddlewares.update.updateByIdMiddlewares, mockController.updateHandler)
                        .delete(...ReviewMiddlewares.delete.deleteByIdMiddlewares, mockController.deleteHandler);
                }),
            };
        }),
    };
});

describe("ReviewRouter", (): void => {
    let mockController: ReviewController;

    beforeEach((): void => {
        jest.clearAllMocks();
        mockController = ReviewControllerImpl.getInstance();
    });

    it("should instantiate the router only once using the Singleton pattern", (): void => {
        const instance1: ReviewRouter = ReviewRouter.getInstance();
        const instance2: ReviewRouter = ReviewRouter.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should throw an error if instantiated directly without Enforce function", () => {
        expect((): ReviewRouter => new ReviewRouter(mockController, jest.fn())).toThrow(InstantiationError);
        expect((): ReviewRouter => new ReviewRouter(mockController, jest.fn())).toThrow(
            "Error: Instantiation failed: Use ReviewController.getInstance() instead of new."
        );
    });

    it("should initialize routes correctly", () => {
        const routerInstance = ReviewRouter.getInstance();

        const spyRoute = jest.spyOn(routerInstance, 'route').mockImplementation((path: string) => {
            const routeMock = {
                path,
                all: jest.fn().mockReturnThis(),
                get: jest.fn().mockReturnThis(),
                post: jest.fn().mockReturnThis(),
                put: jest.fn().mockReturnThis(),
                delete: jest.fn().mockReturnThis(),
            };
            return routeMock as unknown as IRoute;
        });

        routerInstance["initializeRoutes"]();

        expect(spyRoute).toHaveBeenCalled();

    });
});
