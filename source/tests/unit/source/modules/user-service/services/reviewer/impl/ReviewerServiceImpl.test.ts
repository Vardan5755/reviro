import {IDeleteBody} from "@common/io/ICustomService";
import Reviewer from "@config/db/models/Reviewer";
import {InstantiationError} from "@errors/InstantiationError";
import {ServerError} from "@errors/ServerError";
import {ValidationError} from "@errors/ValidationError";
import {IReviewer} from "@modules/user-service/services/io/IReviewer";
import {ReviewerServiceImpl} from "@modules/user-service/services/reviewer/impl/ReviewerServiceImpl";
import {ReviewerDataValidator} from "@modules/user-service/services/reviewer/validator/ReviewerDataValidator";
import {IPaginatedResult} from "@utils/pagination/app/io/IPagination";
import {PaginationUtils} from "@utils/pagination/app/PaginationUtils";
import {ValidationResult} from "joi";
import {ValidationTypes} from "@common/io/enum/ResponseTypes";
import {CacheKeys} from "@common/io/enum/CacheKeys";

jest.mock("@config/db/models/Reviewer");
jest.mock("@modules/user-service/services/reviewer/validator/ReviewerDataValidator");
jest.mock("@utils/pagination/app/PaginationUtils", () => ({
    PaginationUtils: {
        paginate: jest.fn(),
        prepareFetchOptions: jest.fn()
    }
}));
jest.mock("@config/db/models/Reviewer", () => {
    const reviewer = {
        reviewer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        first_name: "John",
        last_name: "Doe",
        email: "john.doe@example.com",
        google_id: "123",
        profile_picture: "Asdasdasda",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        findOne: jest.fn(),
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                ...reviewer
            })
        }),
        destroy: jest.fn().mockReturnValue({
            id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...reviewer
                    })
                }
            ]
        ]),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...reviewer
            })
        }),
        count: jest.fn(),
        findAndCountAll: jest.fn().mockResolvedValue({
            rows: [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...reviewer
                    })
                }
            ],
            count: 1
        })
    };
});

const reviewer = {
    location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    first_name: "John",
    last_name: "Doe",
    email: "john.doe@example.com",
    google_id: "123",
    profile_picture: "Asdasdasda"
};

