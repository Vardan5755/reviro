import {SendGridProvider} from "@config/messaging/email/providers/SendGridProvider";
import {SendgridDataValidator} from "@config/messaging/email/validator/SendgridDataValidator";
import {EmailProviderError} from "@errors/EmailProviderError";
import {InstantiationError} from "@errors/InstantiationError";
import {ValidationError} from "@errors/ValidationError";
import {Actions} from "@modules/notification-service/messaging/rabbit/io/Actions";
import {ReviewServiceImpl} from "@modules/review-service/services/impl/ReviewServiceImpl";
import SendgridClient, {MailDataRequired} from "@sendgrid/mail";
import {createLogger} from "@utils/logger/Log";
import {PdfUtils} from "@utils/pdf/PdfUtils";
import {HandlebarsUtils} from "@utils/rendering/HandlebarsUtils";
import dotenv from "dotenv";
import fsExtra from "fs-extra";
import pino from "pino";
import {StringFormatter} from "@utils/formatter/string/StringFormatter";

const logger: pino.Logger = createLogger(module);

jest.mock("dotenv", () => ({
    config: jest.fn()
}));

jest.mock("@sendgrid/mail", () => ({
    setApiKey: jest.fn(),
    send: jest.fn()
}));

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn()
    })
}));

describe("SendGridProvider", (): void => {
    beforeEach((): void => {
        dotenv.config();
    });

    describe("Singleton Pattern", (): void => {
        it("should throw an error if instantiated directly", (): void => {
            expect((): SendGridProvider => new SendGridProvider((): void => {
            }))
                .toThrow(InstantiationError);

            expect((): SendGridProvider => new SendGridProvider((): void => {
            }))
                .toThrow("Error: Instantiation failed: Use SendGridProvider.getInstance() instead of new.");
        });

        it("should return the same instance on multiple calls to getInstance()", (): void => {
            const instance1: SendGridProvider = SendGridProvider.getInstance();
            const instance2: SendGridProvider = SendGridProvider.getInstance();
            expect(instance1).toBe(instance2);
        });
    });

    describe("handleSendOrderFilesEmail coverage", (): void => {
        const provider: SendGridProvider = SendGridProvider.getInstance();

        beforeEach((): void => {
            jest.spyOn(SendgridDataValidator, "validateSendOrderFilesEmailBody").mockReturnValue({
                error: null,
                value: {
                    files_path: "/tmp/test.zip",
                    file_name: "test.zip"
                }
            });

            jest.spyOn(fsExtra as any, "readFile").mockResolvedValue(Buffer.from("zipcontent"));

            jest.spyOn(StringFormatter, "toBase64").mockReturnValue("base64encodedstring");

            jest.spyOn(SendgridClient, "send").mockResolvedValue([
                {
                    statusCode: 202,
                    body: {message: "Success"},
                    headers: {"Content-Type": "application/json"}
                },
                {}
            ]);
        });

        it("should attach a base64 encoded file to emailBody when sending order files email", async (): Promise<void> => {
            const emailData = {
                from: "test@example.com",
                to: "recipient@example.com",
                subject: "Order Files",
                data: {
                    action: Actions.SEND_ORDER_FILES_EMAIL,
                    order_id: "order123",
                    recipient_name: "Jane Doe"
                }
            };

            await provider.sendEmail(emailData);

            expect(SendgridClient.send).toHaveBeenCalledWith(
                expect.objectContaining({
                    attachments: [
                        {
                            content: "base64encodedstring",
                            filename: "test.zip",
                            type: "application/zip",
                            disposition: "attachment"
                        }
                    ]
                })
            );
        });

        it("should throw ValidationError if validation fails in handleSendOrderFilesEmail", async (): Promise<void> => {
            jest.spyOn(SendgridDataValidator, "validateSendOrderFilesEmailBody").mockReturnValue({
                error: {
                    message: "Invalid data", name: "ValidationError",
                    isJoi: false,
                    details: [],
                    annotate: function (): string {
                        throw new Error("Function not implemented.");
                    },
                    _original: undefined
                },
                value: undefined
            });

            const emailData = {
                from: "test@example.com",
                to: "recipient@example.com",
                subject: "Order Files",
                data: {
                    action: Actions.SEND_ORDER_FILES_EMAIL,
                    order_id: "order123",
                    recipient_name: "Jane Doe"
                }
            };

            await expect(provider.sendEmail(emailData))
                .rejects.toThrow(new ValidationError(ValidationError.INPUT, "Invalid data"));
        });
    });

    describe("sendEmail Method", (): void => {
        const sendEmailMock = jest.spyOn(SendgridClient, "send");
        const provider: SendGridProvider = SendGridProvider.getInstance();

        it("should send email using SendGrid", async (): Promise<void> => {
            sendEmailMock.mockResolvedValueOnce([
                {
                    statusCode: 202,
                    body: {message: "Success"},
                    headers: {
                        "Content-Type": "application/json"
                    }
                },
                {}
            ]);

            await provider.sendEmail({
                from: "test@example.com",
                to: "recipient@example.com",
                subject: "Test Subject",
                html: "Test Body",
                data: {
                    action: "onboard-customer",
                    access_token: "access_token",
                    customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    first_name: "John",
                    phone_number: "+37499999999",
                    last_name: "Doe",
                    email: "john.doe@example.com",
                    gender: "Male",
                    landline_number: "1234567890",
                    is_editable: true,
                    source_of_client: "Referral"
                }
            });

            expect(sendEmailMock).toHaveBeenCalled();
        });

        it("should log an error and throw an EmailProviderError when SendGrid client fails", async (): Promise<void> => {
            jest.spyOn(SendgridClient, "send").mockRejectedValueOnce({
                response: {
                    body: {
                        errors: [{message: "Invalid API key"}]
                    }
                }
            });

            const emailData = {
                from: "test@example.com",
                to: "recipient@example.com",
                subject: "Test Subject",
                data: {
                    action: Actions.ONBOARD_CUSTOMER,
                    access_token: "someValue",
                    customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    first_name: "John",
                    last_name: "Doe"
                }
            };

            await expect(provider.sendEmail(emailData)).rejects.toThrow(
                new EmailProviderError(
                    EmailProviderError.FAILED_TO_SEND_EMAIL,
                    "Failed to send email with error: Invalid API key"
                )
            );

            expect(logger.error).toHaveBeenCalledWith(
                "Failed to send email with error: Invalid API key"
            );
        });

        it("should handle Actions.SEND_ORDER_FILES_EMAIL and call handleSendOrderFilesEmail", async (): Promise<void> => {
            jest.spyOn(SendgridClient, "send").mockResolvedValueOnce([
                {
                    statusCode: 202,
                    body: {message: "Success"},
                    headers: {"Content-Type": "application/json"}
                },
                {}
            ]);

            const handleSendOrderFilesEmailMock = jest
                .spyOn(SendGridProvider.prototype as any, "handleSendOrderFilesEmail")
                .mockResolvedValueOnce(undefined);

            const emailData = {
                from: "test@example.com",
                to: "recipient@example.com",
                subject: "Order Files",
                data: {
                    action: Actions.SEND_ORDER_FILES_EMAIL,
                    order_id: "order123",
                    recipient_name: "Jane Doe"
                }
            };

            const provider = SendGridProvider.getInstance();
            await provider.sendEmail(emailData);

            expect(handleSendOrderFilesEmailMock).toHaveBeenCalledWith(
                emailData.data,
                expect.objectContaining({
                    from: emailData.from,
                    to: emailData.to,
                    templateId: expect.any(String)
                })
            );
        });

        it("should handle Actions.SEND_CERTIFICATE and call handleSendCertificate", async (): Promise<void> => {
            const handleSendCertificateMock = jest
                .spyOn(SendGridProvider.prototype as any, "handleSendCertificate")
                .mockResolvedValueOnce(undefined);

            const emailData = {
                from: "test@example.com",
                to: "recipient@example.com",
                subject: "Certificate",
                data: {
                    action: Actions.SEND_CERTIFICATE,
                    certificate_id: "12345",
                    recipient_name: "Jane Doe"
                }
            };

            await provider.sendEmail(emailData);

            expect(handleSendCertificateMock).toHaveBeenCalledWith(
                emailData.data,
                {
                    from: "test@example.com",
                    to: "recipient@example.com",
                    templateId: "d-f667c011f7134d09abced8aa043e2f46"
                }
            );
        });

        it("should throw EmailProviderError if SendGrid client fails", async (): Promise<void> => {
            jest.spyOn(SendgridClient, "send").mockRejectedValueOnce(new Error("SendGrid Error"));

            const provider: SendGridProvider = SendGridProvider.getInstance();

            await expect(provider.sendEmail({}))
                .rejects
                .toThrow(new EmailProviderError(
                    EmailProviderError.FAILED_TO_SEND_EMAIL,
                    "\"from\" is required"
                ));

            expect(SendgridClient.send).toHaveBeenCalled();
        });

        it("should throw ValidationError if sendOnboardingEmailBody validation fails", async (): Promise<void> => {
            jest.spyOn(SendgridDataValidator, "validateSendOnboardingEmailBody").mockReturnValue({
                error: {
                    message: "Invalid data for onboarding email",
                    name: "ValidationError",
                    isJoi: false,
                    details: [],
                    annotate: function (): string {
                        throw new Error("Function not implemented.");
                    },
                    _original: undefined
                },
                value: undefined
            });

            const provider: SendGridProvider = SendGridProvider.getInstance();

            const emailData = {
                from: "test@example.com",
                to: "recipient@example.com",
                subject: "Test Subject",
                data: {
                    action: Actions.ONBOARD_CUSTOMER,
                    access_token: "some_token"
                }
            };

            await expect(provider.sendEmail(emailData))
                .rejects
                .toThrow(
                    new ValidationError(ValidationError.INPUT, "Invalid data for onboarding email")
                );
        });

    });

    describe("handleSendCertificate", (): void => {
        const provider: SendGridProvider = SendGridProvider.getInstance();
        const emailBody: MailDataRequired = {
            from: "test@example.com",
            to: "recipient@example.com",
            subject: "Certificate",
            templateId: "template-id",
            dynamicTemplateData: {},
            attachments: []
        };
        const user = {
            first_name: "John",
            last_name: "Doe",
            company_name: "Example Corp",
            review_id: "12345"
        };

        it("should generate a certificate and add it to the email body", async (): Promise<void> => {
            jest.spyOn(SendgridDataValidator, "validateSendCertificateEmailBody").mockReturnValue({
                error: null,
                value: user
            });

            jest.spyOn(HandlebarsUtils, "renderHtml").mockResolvedValue("<html>Certificate</html>");
            jest.spyOn(PdfUtils, "savePdf").mockResolvedValue({
                outputPath: "path/to/pdf",
                staticPath: "path/to/static/certificate.pdf"
            });

            jest.spyOn(fsExtra, "readFile").mockResolvedValueOnce(Buffer.from("PDF data") as never);

            const reviewServiceMock = jest.spyOn(ReviewServiceImpl.getInstance(), "update").mockResolvedValue(undefined);

            await provider["handleSendCertificate"](
                user,
                emailBody
            );

            expect(HandlebarsUtils.renderHtml).toHaveBeenCalled();
            expect(PdfUtils.savePdf).toHaveBeenCalled();
            expect(fsExtra.readFile).toHaveBeenCalledWith("path/to/pdf");
            expect(reviewServiceMock).toHaveBeenCalledWith({
                id: "12345",
                certificate: "path/to/static/certificate.pdf"
            });
            expect(emailBody.attachments).toHaveLength(1);
            expect(emailBody.attachments[0].filename).toBe("certificate.pdf");
        });

        it("should throw an error if HTML rendering fails", async (): Promise<void> => {
            jest.spyOn(SendgridDataValidator, "validateSendCertificateEmailBody").mockReturnValue({
                error: null,
                value: user
            });

            jest.spyOn(HandlebarsUtils, "renderHtml").mockRejectedValue(new Error("HTML rendering failed"));

            await expect(
                provider["handleSendCertificate"](
                    user,
                    emailBody
                )
            ).rejects.toThrow(new Error("HTML rendering failed"));
        });

        it("should throw a ValidationError if validation fails", async (): Promise<void> => {
            jest.spyOn(SendgridDataValidator, "validateSendCertificateEmailBody").mockReturnValue({
                error: {
                    message: "Invalid data",
                    name: "ValidationError",
                    isJoi: false,
                    details: [],
                    annotate: function (): string {
                        throw new Error("Function not implemented.");
                    },
                    _original: undefined
                },
                value: null
            });

            await expect(
                provider["handleSendCertificate"](
                    {first_name: "", last_name: "", company_name: "", review_id: ""},
                    emailBody
                )
            ).rejects.toThrow(new ValidationError(ValidationError.INPUT, "Invalid data"));
        });
    });

    describe("Constructor and Environment Setup", (): void => {
        it("should call SendgridClient.setApiKey with correct API key", (): void => {
            const spySetApiKey = jest.spyOn(SendgridClient, "setApiKey");
            SendGridProvider.getInstance();
            expect(spySetApiKey).toHaveBeenCalledWith(process.env.SENDGRID_API_KEY);
        });
    });
});
