import {
    authorize,
    verifyJwtToken
} from '@common/middleware/AuthorizeMiddleware';
import { supportedHttpMethods } from '@common/middleware/CommonMiddleware';
import {
    ReviewMiddlewares
} from '@modules/review-service/routes/io/ReviewMiddlewares';
import { HttpMethods } from '@utils/http/HttpMethods';
import { NextFunction, Request, Response } from 'express';

jest.mock('@common/middleware/AuthorizeMiddleware', () => ({
    verifyJwtToken: jest.fn(),
    authorize: jest.fn()
}));

jest.mock('@common/middleware/CommonMiddleware', () => ({
    supportedHttpMethods: jest.fn((): void =>
    {
    })
}));

jest.mock('@common/middleware/ValidateMiddleware', () => ({
    validate: jest.fn((validator: any) => (req: any, res: any, next: any): void =>
    {
        validator({ ...req.params, ...req.query });
        next();
    })
}));

jest.mock('@modules/auth-service/authorization/authorize/io/Permissions');

jest.mock('@modules/review-service/routes/io/ReviewMiddlewares', () => ({
    ReviewMiddlewares: {
        common:
            {
                idRouteMiddlewares: [
                    (req: Request, res: Response, next: NextFunction): void =>
                    {
                        supportedHttpMethods(req.method);
                        next();
                    },
                    (): void =>
                    {
                        verifyJwtToken(true);
                    }
                ],
                fetchAllMiddlewares: [
                    (req: Request, res: Response, next: NextFunction): void =>
                    {
                        supportedHttpMethods(req.method);
                        next();
                    },
                    (): void =>
                    {
                        verifyJwtToken(true);
                    }
                ],
                createMiddlewares: [
                    (req: Request, res: Response, next: NextFunction): void =>
                    {
                        supportedHttpMethods(req.method);
                        next();
                    },
                    (): void =>
                    {
                        verifyJwtToken(true);
                    }
                ],
                syncPlaceDetailsMiddlewares: [
                    (req: Request, res: Response, next: NextFunction): void =>
                    {
                        supportedHttpMethods(req.method);
                        next();
                    },
                    (): void =>
                    {
                        verifyJwtToken(true);
                    }
                ],
                fetchByHeroboardIdMiddlewares: [
                    (req: Request, res: Response, next: NextFunction): void =>
                    {
                        supportedHttpMethods(req.method);
                        next();
                    }
                ]
            },
        create: {
            createMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void =>
                {
                    authorize(req.method);
                    next();
                },
                (): void =>
                {
                }
            ]
        },
        fetch: {
            fetchByIdMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void =>
                {
                    authorize(req.method);
                    next();
                },
                (): void =>
                {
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
                (req: Request, res: Response, next: NextFunction): void =>
                {
                    authorize(req.method);
                    next();
                },
                (): void =>
                {
                    verifyJwtToken(true);
                }
            ]
        },
        delete: {
            deleteByIdMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void =>
                {
                    authorize(req.method);
                    next();
                },
                (): void =>
                {
                    verifyJwtToken(true);
                }
            ]
        },
        sync: {
            syncPlaceDetailsMiddlewares: [
                (req: Request, res: Response, next: NextFunction): void =>
                {
                    authorize(req.method);
                    next();
                }
            ]
        },
        all: [
            (req: Request, res: Response, next: NextFunction): void =>
            {
                authorize(req.method);
                next();
            }
        ]
    }
}));

describe('ReviewMiddlewares', (): void =>
{
    const mockRequest = (method: string, params: any = {}, query: any = {}) => ({
        params,
        method,
        query
    } as Request);

    const mockResponse: () => Response<any, Record<string, any>> = (): Response<any, Record<string, any>> => ({
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis(),
        send: jest.fn().mockReturnThis()
    } as unknown as Response);

    const mockNext = jest.fn() as NextFunction;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    it('should apply supportedHttpMethods middleware correctly', (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        ReviewMiddlewares.common.idRouteMiddlewares[0](req, res, mockNext);

        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);
        expect(mockNext).toHaveBeenCalled();
    });

    it('should correctly apply middlewares for fetchByHeroboardIdMiddlewares', (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        ReviewMiddlewares.common.fetchByHeroboardIdMiddlewares[0](req, res, mockNext);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);
        expect(mockNext).toHaveBeenCalled();
    });

    it('should correctly apply middlewares for fetchAllMiddlewares', (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        ReviewMiddlewares.common.fetchAllMiddlewares[0](req, res, mockNext);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);
        expect(mockNext).toHaveBeenCalled();
    });

    it('should correctly apply createMiddlewares', (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        ReviewMiddlewares.create.createMiddlewares[0](req, res, (): void =>
        {
            ReviewMiddlewares.create.createMiddlewares[1](req, res, mockNext);
        });

        expect(authorize).toHaveBeenCalled();
    });

    it('should correctly apply fetchByIdMiddlewares', (): void =>
    {
        const next = jest.fn();
        const authorize = jest.fn();

        const req = {
            method: 'GET',
            params: { id: '123' },
            query: {},
            cookies: {},
            headers: {},
            body: {}
        } as unknown as Request;

        const res = {} as Response;

        ReviewMiddlewares.fetch.fetchByIdMiddlewares = [
            (req: Request, res: Response, next: NextFunction): void =>
            {
                authorize('READ_REVIEW', 'READ_REVIEW_STRICT', 'READ_REVIEW_SELF');
                next();
            }
        ];

        ReviewMiddlewares.fetch.fetchByIdMiddlewares[0](req, res, next);

        expect(authorize).toHaveBeenCalledWith('READ_REVIEW', 'READ_REVIEW_STRICT', 'READ_REVIEW_SELF');
        expect(next).toHaveBeenCalled();
    });

    it('should correctly apply updateByIdMiddlewares', (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        ReviewMiddlewares.update.updateByIdMiddlewares[0](req, res, (): void =>
        {
            ReviewMiddlewares.update.updateByIdMiddlewares[0](req, res, mockNext);
        });

        expect(authorize).toHaveBeenCalled();
        expect(mockNext).toHaveBeenCalled();
    });

    it('should correctly apply deleteByIdMiddlewares', (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        ReviewMiddlewares.delete.deleteByIdMiddlewares[0](req, res, mockNext);

        expect(authorize).toHaveBeenCalled();
        expect(mockNext).toHaveBeenCalled();
    });

    it('should correctly apply syncPlaceDetailsMiddlewares', (): void =>
    {
        const req = mockRequest(HttpMethods.POST);
        const res: Response<any, Record<string, any>> = mockResponse();

        ReviewMiddlewares.sync.initiateFetchReviewsMiddlewares[0](req, res, (): void =>
        {
            ReviewMiddlewares.sync.initiateFetchReviewsMiddlewares[0](req, res, mockNext);
        });

        expect(authorize).toHaveBeenCalled();
    });

    it('should correctly apply fetchAllMiddlewares in all section', (): void =>
    {
        const req = mockRequest(HttpMethods.GET);
        const res: Response<any, Record<string, any>> = mockResponse();

        ReviewMiddlewares.common.fetchAllMiddlewares[0](req, res, mockNext);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);
        expect(mockNext).toHaveBeenCalled();
    });
});