const createdReviewer: IReviewer = {
    reviewer_id: "123",
    location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    first_name: "John",
    last_name: "Doe",
    email: "john.doe@example.com",
    google_id: "123",
    profile_picture: "Asdasdasda",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("ReviewerServiceImpl", (): void => {
    let service: ReviewerServiceImpl;

    let result: IReviewer;
    const body = {id: "123"};

    beforeEach((): void => {
        service = ReviewerServiceImpl.getInstance() as ReviewerServiceImpl;
    });

    afterEach((): void => {
        jest.clearAllMocks();
    });

    it("should throw InstantiationError if instantiated directly", (): void => {
        expect((): ReviewerServiceImpl => new ReviewerServiceImpl(Enforce, undefined)).toThrow(InstantiationError);
    });

    it("should throw a ValidationError if output validation fails", (): void => {
        const mockReviewer = {
            id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            name: "John Doe",
            email: "john.doe@example.com"
        };

        const mockValidationResult = {
            error: {message: "Invalid data"},
            value: null
        } as any;

        const spy = jest.spyOn(ReviewerDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        expect(() => service.validateOutput(mockReviewer, ValidationTypes.SINGLE)).toThrow(
            new ValidationError(ValidationError.OUTPUT, "Invalid data")
        );

        expect(spy).toHaveBeenCalledWith(mockReviewer);

        spy.mockRestore();
    });

    describe("create", (): void => {
        it("should throw ServerError if reviewer creation fails", async (): Promise<void> => {
            const body = {email: "test@example.com"};
            (ReviewerDataValidator.validateCreateRequestBody as jest.Mock).mockReturnValue({value: body});
            (Reviewer.create as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.create(body)).rejects.toThrow(ServerError);
        });

        it("should return the created reviewer on success", async (): Promise<void> => {
            (ReviewerDataValidator.validateCreateRequestBody as jest.Mock).mockReturnValue({value: reviewer});

            (Reviewer.create as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdReviewer)
            });

            jest.spyOn(service, "validateOutput").mockReturnValue(createdReviewer);

            result = await service.create(createdReviewer);

            expect(result).toEqual(createdReviewer);
            expect(Reviewer.create).toHaveBeenCalled();
        });
    });

    describe("delete", (): void => {
        it("should throw ServerError if deletion fails", async (): Promise<void> => {
            (ReviewerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({value: body});
            (Reviewer.destroy as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.delete(body)).rejects.toThrow(ServerError);
        });

        it("should return delete count and ID on successful deletion", async (): Promise<void> => {
            (ReviewerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({value: body});
            (Reviewer.destroy as jest.Mock).mockResolvedValue(1);

            const result: IDeleteBody = await service.delete(body);

            expect(result).toEqual({id: "123", deleteCount: 1});
        });

        it("should throw ServerError if no reviewer is deleted", async (): Promise<void> => {
            (ReviewerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({value: body});
            (Reviewer.destroy as jest.Mock).mockResolvedValue(0);

            await expect(service.delete(body)).rejects.toThrow(ServerError);
        });
    });

    describe("update", (): void => {
        const body = {id: "123", name: "John Doe"};

        it("should throw ServerError if update fails", async (): Promise<void> => {
            (ReviewerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});
            (Reviewer.update as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.update(body)).rejects.toThrow(ServerError);
        });

        it("should return updated reviewer data on successful update", async (): Promise<void> => {
            (ReviewerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});

            (Reviewer.update as jest.Mock).mockResolvedValue([
                1,
                [
                    {
                        toJSON: jest.fn().mockReturnValue({
                            id: "123",
                            name: "John Doe"
                        })
                    }
                ]
            ]);

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdReviewer);

            result = await service.update(body);

            expect(result).toEqual(createdReviewer);
            expect(Reviewer.update).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw ServerError if no reviewer is updated", async (): Promise<void> => {
            (ReviewerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});
            (Reviewer.update as jest.Mock).mockResolvedValue([0]);

            await expect(service.update(body)).rejects.toThrow(ServerError);
        });

        it("should throw ServerError if no reviewer is updated", async (): Promise<void> => {
            (ReviewerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({value: body});

            (Reviewer.update as jest.Mock).mockResolvedValue([
                0,
                []
            ]);

            await expect(service.update(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Reviewer with ID ${body.id} not found.`)
            );
        });
    });

    describe("fetchByID", (): void => {

        it("should return the reviewer on successful fetch", async (): Promise<void> => {
            (ReviewerDataValidator.validateFetchByIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            (Reviewer.findOne as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdReviewer)
            });

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdReviewer);

            result = await service.fetchById(body);

            expect(result).toEqual(createdReviewer);
            expect(Reviewer.findByPk).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw ServerError if reviewer is not found", async (): Promise<void> => {
            (ReviewerDataValidator.validateFetchByIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            (Reviewer.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Reviewer with ID ${body.id} not found.`)
            );
        });

        it("should throw ServerError if database fetch fails", async (): Promise<void> => {
            (ReviewerDataValidator.validateFetchByIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            const errorMessage = "Database connection failed";
            (Reviewer.findByPk as jest.Mock).mockRejectedValue(new Error(errorMessage));

            await expect(service.fetchById(body)).rejects.toThrow(new ServerError(ServerError.INTERNAL, `Failed to get reviewer by id with error:  ${errorMessage}`));
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: IReviewer = createdReviewer;
            const cacheKey = `${CacheKeys.REVIEWER}:${body.id}:options=${service["cacheUtils"].serializeCacheKeyOptions({})}`;

            jest.spyOn(service["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: IReviewer = await service.fetchById(body);

            expect(result).toEqual(cachedUser);
            expect(service["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });

    describe("fetchAll", (): void => {
        const params = {page: 1, size: 10};
        const options = {};
        const pages = {
            rows: [],
            count: 0,
            page: 1,
            totalPages: 0
        };

        it("should return paginated reviewer data on successful fetch", async (): Promise<void> => {
            const mockReviewer = {
                rows: [
                    {
                        id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        name: "John Doe",
                        email: "john.doe@example.com"
                    }
                ],
                count: 1,
                page: 1,
                totalPages: 1
            };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: params,
                filters: {where: {}}
            });

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdReviewer);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockReviewer);

            await service.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should return empty result if no reviewers match the filters", async (): Promise<void> => {
            const options = {where: {first_name: "Nonexistent"}};

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: params,
                filters: {where: {first_name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(pages);

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(pages as unknown as IPaginatedResult<IReviewer>);

            const result: IPaginatedResult<IReviewer> = await service.fetchAll(params, options);

            expect(result).toEqual(pages);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Reviewer,
                expect.objectContaining(params),
                expect.objectContaining({where: {first_name: "Nonexistent"}})
            );
        });

        it("should throw ServerError if fetching reviewers fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: params,
                filters: {}
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.fetchAll(params, options)).rejects.toThrow(ServerError);

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Reviewer,
                expect.objectContaining(params),
                expect.objectContaining({where: {}})
            );
        });
    });

    describe("fetchByEmail", (): void => {
        const body = {email: "john.doe@example.com"};

        it("should throw ValidationError if validation fails", async (): Promise<void> => {
            (ReviewerDataValidator.validateFetchReviewerByEmailRequestBody as jest.Mock).mockReturnValue({
                error: {message: "Validation failed"}
            } as ValidationResult);

            await expect(service.fetchByEmail(body)).rejects.toThrow(ValidationError);
        });

        it("should throw ServerError if fetching by email fails", async (): Promise<void> => {
            (ReviewerDataValidator.validateFetchReviewerByEmailRequestBody as jest.Mock).mockReturnValue({value: body});
            (Reviewer.findOne as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.fetchByEmail(body)).rejects.toThrow(ServerError);
        });

        it("should return null if no reviewer is found and shouldThrow is false", async (): Promise<void> => {
            (ReviewerDataValidator.validateFetchReviewerByEmailRequestBody as jest.Mock).mockReturnValue({value: body});

            (Reviewer.findOne as jest.Mock).mockResolvedValue(null);

            result = await service.fetchByEmail(body, false);

            expect(result).toBeNull();
            expect(Reviewer.findOne).toHaveBeenCalled();
        });

        it("should return the reviewer on successful fetch", async (): Promise<void> => {
            (ReviewerDataValidator.validateFetchReviewerByEmailRequestBody as jest.Mock).mockReturnValue({value: body});

            (Reviewer.findOne as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdReviewer)
            });
            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdReviewer);

            await service.fetchByEmail(body);

            expect(Reviewer.findOne).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw ServerError if no reviewer is found", async (): Promise<void> => {
            (ReviewerDataValidator.validateFetchReviewerByEmailRequestBody as jest.Mock).mockReturnValue({value: body});
            (Reviewer.findOne as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchByEmail(body)).rejects.toThrow(ServerError);
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: IReviewer = createdReviewer;
            const cacheKey = `${CacheKeys.REVIEWER}:${body.email}:options=${service["cacheUtils"].serializeCacheKeyOptions({})}`;

            (ReviewerDataValidator.validateFetchReviewerByEmailRequestBody as jest.Mock).mockReturnValue({value: body});

            jest.spyOn(service["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: IReviewer = await service.fetchByEmail(body);

            expect(result).toEqual(cachedUser);
            expect(service["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });

    describe("fetchByGoogleId", (): void => {
        const body = {google_id: "google-id-123"};

        it("should throw ValidationError if validation fails", async (): Promise<void> => {
            (ReviewerDataValidator.validateFetchReviewerByGoogleIdRequestBody as jest.Mock).mockReturnValue({
                error: {message: "Validation failed"}
            } as ValidationResult);

            await expect(service.fetchByGoogleId(body)).rejects.toThrow(ValidationError);
        });

        it("should throw ServerError if fetching by Google ID fails", async (): Promise<void> => {
            (ReviewerDataValidator.validateFetchReviewerByGoogleIdRequestBody as jest.Mock).mockReturnValue({value: body});

            (Reviewer.findOne as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.fetchByGoogleId(body)).rejects.toThrow(ServerError);
        });

        it("should return null if no reviewer is found and shouldThrow is false", async (): Promise<void> => {
            (ReviewerDataValidator.validateFetchReviewerByGoogleIdRequestBody as jest.Mock).mockReturnValue({value: body});

            (Reviewer.findOne as jest.Mock).mockResolvedValue(null);

            result = await service.fetchByGoogleId(body, false);

            expect(result).toBeNull();
            expect(Reviewer.findOne).toHaveBeenCalled();
        });

        it("should return the reviewer on successful fetch", async (): Promise<void> => {
            (ReviewerDataValidator.validateFetchReviewerByGoogleIdRequestBody as jest.Mock).mockReturnValue({value: body});

            (Reviewer.findOne as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdReviewer)
            });

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdReviewer);

            await service.fetchByGoogleId(body);

            expect(Reviewer.findOne).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw ServerError if no reviewer is found", async (): Promise<void> => {
            (ReviewerDataValidator.validateFetchReviewerByGoogleIdRequestBody as jest.Mock).mockReturnValue({value: body});
            (Reviewer.findOne as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchByGoogleId(body)).rejects.toThrow(ServerError);
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: IReviewer = createdReviewer;
            const cacheKey = `${CacheKeys.REVIEWER}:${body.google_id}:options=${service["cacheUtils"].serializeCacheKeyOptions({})}`;

            (ReviewerDataValidator.validateFetchReviewerByGoogleIdRequestBody as jest.Mock).mockReturnValue({value: body});

            jest.spyOn(service["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: IReviewer = await service.fetchByGoogleId(body);

            expect(result).toEqual(cachedUser);
            expect(service["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });
});

function Enforce(): void {
}
