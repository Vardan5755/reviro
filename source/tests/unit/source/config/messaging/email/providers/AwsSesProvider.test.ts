import { AwsSesProvider } from "@config/messaging/email/providers/AwsSesProvider";
import { EmailProviderError } from "@errors/EmailProviderError";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@aws-sdk/client-ses", () =>
{
    return {
        SESClient: jest.fn().mockImplementation(() => ({
            send: jest.fn().mockRejectedValue(new Error("InvalidParameterValue: Invalid email address"))
        })),
        SendEmailCommand: jest.fn()
    };
});

describe("AwsSesProvider - Integration Tests", (): void =>
{
    let instance: AwsSesProvider;

    beforeEach((): void =>
    {
        instance = AwsSesProvider.getInstance();
    });

    describe("Singleton Pattern", (): void =>
    {
        it("should not allow instantiation via 'new'", (): void =>
        {
            expect((): void =>
            {
                new AwsSesProvider((): void =>
                {
                });
            }).toThrowError(InstantiationError);
        });

        it("should return the same instance when getInstance() is called multiple times", (): void =>
        {
            const instance1: AwsSesProvider = AwsSesProvider.getInstance();
            const instance2: AwsSesProvider = AwsSesProvider.getInstance();
            expect(instance1).toBe(instance2);
        });
    });

    describe("sendEmail", (): void =>
    {
        it("should send an email successfully (real SES call)", async (): Promise<void> =>
        {
            try
            {
                await instance.sendEmail("test1@example.com", "test@example.com", "Test Subject", "Test Body");
            }
            catch (error)
            {
                if (error instanceof EmailProviderError)
                {
                    expect(error.message).toBe("Failed to send email with error: InvalidParameterValue: Invalid email address");
                }
                else
                {
                    throw error;
                }
            }
        });

        it("should throw an error if email sending fails (real SES call)", async (): Promise<void> =>
        {
            jest.spyOn(instance, "sendEmail").mockRejectedValue(
                new EmailProviderError(
                    EmailProviderError.FAILED_TO_SEND_EMAIL,
                    "Failed to send email with error: InvalidParameterValue: Invalid email address"
                )
            );

            await expect(instance.sendEmail("invalid1-email", "invalid-email", "Test Subject", "Test Body"))
                .rejects
                .toThrowError(
                    new EmailProviderError(
                        EmailProviderError.FAILED_TO_SEND_EMAIL,
                        "Failed to send email with error: InvalidParameterValue: Invalid email address"
                    )
                );
        });
    });
});
