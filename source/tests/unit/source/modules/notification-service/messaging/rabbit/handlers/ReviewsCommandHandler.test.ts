import { ReviewsCommandHandler } from "@modules/notification-service/messaging/rabbit/handlers/ReviewsCommandHandler";
import { ChannelWrapper } from "amqp-connection-manager";
import { Message } from "amqplib";
import { AxiosManager } from "@config/axios/AxiosManager";
import { PostgresManager } from "@config/db/PostgresManager";
import { WebhookDataValidator } from "@modules/review-service/services/validator/WebhookDataValidator";
import { ReviewServiceImpl } from "@modules/review-service/services/impl/ReviewServiceImpl";
import { createLogger } from "@utils/logger/Log";
import { Transaction } from "sequelize";

jest.mock("@config/axios/AxiosManager", () => {
    return {
        AxiosManager: {
            getInstance: jest.fn().mockReturnValue({
                axiosClient: {
                    get: jest.fn() as jest.Mock<Promise<any>, [string, any?]>,
                },
            }),
        },
    };
});


jest.mock("@config/db/PostgresManager", () =>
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
jest.mock("@modules/review-service/services/validator/WebhookDataValidator");
jest.mock("@modules/review-service/services/impl/ReviewServiceImpl", () => {
    return {
        ReviewServiceImpl: {
            getInstance: jest.fn().mockReturnValue({
                bulkInsertReviews: jest.fn().mockResolvedValue(null),
            }),
        },
    };
});
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

const logger = createLogger(module);

describe("ReviewsCommandHandler", ():void => {
    let channel: jest.Mocked<ChannelWrapper>;
    let handler: ReviewsCommandHandler;
    let mockMessage: Message;

    beforeEach(():void => {
        channel = {
            ack: jest.fn(),
            nack: jest.fn()
        } as any;
        mockMessage = { content: Buffer.from('{}') } as unknown as Message;
        handler = ReviewsCommandHandler.getInstance(channel);
    });

    afterEach((): void =>
    {
        ReviewsCommandHandler["instance"] = null;
    });

    it("should handle message when data is invalid", async ():Promise<void> => {
        WebhookDataValidator.validateWebhookResponse = jest.fn().mockReturnValue({
            error: { message: "Invalid data" },
            value: {}
        });

        await handler.handle(mockMessage);

        expect(channel.ack).toHaveBeenCalled();
    });

    it("should handle message when data is valid", async ():Promise<void> => {
        const validData = { id: "1", status: "success" };
        WebhookDataValidator.validateWebhookResponse = jest.fn().mockReturnValue({
            error: null,
            value: validData
        });
        handler["handleWebhook"] = jest.fn();

        await handler.handle(mockMessage);

        expect(handler["handleWebhook"]).toHaveBeenCalledWith(validData);
        expect(channel.ack).toHaveBeenCalled();
    });

    it("should ack message on validation error", async ():Promise<void> => {
        const invalidData = { status: "error" };
        WebhookDataValidator.validateWebhookResponse = jest.fn().mockReturnValue({
            error: { message: "Validation failed" },
            value: invalidData
        });

        await handler.handle(mockMessage);

        expect(channel.ack).toHaveBeenCalled();
    });

    it("should handle requestReviews failure", async ():Promise<void> => {
        const error = new Error("Network error");

        (AxiosManager.getInstance().axiosClient.get as jest.Mock).mockRejectedValue(error);

        await expect(handler["requestReviews"]({ id: "1", status: "success" } as any))
            .rejects
            .toThrow(Error);

        expect(logger.error).toHaveBeenCalledWith("Failed to fetch reviews: Network error");
    });

    it("should process reviews and commit transaction", async ():Promise<void> => {
        const transaction = { commit: jest.fn(), rollback: jest.fn() } as unknown as Transaction;
        PostgresManager.getInstance().sequelize.transaction = jest.fn().mockResolvedValue(transaction);

        const placeResult = [{ place_id: "1", reviews_data: [] }];
        handler["fetchLocations"] = jest.fn().mockResolvedValue([]);
        handler["fetchReviewers"] = jest.fn().mockResolvedValue([]);
        handler["fetchExistingHashes"] = jest.fn().mockResolvedValue([]);

        ReviewServiceImpl.getInstance().bulkInsertReviews = jest.fn().mockResolvedValue(null);
        handler["butchPublishReviews"] = jest.fn().mockResolvedValue(null);

        await handler["processReviews"](placeResult);

        expect(transaction.commit).toHaveBeenCalled();
    });

    it("should get instance of ReviewsCommandHandler", ():void => {
        const newHandler:ReviewsCommandHandler = ReviewsCommandHandler.getInstance(channel);
        expect(newHandler).toBe(handler);
    });
});
