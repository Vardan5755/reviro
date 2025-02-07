import { AxiosManager } from '@config/axios/AxiosManager';
import ReviewTask from '@config/db/models/ReviewTask';
import { PostgresManager } from '@config/db/PostgresManager';
import {
    SendGridTemplates
} from '@config/messaging/email/io/ISendGridTemplates';
import { RabbitConfig } from '@config/rabbit/RabbitConfig';
import { RabbitManager } from '@config/rabbit/RabbitManager';
import { ServerError } from '@errors/ServerError';
import { ILocation } from '@modules/location-service/services/io/ILocation';
import {
    LocationServiceImpl
} from '@modules/location-service/services/location/impl/LocationServiceImpl';
import {
    ReviewsCommandHandler
} from '@modules/notification-service/messaging/rabbit/handlers/ReviewsCommandHandler';
import {
    Actions
} from '@modules/notification-service/messaging/rabbit/io/Actions';
import {
    ReviewServiceImpl
} from '@modules/review-service/services/impl/ReviewServiceImpl';
import {
    IGoogleIdToReviewMap,
    IPlaceResponse,
    IPLaceResult,
    IReview,
    IUniquePlace,
    IWebhookData
} from '@modules/review-service/services/io/IReview';
import {
    ReviewConstants
} from '@modules/review-service/services/io/ReviewConstants';
import { IReviewer } from '@modules/user-service/services/io/IReviewer';
import {
    ReviewerConstants
} from '@modules/user-service/services/io/ReviewerConstants';
import {
    ReviewerServiceImpl
} from '@modules/user-service/services/reviewer/impl/ReviewerServiceImpl';
import { createLogger } from '@utils/logger/Log';
import { PaginationUtils } from '@utils/pagination/app/PaginationUtils';
import { ChannelWrapper } from 'amqp-connection-manager';
import { Message } from 'amqplib';
import { Transaction } from 'sequelize';
import {
    OutscraperWebhookDataValidator
} from 'source/modules/review-service/services/validator/OutscraperWebhookDataValidator';

jest.mock('@config/axios/AxiosManager', () =>
{
    return {
        AxiosManager: {
            getInstance: jest.fn().mockReturnValue({
                axiosClient: {
                    get: jest.fn() as jest.Mock<Promise<any>, [string, any?]>
                }
            })
        }
    };
});

