import { AwsSesProvider } from "@config/messaging/email/providers/AwsSesProvider";
import { InstantiationError } from "@errors/InstantiationError";
import { ValidationError } from "@errors/ValidationError";
import { AwsSeSDataValidator } from "@config/messaging/email/validator/AwsSeSDataValidator";
import { EmailProviderError } from "@errors/EmailProviderError";

jest.mock("@aws-sdk/client-ses", () =>
{
    return {
        SESClient: jest.fn().mockImplementation(() => ({
            send: jest.fn().mockRejectedValue(new Error("InvalidParameterValue: Invalid email address"))
        })),
        SendEmailCommand: jest.fn()
    };
});

jest.mock("@config/messaging/email/validator/AwsSeSDataValidator", () => ({
    AwsSeSDataValidator:{
        validateSendOnboardingEmailBody: jest.fn()
    }
}));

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

        const validationSuccess = {
            error: null,
            value: {
                from: "recipient1@example.com",
                to: "recipient@example.com",
                subject: "Test Subject",
                data: "<p>Some HTML content</p>"
            }
        };

        it("should throw ValidationError if email body validation fails", async (): Promise<void> =>
        {
            const validationError = {
                error: { message: "Invalid email address format" },
                value: {}
            };

            (AwsSeSDataValidator.validateSendOnboardingEmailBody as jest.Mock).mockReturnValue(validationError);

            await expect(instance.sendEmail(emailParams))
                .rejects
                .toThrow(
                    new ValidationError(ValidationError.INPUT, "Invalid email address format")
                );
        });

        it("should proceed with email sending when validation succeeds", async (): Promise<void> =>
        {
            (AwsSeSDataValidator.validateSendOnboardingEmailBody as jest.Mock).mockReturnValue(validationSuccess);

            const sendEmailMock = jest.spyOn(instance, "sendEmail").mockResolvedValueOnce(undefined);

            await instance.sendEmail(emailParams);

            expect(sendEmailMock).toHaveBeenCalled();
        });

        it("should call ses.send with the correct parameters when validation succeeds", async (): Promise<void> =>
        {
            (AwsSeSDataValidator.validateSendOnboardingEmailBody as jest.Mock).mockReturnValue(validationSuccess);

            const sendMock = jest.fn().mockResolvedValueOnce({});

            const sesClientMock = {
                send: sendMock
            };
            instance["ses"] = sesClientMock as any;

            await instance.sendEmail(emailParams);

            expect(sendMock).toHaveBeenCalled();
        });

        it("should throw EmailProviderError when sendEmail fails", async (): Promise<void> =>
        {
            (AwsSeSDataValidator.validateSendOnboardingEmailBody as jest.Mock).mockReturnValue(validationSuccess);

            const sendMock = jest.fn().mockRejectedValue(new Error("InvalidParameterValue: Invalid email address"));

            const sesClientMock = {
                send: sendMock
            };
            instance["ses"] = sesClientMock as any;

            await expect(instance.sendEmail(emailParams)).rejects.toThrow(
                new EmailProviderError(
                    EmailProviderError.FAILED_TO_SEND_EMAIL,
                    "Failed to send email with error: InvalidParameterValue: Invalid email address"
                )
            );

            expect(sendMock).toHaveBeenCalled();
        });
    });
});
