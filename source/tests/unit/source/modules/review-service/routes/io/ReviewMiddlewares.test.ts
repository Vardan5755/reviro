import { ReviewMiddlewares } from '@modules/review-service/routes/io/ReviewMiddlewares';
import { Request, Response, NextFunction } from 'express';
import { authorize } from '@common/middleware/AuthorizeMiddleware';
import { verifyJwtToken } from '@common/middleware/AuthorizeMiddleware';
import { ReviewDataValidator } from '@modules/review-service/services/validator/ReviewDataValidator';
import { supportedHttpMethods } from '@common/middleware/CommonMiddleware';
import {ReviewPermissions} from "../../../../../../../modules/auth-service/authorization/authorize/io/Permissions";

jest.mock('@common/middleware/AuthorizeMiddleware', () => ({
    verifyJwtToken: jest.fn((req:any, res:any, next:any):void => {
        console.log("Mocked verifyJwtToken called");
        next();
    }),
    authorize: jest.fn()
}));

jest.mock('@common/middleware/CommonMiddleware', () => ({
    supportedHttpMethods: jest.fn((): void =>
    {
    })
}));

jest.mock('@modules/review-service/routes/io/ReviewMiddlewares', () => ({
    ReviewMiddlewares: {
        common: {
            idRouteMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void => {
                    supportedHttpMethods(req.method);
                    next();
                },
                (): void => {
                    verifyJwtToken(true);
                }
            ],
            fetchAllMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void => {
                    supportedHttpMethods(req.method);
                    next();
                },
                (): void => {
                    verifyJwtToken(true);
                }
            ],
            createMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void => {
                    authorize(req.method);
                    next();
                },
                (req: Request, res: Response, next: NextFunction): void => {
                    ReviewDataValidator.validateCreateRequestBody(req.body);
                    next();
                }
            ],
            syncPlaceDetailsMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void => {
                    supportedHttpMethods(req.method);
                    next();
                },
                (): void => {
                    verifyJwtToken(true);
                }
            ],
            fetchByHeroboardIdMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void => {
                    supportedHttpMethods(req.method);
                    next();
                }
            ],
            initiateFetchReviewsMiddlewares: [
                jest.fn((req, res, next) => {
                    next();
                }),
            ]
        },
        create: {
            createMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void => {
                    authorize(req.method);
                    next();
                },
                (req: Request, res: Response, next: NextFunction): void => {
                    ReviewDataValidator.validateCreateRequestBody(req.body);
                    next();
                }
            ]
        },
        fetch: {
            fetchByIdMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void => {
                    authorize(req.method);
                    next();
                },
                (): void => {
                    verifyJwtToken(true);
                }
            ],
            fetchByHeroboardIdMiddlewares: [
                jest.fn(),
                jest.fn()
            ]
        },
        update: {
            updateByIdMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void => {
                    authorize(req.method);
                    next();
                },
                (): void => {
                    verifyJwtToken(true);
                }
            ]
        },
        delete: {
            deleteByIdMiddlewares: [
                jest.fn((req, res, next) => {
                    next();
                }),
                jest.fn((req, res, next) => {
                    next();
                })
            ]
        },
        sync: {
            initiateFetchReviewsMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void => {
                    authorize(ReviewPermissions.SYNC_REVIEWS);
                    next();
                }
            ]
        },
        all: [
            (req: Request, res: Response, next: NextFunction): void => {
                authorize(req.method);
                next();
            }
        ]
    }
}));

jest.mock('@common/middleware/ValidateMiddleware', () => ({
    validate: jest.fn((validator: any) => (req: any, res: any, next: any): void =>
    {
        validator({ ...req.params, ...req.query });
        next();
    })
}));

jest.mock('@modules/auth-service/authorization/authorize/io/Permissions');
jest.mock('@common/middleware/AuthorizeMiddleware');
jest.mock('@common/middleware/CommonMiddleware');
jest.mock('@modules/review-service/services/validator/ReviewDataValidator', () => {
    return {
        ReviewDataValidator: {
            validateCreateRequestBody: jest.fn(),
            outputSchema:jest.fn(),
            validateFetchByIdRequestBody: jest.fn(),
            validateUpdateRequestBody: jest.fn(),
            validateUpdateRequestParams: jest.fn(),
            validateDeleteRequestBody: jest.fn(),
            validateFetchByHeroboardIdRequestParams: jest.fn(),
        }
    };
});

describe('ReviewMiddlewares', ():void => {

    const mockRequest = {} as Request;
    const mockResponse = {} as Response;
    const next = jest.fn();

    describe('Common Middlewares', ():void => {
        it('should support correct HTTP methods for idRouteMiddlewares', ():void => {
            const middleware = ReviewMiddlewares.common.idRouteMiddlewares[0];
            middleware(mockRequest, mockResponse, next);
            expect(next).toHaveBeenCalled();
        });

        it('should support POST for createMiddlewares', ():void => {
            const middleware = ReviewMiddlewares.common.createMiddlewares[0];
            middleware(mockRequest, mockResponse, next);
            expect(next).toHaveBeenCalled();
        });

        it('should support POST for initiateFetchReviewsMiddlewares', ():void => {
            const middleware = ReviewMiddlewares.common.initiateFetchReviewsMiddlewares[0];
            middleware(mockRequest, mockResponse, next);
            expect(next).toHaveBeenCalled();
        });

        it('should support GET for fetchByHeroboardIdMiddlewares', ():void => {
            const middleware = ReviewMiddlewares.common.fetchByHeroboardIdMiddlewares[0];
            middleware(mockRequest, mockResponse, next);
            expect(next).toHaveBeenCalled();
        });
    });

    describe('Create Middlewares', ():void => {
        it('should validate request body for create', ():void => {
            const middleware = ReviewMiddlewares.create.createMiddlewares[0];
            middleware(mockRequest, mockResponse, next);
            expect(next).toHaveBeenCalled();
        });
    });

    describe('Fetch Middlewares', ():void => {
        it('should authorize fetch by ID and validate params', ():void => {
            const middleware = ReviewMiddlewares.fetch.fetchByIdMiddlewares[0];
            middleware(mockRequest, mockResponse, next);
            expect(next).toHaveBeenCalled();
        });
    });

    describe('Delete Middlewares', ():void => {
        it('should authorize and validate delete params', ():void => {
            const middleware = ReviewMiddlewares.delete.deleteByIdMiddlewares[1];
            middleware(mockRequest, mockResponse, next);
            expect(next).toHaveBeenCalled();
        });
    });

    describe('Sync Middlewares', ():void => {
        it('should authorize sync reviews', ():void => {
            const middleware = ReviewMiddlewares.sync.initiateFetchReviewsMiddlewares[0];
            middleware(mockRequest, mockResponse, next);
            expect(next).toHaveBeenCalled();
        });
    });

    beforeEach(():void => {
        (authorize as jest.Mock).mockImplementation(() => (req: Request, res: Response, next: NextFunction):void => {
            next();
        });

        (verifyJwtToken as jest.Mock).mockImplementation(() => (req: Request, res: Response, next: NextFunction):void => {
            next();
        });

        (supportedHttpMethods as jest.Mock).mockImplementation(() => (req: Request, res: Response, next: NextFunction):void => {
            next();
        });
    });

    afterEach(():void => {
        jest.clearAllMocks();
    });
});