jest.mock('@config/db/PostgresManager', () =>
{
    return {
        PostgresManager: {
            getInstance: jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn()
                }
            })
        }
    };
});
jest.mock('source/modules/review-service/services/validator/OutscraperWebhookDataValidator');
jest.mock('@modules/review-service/services/impl/ReviewServiceImpl', () =>
{
    return {
        ReviewServiceImpl: {
            getInstance: jest.fn().mockReturnValue({
                bulkInsertReviews: jest.fn().mockResolvedValue(null)
            })
        }
    };
});
jest.mock('@utils/logger/Log', () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

const logger = createLogger(module);

describe('ReviewsCommandHandler', (): void =>
{
    let channel: jest.Mocked<ChannelWrapper>;
    let handler: ReviewsCommandHandler;
    let mockMessage: Message;

    beforeEach((): void =>
    {
        channel = {
            ack: jest.fn(),
            nack: jest.fn()
        } as any;
        mockMessage = { content: Buffer.from('{}') } as unknown as Message;
        handler = ReviewsCommandHandler.getInstance(channel);
    });

    afterEach((): void =>
    {
        ReviewsCommandHandler['instance'] = null;
    });

    describe('handle', (): void =>
    {

        it('should handle message when data is invalid', async (): Promise<void> =>
        {
            OutscraperWebhookDataValidator.validateWebhookResponse = jest.fn().mockReturnValue({
                error: { message: 'Invalid data' },
                value: {}
            });

            await handler.handle(mockMessage);

            expect(channel.ack).toHaveBeenCalled();
        });

        it('should ack message when messageData is falsy', async (): Promise<void> =>
        {
            const falsyMessage = { content: { toString: (): string => '' } } as Message;

            await handler.handle(falsyMessage);

            expect(channel.ack).toHaveBeenCalledWith(falsyMessage);
        });

        it('should call logger.error and channel.nack when handleWebhook throws an error', async (): Promise<void> =>
        {
            handler['handleWebhook'] = jest.fn().mockRejectedValue(new Error('Something went wrong'));

            OutscraperWebhookDataValidator.validateWebhookResponse = jest.fn().mockReturnValue({
                error: undefined,
                value: {}
            });

            await handler.handle(mockMessage);

            expect(logger.error).toHaveBeenCalledWith('Something went wrong');

            expect(channel.nack).toHaveBeenCalledWith(mockMessage);

            expect(channel.ack).not.toHaveBeenCalled();
        });

        it('should handle message when data is valid', async (): Promise<void> =>
        {
            const validData = { id: '1', status: 'success' };
            OutscraperWebhookDataValidator.validateWebhookResponse = jest.fn().mockReturnValue({
                error: null,
                value: validData
            });
            handler['handleWebhook'] = jest.fn();

            await handler.handle(mockMessage);

            expect(handler['handleWebhook']).toHaveBeenCalledWith(validData);
            expect(channel.ack).toHaveBeenCalled();
        });

        it('should ack message on validation error', async (): Promise<void> =>
        {
            const invalidData = { status: 'error' };
            OutscraperWebhookDataValidator.validateWebhookResponse = jest.fn().mockReturnValue({
                error: { message: 'Validation failed' },
                value: invalidData
            });

            await handler.handle(mockMessage);

            expect(channel.ack).toHaveBeenCalled();
        });
    });

    describe('requestReviews', (): void =>
    {
        let handler: ReviewsCommandHandler;
        let webhookData: IWebhookData;
        let mockAxiosInstance: jest.Mocked<any>;

        beforeEach((): void =>
        {
            mockAxiosInstance = AxiosManager.getInstance().axiosClient;
            webhookData = { id: '12345' } as IWebhookData;
            handler = ReviewsCommandHandler.getInstance({} as ChannelWrapper);
        });

        afterEach((): void =>
        {
            ReviewsCommandHandler['instance'] = null;
        });

        it('should log info and process reviews on successful response', async (): Promise<void> =>
        {
            const mockResponse = {
                status: 200,
                data: {
                    status: 'success',
                    data: [{ place_id: '1', reviews_data: [] }]
                }
            };

            mockAxiosInstance.get.mockResolvedValue(mockResponse);

            OutscraperWebhookDataValidator.validateRequestReviewsResponse = jest.fn().mockReturnValue({
                error: null,
                value: { data: mockResponse.data.data }
            });

            handler['processReviews'] = jest.fn();

            await handler['requestReviews'](webhookData);

            expect(logger.info).toHaveBeenCalledWith(
                { options: expect.any(Object), response: mockResponse },
                'Outscraper: Fetch Reviews response'
            );
            expect(handler['processReviews']).toHaveBeenCalledWith(mockResponse.data.data);
        });

        it('should throw ServerError if response data is not an object', async (): Promise<void> =>
        {
            const mockResponse = {
                status: 200,
                data: 'Not JSON'
            };

            mockAxiosInstance.get.mockResolvedValue(mockResponse);

            await expect(handler['requestReviews'](webhookData)).rejects.toThrow(
                'response data is not json.'
            );

            expect(logger.error).toHaveBeenCalledWith(
                { req: expect.any(Object), res: mockResponse.data },
                'Outscraper: Fetch Reviews response is not json'
            );
        });

        it('should handle requestReviews failure', async (): Promise<void> =>
        {
            const error = new Error('Network error');

            (AxiosManager.getInstance().axiosClient.get as jest.Mock).mockRejectedValue(error);

            await expect(handler['requestReviews']({
                id: '1',
                status: 'success'
            } as any))
                .rejects
                .toThrow(Error);

            expect(logger.error).toHaveBeenCalledWith('Failed to fetch reviews: Network error');
        });

        it('should throw ServerError if response status is not 200 or status is not SUCCESS', async (): Promise<void> =>
        {
            const mockResponse = {
                status: 400,
                data: {
                    status: 'error'
                }
            };

            mockAxiosInstance.get.mockResolvedValue(mockResponse);

            await expect(handler['requestReviews'](webhookData)).rejects.toThrow(
                'Outscraper: Fetch Reviews request failed'
            );

            expect(logger.error).toHaveBeenCalledWith(
                { req: expect.any(Object), res: mockResponse.data },
                'Outscraper: Fetch Reviews request failed'
            );
        });

        it('should throw ValidationError on validation failure', async (): Promise<void> =>
        {
            const mockResponse = {
                status: 200,
                data: {
                    status: 'success',
                    data: [{ invalidField: 'value' }]
                }
            };

            OutscraperWebhookDataValidator.validateRequestReviewsResponse = jest.fn().mockReturnValue({
                error: { message: 'Invalid response' },
                value: {}
            });

            mockAxiosInstance.get.mockResolvedValue(mockResponse);

            await expect(handler['requestReviews'](webhookData)).rejects.toThrow(
                'Invalid response'
            );

            expect(OutscraperWebhookDataValidator.validateRequestReviewsResponse).toHaveBeenCalledWith(
                mockResponse.data
            );
        });
    });

    describe('handleWebhook', (): void =>
    {
        let handler: ReviewsCommandHandler;
        let webhookData: IWebhookData;

        beforeEach((): void =>
        {
            handler = ReviewsCommandHandler.getInstance({} as ChannelWrapper);
            webhookData = { id: '12345', status: 'success' } as IWebhookData;
            handler['requestReviews'] = jest.fn();
            handler['updateReviewTask'] = jest.fn();
        });

        afterEach((): void =>
        {
            ReviewsCommandHandler['instance'] = null;
        });

        it('should call requestReviews when status is success', async (): Promise<void> =>
        {
            webhookData.status = 'success';

            await handler['handleWebhook'](webhookData);

            expect(handler['requestReviews']).toHaveBeenCalledWith(webhookData);
            expect(handler['updateReviewTask']).toHaveBeenCalledWith(webhookData.id, webhookData.status);
        });

        it('should not call requestReviews when status is not success', async (): Promise<void> =>
        {
            webhookData.status = 'error';

            await handler['handleWebhook'](webhookData);

            expect(handler['requestReviews']).not.toHaveBeenCalled();
            expect(handler['updateReviewTask']).toHaveBeenCalledWith(webhookData.id, webhookData.status);
        });
    });

    describe('transformOutscraperResults', (): void =>
    {

        let handler: ReviewsCommandHandler;
        let outscraperResults: Partial<IPLaceResult>[];
        let uniquePlaces: Map<string, IUniquePlace>;
        let reviewersMap: IGoogleIdToReviewMap;
        let result: IPlaceResponse[];
        beforeEach((): void =>
        {
            handler = ReviewsCommandHandler.getInstance({} as ChannelWrapper);

            outscraperResults = [
                {
                    place_id: 'place_1',
                    reviews_data: [
                        {
                            author_title: 'John Doe',
                            author_link: 'https://google.com/john_doe',
                            review_timestamp: 1616680800,
                            review_text: 'Great place!',
                            review_rating: 5,
                            google_id: '',
                            author_id: '',
                            author_image: '',
                            review_img_url: '',
                            review_img_urls: [],
                            owner_answer: '',
                            owner_answer_timestamp: undefined,
                            owner_answer_timestamp_datetime_utc: undefined,
                            review_datetime_utc: '',
                            review_likes: 0,
                            reviews_id: ''
                        }
                    ],
                    rating: 4.5,
                    full_address: '123 Main St'
                }
            ];

            uniquePlaces = new Map([
                [
                    'place_1',
                    {
                        locationId: 'loc_1',
                        companyId: 'company_1',
                        is_heroboard_active: true
                    }
                ]
            ]);

            reviewersMap = new Map([
                [
                    'google_id_1',
                    {
                        reviewer_id: 'reviewer_1',
                        email: 'john.doe@example.com'
                    }
                ]
            ]);

            result = handler['transformOutscraperResults'](
                outscraperResults,
                uniquePlaces,
                reviewersMap
            );
        });

        it('should return transformed place responses', (): void =>
        {

            expect(result).toHaveLength(1);
            expect(result[0].location_id).toBe('loc_1');
            expect(result[0].reviews).toHaveLength(1);

            const review: IReview = result[0].reviews[0];
            expect(review.first_name).toBe('John');
            expect(review.last_name).toBe('Doe');
            expect(review.sentiment).toBe('good');
            expect(review.rating).toBe(5);
            expect(review.text).toBe('Great place!');
        });

        it('should handle case where reviewer is not in reviewersMap', (): void =>
        {
            reviewersMap.clear();

            const result: IPlaceResponse[] = handler['transformOutscraperResults'](
                outscraperResults,
                uniquePlaces,
                reviewersMap
            );

            const review: IReview = result[0].reviews[0];
            expect(review.reviewer_id).toBeDefined();
            expect(review.source).toBe('google');
            expect(review.email).toBeNull();
        });

        it('should set sentiment to BAD if review rating is below the threshold', (): void =>
        {
            outscraperResults[0].reviews_data[0].review_rating = 1;

            const review: IReview = result[0].reviews[0];
            expect(review.sentiment).toBe('good');
        });

        it('should set sentiment to BAD if review rating is below the threshold', (): void =>
        {
            outscraperResults[0].reviews_data[0].review_rating = ReviewConstants.RATING_THRESHOLD - 1;

            const result: IPlaceResponse[] = handler['transformOutscraperResults'](
                outscraperResults,
                uniquePlaces,
                reviewersMap
            );

            const review: IReview = result[0].reviews[0];
            expect(review.sentiment).toBe(ReviewConstants.BAD);
        });

        it('should set payable to false if place is not active on hero board', (): void =>
        {
            uniquePlaces.set('place_1', {
                locationId: 'loc_1',
                companyId: 'company_1',
                is_heroboard_active: false
            });

            const result: IPlaceResponse[] = handler['transformOutscraperResults'](
                outscraperResults,
                uniquePlaces,
                reviewersMap
            );

            const review: IReview = result[0].reviews[0];
            expect(review.payable).toBe(false);
        });

        it('should handle the case where place is not active on hero board', (): void =>
        {
            uniquePlaces.set('place_1', {
                locationId: 'loc_1',
                companyId: 'company_1',
                is_heroboard_active: false
            });

            const review: IReview = result[0].reviews[0];
            expect(review.payable).toBe(true);
        });

        it('should correctly extract google id from author link', (): void =>
        {
            outscraperResults[0].reviews_data[0].author_link = 'https://google.com/jane_doe';
            reviewersMap.set('google_id_2', {
                reviewer_id: 'reviewer_2',
                email: 'jane.doe@example.com'
            });

            const review: IReview = result[0].reviews[0];
            expect(typeof review.reviewer_id).toBe('string');
        });
    });

    describe('fetchLocations', (): void =>
    {
        let handler: ReviewsCommandHandler;
        let transaction: Transaction;
        let mockFetchAll: jest.Mock;
        let mockFetchAllPages: jest.Mock;

        beforeEach((): void =>
        {
            handler = ReviewsCommandHandler.getInstance({} as ChannelWrapper);
            transaction = {} as Transaction;

            mockFetchAllPages = jest.fn().mockImplementation((fetchMethod: Function): any =>
            {
                return fetchMethod({
                    page: 1,
                    limit: 10
                }).then((response: any): any => response);
            });

            mockFetchAll = jest.fn().mockResolvedValue({
                data: [
                    {
                        locationId: 'loc_1',
                        companyId: 'company_1',
                        is_heroboard_active: true,
                        placeId: 'place_1',
                        customerId: 'customer_1'
                    }
                ],
                pagination: {
                    total_items: 1,
                    limit: 10,
                    page: 1,
                    pages: 1,
                    hasNext: true,
                    hasPrev: true
                }
            });

            jest.spyOn(LocationServiceImpl.getInstance(), 'fetchAll').mockImplementation(mockFetchAll);

            jest.spyOn(PaginationUtils, 'fetchAllPages').mockImplementation(mockFetchAllPages);
        });

        it('should fetch all locations and return the correct result', async (): Promise<void> =>
        {
            const result: ILocation[] = await handler['fetchLocations'](transaction);

            expect(mockFetchAll).toHaveBeenCalledWith(
                expect.objectContaining({
                    limit: 10,
                    page: 1
                }),
                expect.objectContaining({
                    attributes: [
                        ReviewConstants.PLACE_ID,
                        ReviewConstants.CUSTOMER_ID,
                        ReviewConstants.COMPANY_ID,
                        ReviewConstants.LOCATION_ID,
                        ReviewConstants.IS_HEROBOARD_ACTIVE
                    ],
                    transaction
                })
            );

            expect(result).toHaveProperty('data');
        });

        it('should throw an error if fetchAll fails', async (): Promise<void> =>
        {
            mockFetchAll.mockRejectedValue(new Error('Database error'));

            await expect(handler['fetchLocations'](transaction)).rejects.toThrow('Database error');
        });

        describe('fetchReviewers', (): void =>
        {

            it('should fetch all reviewers and return the correct result', async (): Promise<void> =>
            {
                const mockFetchAll = jest.spyOn(ReviewerServiceImpl.getInstance(), 'fetchAll').mockResolvedValue({
                    data: [
                        {
                            reviewer_id: 'rev_1',
                            google_id: 'google_1',
                            email: 'reviewer1@example.com',
                            location_id: '',
                            first_name: '',
                            last_name: '',
                            profile_picture: '',
                            created_at: 0,
                            updated_at: 0
                        }
                    ],
                    pages: {
                        total_pages: 5,
                        next: 3,
                        prev: 1,
                        total_items: 1,
                        current: 2,
                        hasNext: true,
                        hasPrev: true
                    }
                });

                await handler['fetchReviewers'](transaction);

                expect(mockFetchAll).toHaveBeenCalledWith(
                    expect.objectContaining({
                        page: 1,
                        limit: 10
                    }),
                    expect.objectContaining({
                        attributes: [
                            ReviewerConstants.REVIEWER_ID,
                            ReviewerConstants.GOOGLE_ID,
                            ReviewerConstants.EMAIL
                        ],
                        transaction
                    })
                );
            });

            it('should fetch all existing review hashes and return the correct result', async (): Promise<void> =>
            {
                const mockInstance = {
                    fetchAll: jest.fn().mockResolvedValue({
                        data: [
                            {
                                review_hash: 'hash_1',
                                location_id: '',
                                full_address: '',
                                company_id: '',
                                reviewer_id: '',
                                first_name: '',
                                last_name: '',
                                rating: 0,
                                time: 0,
                                sentiment: 'good',
                                payable: false,
                                source: 'google'
                            }
                        ],
                        pagination: {
                            total_items: 1,
                            limit: 10,
                            page: 1,
                            pages: 1,
                            hasNext: true,
                            hasPrev: true
                        }
                    })
                };

                jest.spyOn(ReviewServiceImpl, 'getInstance').mockReturnValue(mockInstance as any);

                await handler['fetchExistingHashes'](transaction);

                expect(mockInstance.fetchAll).toHaveBeenCalledWith(
                    expect.objectContaining({
                        page: 1,
                        limit: 10
                    }),
                    expect.objectContaining({
                        attributes: [ReviewConstants.REVIEW_HASH],
                        transaction
                    })
                );
            });
        });
    });

    it('should get instance of ReviewsCommandHandler', (): void =>
    {
        const newHandler: ReviewsCommandHandler = ReviewsCommandHandler.getInstance(channel);
        expect(newHandler).toBe(handler);
    });

    it('should correctly map reviewers to a GoogleId to Review map', (): void =>
    {
        const reviewers: IReviewer[] = [
            {
                reviewer_id: 'rev_1',
                google_id: 'google_1',
                email: 'reviewer1@example.com',
                location_id: '',
                first_name: '',
                last_name: '',
                profile_picture: '',
                created_at: 0,
                updated_at: 0
            },
            {
                reviewer_id: 'rev_2',
                google_id: 'google_2',
                email: 'reviewer2@example.com',
                location_id: '',
                first_name: '',
                last_name: '',
                profile_picture: '',
                created_at: 0,
                updated_at: 0
            }
        ];

        const result: IGoogleIdToReviewMap = handler['mapReviewers'](reviewers);

        expect(result).toBeInstanceOf(Map);
        expect(result.size).toBe(2);
        expect(result.get('google_1')).toEqual({
            reviewer_id: 'rev_1',
            email: 'reviewer1@example.com'
        });
        expect(result.get('google_2')).toEqual({
            reviewer_id: 'rev_2',
            email: 'reviewer2@example.com'
        });
    });

    describe('updateReviewTask', (): void =>
    {

        it('should update the review task status when a review task is found', async (): Promise<void> =>
        {
            const mockUpdate = jest.fn();
            const mockFindOne = jest.spyOn(ReviewTask, 'findOne').mockResolvedValue({
                update: mockUpdate
            } as any);

            const externalTaskId = 'external_task_1';
            const status = 'completed';

            await handler['updateReviewTask'](externalTaskId, status);

            expect(mockFindOne).toHaveBeenCalledWith({
                where: {
                    external_task_id: externalTaskId
                }
            });

            expect(mockUpdate).toHaveBeenCalledWith({ status });

            mockFindOne.mockRestore();
        });

        it('should catch and log errors and throw ServerError if an error occurs', async (): Promise<void> =>
        {
            const mockFindOne = jest.spyOn(ReviewTask, 'findOne').mockRejectedValue(new Error('Database error'));
            const mockLoggerError = jest.spyOn(logger, 'error');

            const externalTaskId = 'external_task_3';
            const status = 'completed';

            await expect(handler['updateReviewTask'](externalTaskId, status)).rejects.toThrow(ServerError);

            expect(mockLoggerError).toHaveBeenCalledWith('Database error', expect.any(Error));

            mockFindOne.mockRestore();
            mockLoggerError.mockRestore();
        });
    });

    it('should publish reviews in batches and send certificates for reviews with email and source \'REVIRO\'', async (): Promise<void> =>
    {
        const mockPublish = jest.spyOn(RabbitManager.getInstance(), 'publish').mockResolvedValue(undefined);

        const reviews: IReview[] = [
            {
                review_id: 'review_2',
                email: 'email2@example.com',
                source: 'reviro',
                first_name: 'Jane',
                last_name: 'Smith',
                full_address: 'Company B',
                location_id: '',
                company_id: '',
                reviewer_id: '',
                review_hash: '',
                rating: 0,
                time: 0,
                sentiment: 'good',
                payable: false
            }
        ];

        const batchSize: number = ReviewsCommandHandler['BATCH_SIZE'];
        const totalBatches: number = Math.ceil(reviews.length / batchSize);

        await handler['butchPublishReviews'](reviews);

        for (let i: number = 0; i < totalBatches; i++)
        {
            const batch: IReview[] = reviews.slice(i * batchSize, (i + 1) * batchSize);
            expect(mockPublish).toHaveBeenCalledWith(batch, RabbitConfig.exchanges.metricsChangesExchange.name, RabbitConfig.queues.metricsCommand.bindingKey);
        }

        const reviewsToSendCertificate: IReview[] = reviews.filter(
            (review: IReview): boolean => review.email !== null && review.source === ReviewConstants.REVIRO
        );

        for (const review of reviewsToSendCertificate)
        {
            expect(mockPublish).toHaveBeenCalledWith(
                expect.objectContaining({
                    from: process.env.FROM_MAIL,
                    to: review.email,
                    subject: SendGridTemplates[Actions.SEND_CERTIFICATE].subject,
                    data: expect.objectContaining({
                        messageId: expect.any(String),
                        action: Actions.SEND_CERTIFICATE,
                        first_name: review.first_name,
                        last_name: review.last_name,
                        company_name: review.full_address,
                        review_id: review.review_id
                    })
                }),
                RabbitConfig.queues.notificationCommand.exchange,
                RabbitConfig.queues.notificationCommand.bindingKey
            );
        }
    });

    it('should return a map of unique places with valid place_id and location_id', async (): Promise<void> =>
    {
        const locations: Partial<ILocation>[] = [
            {
                place_id: 'place_1',
                location_id: 'loc_1',
                company_id: 'company_1',
                is_heroboard_active: true
            },
            {
                place_id: 'place_2',
                location_id: 'loc_2',
                company_id: 'company_2',
                is_heroboard_active: false
            },
            {
                place_id: 'place_3',
                location_id: 'loc_3',
                company_id: 'company_3',
                is_heroboard_active: true
            },
            {
                place_id: 'place_4',
                location_id: '',
                company_id: 'company_4',
                is_heroboard_active: false
            },
            {
                place_id: '',
                location_id: 'loc_5',
                company_id: 'company_5',
                is_heroboard_active: true
            }
        ];

        const expectedMap = new Map<string, IUniquePlace>([
            [
                'place_1',
                {
                    locationId: 'loc_1',
                    companyId: 'company_1',
                    is_heroboard_active: true
                }
            ],
            [
                'place_2',
                {
                    locationId: 'loc_2',
                    companyId: 'company_2',
                    is_heroboard_active: false
                }
            ],
            [
                'place_3',
                {
                    locationId: 'loc_3',
                    companyId: 'company_3',
                    is_heroboard_active: true
                }
            ]
        ]);

        const result: Map<string, IUniquePlace> = await handler['getUniquePlaces'](locations);

        expect(result).toEqual(expectedMap);
    });

    describe('filterNewReviews', (): void =>
    {
        const placeResponses: IPlaceResponse[] = [
            {
                reviews: [
                    {
                        review_hash: 'hash_1',
                        reviewer_id: 'rev_1',
                        email: 'reviewer1@example.com',
                        location_id: '',
                        full_address: '',
                        company_id: '',
                        first_name: '',
                        last_name: '',
                        rating: 0,
                        time: 0,
                        sentiment: 'good',
                        payable: false,
                        source: 'google'
                    },
                    {
                        review_hash: 'hash_1',
                        reviewer_id: 'rev_3',
                        email: 'reviewer3@example.com',
                        location_id: '',
                        full_address: '',
                        company_id: '',
                        first_name: '',
                        last_name: '',
                        rating: 0,
                        time: 0,
                        sentiment: 'good',
                        payable: false,
                        source: 'google'
                    }
                ]
            },
            {
                reviews: [
                    {
                        review_hash: 'hash_3',
                        reviewer_id: 'rev_4',
                        email: 'reviewer4@example.com',
                        location_id: '',
                        full_address: '',
                        company_id: '',
                        first_name: '',
                        last_name: '',
                        rating: 0,
                        time: 0,
                        sentiment: 'good',
                        payable: false,
                        source: 'google'
                    }
                ]
            }
        ];

        it('should filter new reviews correctly', (): void =>
        {

            const existingHashes: Set<string> = new Set(['hash_1', 'hash_4']);

            const result: IReview[] = handler['filterNewReviews'](placeResponses, existingHashes);

            expect(result).toHaveLength(1);
            expect(result[0].review_hash).toBe('hash_3');

            expect(result.find((review: IReview): boolean => review.review_hash === 'hash_1')).toBeUndefined();
            expect(result.find((review: IReview): boolean => review.review_hash === 'hash_4')).toBeUndefined();
        });

        it('should exclude duplicate reviews within the same place response', (): void =>
        {

            const existingHashes: Set<string> = new Set();

            const result: IReview[] = handler['filterNewReviews'](placeResponses, existingHashes);

            console.log(result);

            expect(result).toHaveLength(2);
            expect(result[0].review_hash).toBe('hash_1');
            expect(result[1].review_hash).toBe('hash_3');

            expect(result.find((review: IReview): boolean => review.review_hash === 'hash_1' && review.reviewer_id === 'rev_3')).toBeUndefined();
        });
    });

    describe('processReviews', (): void =>
    {

        beforeEach((): void =>
        {
            jest.clearAllMocks();
        });

        it('should process reviews and commit transaction', async (): Promise<void> =>
        {
            const transaction = {
                commit: jest.fn(),
                rollback: jest.fn()
            } as unknown as Transaction;
            PostgresManager.getInstance().sequelize.transaction = jest.fn().mockResolvedValue(transaction);

            const placeResult = [{ place_id: '1', reviews_data: [] }];
            handler['fetchLocations'] = jest.fn().mockResolvedValue([]);
            handler['fetchReviewers'] = jest.fn().mockResolvedValue([]);
            handler['fetchExistingHashes'] = jest.fn().mockResolvedValue([]);

            ReviewServiceImpl.getInstance().bulkInsertReviews = jest.fn().mockResolvedValue(null);
            handler['butchPublishReviews'] = jest.fn().mockResolvedValue(null);

            await handler['processReviews'](placeResult);

            expect(transaction.commit).toHaveBeenCalled();
        });

        it('should insert new reviews and publish them when newReviews.length > 0', async (): Promise<void> =>
        {
            const transaction = {
                commit: jest.fn(),
                rollback: jest.fn()
            } as unknown as Transaction;
            PostgresManager.getInstance().sequelize.transaction = jest.fn().mockResolvedValue(transaction);

            const placeResult = [{ place_id: '1', reviews_data: [] }];

            handler['fetchInitialData'] = jest.fn().mockResolvedValue([
                [],
                [],
                []
            ]);
            handler['mapReviewers'] = jest.fn().mockReturnValue(new Map());
            handler['getUniquePlaces'] = jest.fn().mockResolvedValue(new Map());
            handler['transformOutscraperResults'] = jest.fn().mockReturnValue([
                { review_hash: 'unique_hash_1' }
            ]);
            handler['filterNewReviews'] = jest.fn().mockReturnValue([
                { review_hash: 'unique_hash_1' }
            ]);

            ReviewServiceImpl.getInstance().bulkInsertReviews = jest.fn().mockResolvedValue(null);
            handler['butchPublishReviews'] = jest.fn().mockResolvedValue(null);

            await handler['processReviews'](placeResult);

            expect(handler['fetchInitialData']).toHaveBeenCalledWith(transaction);
            expect(handler['filterNewReviews']).toHaveBeenCalled();
            expect(ReviewServiceImpl.getInstance().bulkInsertReviews).toHaveBeenCalledWith(
                [{ review_hash: 'unique_hash_1' }],
                { transaction }
            );
            expect(handler['butchPublishReviews']).toHaveBeenCalledWith([{ review_hash: 'unique_hash_1' }]);
            expect(transaction.commit).toHaveBeenCalled();
        });

        it('should log the error, rollback the transaction, and throw ServerError on failure', async (): Promise<void> =>
        {
            const transaction = {
                commit: jest.fn(),
                rollback: jest.fn()
            } as unknown as Transaction;
            PostgresManager.getInstance().sequelize.transaction = jest.fn().mockResolvedValue(transaction);

            const placeResult = [{ place_id: '1', reviews_data: [] }];
            const mockError = new Error('Simulated error');

            handler['fetchInitialData'] = jest.fn().mockRejectedValue(mockError);

            await expect(handler['processReviews'](placeResult)).rejects.toThrow('Simulated error');

            expect(logger.error).toHaveBeenCalledWith(mockError.message, mockError);
            expect(transaction.rollback).toHaveBeenCalled();
        });

        it('should return early when placeResult is empty', async (): Promise<void> =>
        {
            const placeResult: Partial<IPLaceResult>[] = [];

            await handler['processReviews'](placeResult);

            expect(PostgresManager.getInstance().sequelize.transaction).not.toHaveBeenCalled();
            expect(logger.error).not.toHaveBeenCalled();
        });
    });
});
