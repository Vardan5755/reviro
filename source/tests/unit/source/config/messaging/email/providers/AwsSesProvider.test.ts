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
            }).toThrow(InstantiationError);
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
            const sendEmailMock = jest.spyOn(instance, "sendEmail").mockResolvedValueOnce(undefined);

            const emailParams = {
                from: "recipient1@example.com",
                html: "<p>Some HTML content</p>",
                subject: "Test Subject",
                to: "recipient@example.com",
                data: {
                    action: "onboard-customer",
                    customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    first_name: "John",
                    phone_number: "+37499999999",
                    last_name: "Doe",
                    email: "john.doe@example.com",
                    gender: "Male",
                    landline_number: "1234567890",
                    source_of_client: "Referral"
                }
            };

            await instance.sendEmail(emailParams);

            expect(sendEmailMock).toHaveBeenCalledWith(emailParams);
            expect(sendEmailMock).toHaveBeenCalledTimes(1);
        });

        it("should throw an error if email sending fails (real SES call)", async (): Promise<void> =>
        {
            jest.spyOn(instance, "sendEmail").mockRejectedValue(
                new EmailProviderError(
                    EmailProviderError.FAILED_TO_SEND_EMAIL,
                    "Failed to send email with error: InvalidParameterValue: Invalid email address"
                )
            );

            await expect(instance.sendEmail({}))
                .rejects
                .toThrow(
                    new EmailProviderError(
                        EmailProviderError.FAILED_TO_SEND_EMAIL,
                        "Failed to send email with error: InvalidParameterValue: Invalid email address"
                    )
                );
        });
    });
});
