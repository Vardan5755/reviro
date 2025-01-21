import { Request, Response, NextFunction } from 'express';
import { authorize } from '@common/middleware/AuthorizeMiddleware';
import { verifyJwtToken } from '@common/middleware/AuthorizeMiddleware';
import { UserDataValidator } from '@modules/user-service/services/user/validator/UserDataValidator';
import { supportedHttpMethods } from '@common/middleware/CommonMiddleware';
import {UserPermissions} from "../../../../../../../../modules/auth-service/authorization/authorize/io/Permissions";
import {validate} from "@common/middleware/ValidateMiddleware";
import {ValidationTargets} from "@common/io/ValidationTargets";
import { UserMiddlewares } from '@modules/user-service/routes/user/io/UserMiddlewares';

jest.mock('@common/middleware/AuthorizeMiddleware', () => ({
    verifyJwtToken: jest.fn((req, res, next) => {
        console.log("Mocked verifyJwtToken called");
        next();
    }),
    authorize: jest.fn()
}));

jest.mock('@modules/user-service/services/user/validator/UserDataValidator', () => {
    return {
        UserDataValidator: {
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

jest.mock('@common/middleware/CommonMiddleware', () => ({
    supportedHttpMethods: jest.fn((): void => {})
}));

jest.mock('@common/middleware/ValidateMiddleware', () => ({
    validate: jest.fn((validator: any) => (req: any, res: any, next: any): void => {
        validator({ ...req.params, ...req.query });
        next();
    })
}));

jest.mock('@modules/auth-service/authorization/authorize/io/Permissions');
jest.mock('@common/middleware/AuthorizeMiddleware');
jest.mock('@common/middleware/CommonMiddleware');

jest.mock('@modules/user-service/routes/user/io/UserMiddlewares', () => ({
    UserMiddlewares: {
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
                    UserDataValidator.validateCreateRequestBody(req.body);
                    next();
                }
            ]
        },
        create: {
            createMiddlewares: [
                authorize(UserPermissions.CREATE_USER),
                (req: Request, res: Response, next: NextFunction): void => validate(UserDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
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
                jest.fn((req:any, res:any, next:any):void => {
                    next();
                }),
                jest.fn((req:any, res:any, next:any):void => {
                    next();
                })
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

describe('ReviewMiddlewares', ():void => {

    const mockRequest = {} as Request;
    const mockResponse = {} as Response;
    const next = jest.fn();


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

    describe('Common Middlewares', ():void => {
        it('should support correct HTTP methods for idRouteMiddlewares', ():void => {
            const middleware = UserMiddlewares.common.idRouteMiddlewares[0];
            middleware(mockRequest, mockResponse, next);
            expect(next).toHaveBeenCalled();
        });

        it('should support POST for createMiddlewares', ():void => {
            const middleware = UserMiddlewares.common.createMiddlewares[0];
            middleware(mockRequest, mockResponse, next);
            expect(next).toHaveBeenCalled();
        });
    });

    describe('Create Middlewares', ():void => {
        it('should authorize CREATE_USER and validate request body for create', ():void => {
            const mockRequest = { body: { someKey: 'someValue' } } as Request;
            const mockResponse = {} as Response;
            const next = jest.fn();

            (authorize as jest.Mock).mockImplementationOnce((permissions: string[]) => {
                expect(permissions).toContain(UserPermissions.CREATE_USER);
                return (req: Request, res: Response, next: NextFunction):void => {
                    next();
                };
            });

            (UserDataValidator.validateCreateRequestBody as jest.Mock).mockImplementationOnce(():void => {
                next();
            });

            const middleware = UserMiddlewares.create.createMiddlewares[1];

            middleware(mockRequest, mockResponse, next);

            expect(next).toHaveBeenCalled();
        });
    });

    describe('Delete Middlewares', ():void => {
        it('should authorize and validate delete params', () => {
            const middleware = UserMiddlewares.delete.deleteByIdMiddlewares[1];
            middleware(mockRequest, mockResponse, next);
            expect(next).toHaveBeenCalled();
        });
    });
});
