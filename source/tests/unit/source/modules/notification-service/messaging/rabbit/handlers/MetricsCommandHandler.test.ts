import { PostgresManager } from "@config/db/PostgresManager";
import {
    MetricsCommandHandler
} from "@modules/notification-service/messaging/rabbit/handlers/MetricsCommandHandler";
import {
    MessageValidator
} from "@modules/notification-service/messaging/rabbit/validator/MessageValidator";
import { IReview } from "@modules/review-service/services/io/IReview";
import { ChannelWrapper } from "amqp-connection-manager";
import { Message } from "amqplib";
import { ValidationResult } from "joi";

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

jest.mock("@modules/notification-service/messaging/rabbit/validator/MessageValidator");
jest.mock("amqp-connection-manager");

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

const message = {
    fields: {
        routingKey: "test",
        deliveryTag: 0,
        redelivered: false,
        exchange: ""
    },
    properties: {
        contentType: undefined,
        contentEncoding: undefined,
        headers: undefined,
        deliveryMode: undefined,
        priority: undefined,
        correlationId: undefined,
        replyTo: undefined,
        expiration: undefined,
        messageId: undefined,
        timestamp: undefined,
        type: undefined,
        userId: undefined,
        appId: undefined,
        clusterId: undefined
    }
};

describe("MetricsCommandHandler", (): void =>
{
    let mockChannel: jest.Mocked<ChannelWrapper>;
    let handler: MetricsCommandHandler;

    beforeEach((): void =>
    {
        mockChannel = {
            ack: jest.fn(),
            nack: jest.fn()
        } as any;

        handler = MetricsCommandHandler.getInstance(mockChannel);
    });

    afterEach((): void =>
    {
        MetricsCommandHandler["instance"] = null;
    });

    describe("handle", (): void =>
    {
        it("should ack the message if the message is falsy", async (): Promise<void> =>
        {
            const mockMessage = null;
            await handler.handle(mockMessage);
            expect(mockChannel.ack).toHaveBeenCalledWith(mockMessage);
            expect(mockChannel.nack).not.toHaveBeenCalled();
        });

        it("should nack the message if validation fails", async (): Promise<void> =>
        {
            const mockValidationError = {
                error: { message: "Invalid data" },
                value: []
            };
            (MessageValidator.validateUpdateMetrics as jest.Mock).mockReturnValue(mockValidationError);

            const mockMessage = {
                content: {
                    toString: jest.fn().mockReturnValue(JSON.stringify([
                        {
                            location_id: "123",
                            sentiment: "GOOD",
                            rating: 5
                        }
                    ]))
                }
            } as any;

            await handler.handle(mockMessage);

            expect(mockChannel.nack).toHaveBeenCalled();
        });

        it("should handle a valid message and commit the transaction", async (): Promise<void> =>
        {
            const mockMessage: Message = {
                content: Buffer.from("{\"location_id\": \"123\", \"company_id\": \"456\", \"review\": \"test\"}"),
                ...message
            };

            const mockValidatedData: ValidationResult = {
                error: null,
                value: [{ location_id: "123", company_id: "456" }]
            };
            const aggregateMetricsMock = jest.spyOn(handler as any, "aggregateMetrics").mockReturnValue(new Map());
            const mergeAndUpsertMetricsMock = jest.spyOn(handler as any, "mergeAndUpsertMetrics").mockResolvedValue(undefined);
            const aggregateCustomerMetricsMock = jest.spyOn(handler as any, "aggregateCustomerMetrics").mockResolvedValue(new Map());

            const mockTransaction = { commit: jest.fn(), rollback: jest.fn() };
            PostgresManager.getInstance().sequelize.transaction = jest.fn().mockResolvedValue(mockTransaction);

            MessageValidator.validateUpdateMetrics = jest.fn().mockReturnValue(mockValidatedData);

            await handler.handle(mockMessage);

            expect(aggregateMetricsMock).toHaveBeenCalledTimes(2);
            expect(mergeAndUpsertMetricsMock).toHaveBeenCalledTimes(3);
            expect(aggregateCustomerMetricsMock).toHaveBeenCalledTimes(1);
            expect(mockTransaction.commit).toHaveBeenCalled();
            expect(mockChannel.ack).toHaveBeenCalled();
        });
    });

    describe("aggregateMetrics", (): void =>
    {
        it("should aggregate metrics by location_id", (): void =>
        {
            const reviews: IReview[] = [
                {
                    location_id: "123",
                    sentiment: "good",
                    rating: 5,
                    payable:false,
                    time: 1638508650000,
                    full_address:"aksdmaskmd",
                    company_id: "",
                    reviewer_id: "",
                    review_hash: "",
                    first_name: "",
                    last_name: "",
                    author_url: "",
                    source: "google"
                },
                {
                    location_id: "123",
                    payable:false,
                    sentiment: "bad",
                    full_address:"aksdmaskmd",
                    rating: 3,
                    time: 1638508650000,
                    company_id: "",
                    reviewer_id: "",
                    review_hash: "",
                    first_name: "",
                    last_name: "",
                    author_url: "",
                    source: "google"
                }
            ];

            const result = handler["aggregateMetrics"](reviews, "location_id");
            expect(result.get("123")).toEqual(expect.objectContaining({
                chart_data: expect.arrayContaining([
                    expect.objectContaining({
                        bad: 1,
                        good: 1
                    })
                ]),
                rating_sum: 8,
                total_bad: 1,
                total_good: 1,
                total_reviews: 2
            }));
        });
    });

    describe("getInstance", (): void =>
    {
        it("should return the singleton instance", (): void =>
        {
            const instance1: MetricsCommandHandler = MetricsCommandHandler.getInstance(mockChannel);
            const instance2: MetricsCommandHandler = MetricsCommandHandler.getInstance(mockChannel);
            expect(instance1).toBe(instance2);
        });
    });
});
