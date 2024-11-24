import { EmailManager } from "@config/messaging/email/EmailManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { EmailService } from "@modules/notification-management-service/messaging/email/EmailService";

jest.mock("@modules/notification-management-service/messaging/email/EmailService", () => ({
    EmailService: {
        getInstance: jest.fn()
    }
}));

describe("EmailManager", (): void =>
{
    let emailManagerInstance: EmailManager;
    let mockedGetInstance: jest.Mock;

    beforeEach((): void =>
    {
        mockedGetInstance = require("@modules/notification-management-service/messaging/email/EmailService").EmailService.getInstance;
        mockedGetInstance.mockClear();
        mockedGetInstance.mockReturnValue({});

        emailManagerInstance = EmailManager.getInstance();
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
        (EmailManager as any).instance = null;
    });

    it("should enforce the singleton pattern by only allowing one instance", (): void =>
    {
        const secondInstance: EmailManager = EmailManager.getInstance();
        expect(secondInstance).toBe(emailManagerInstance);
    });

    it("should throw an error if instantiated directly without the Enforce function", (): void =>
    {
        expect((): EmailManager => new EmailManager((): void =>
        {
        })).toThrow(InstantiationError);
    });

    it("should call EmailService.getInstance correctly", async (): Promise<void> =>
    {
        await emailManagerInstance.connect();
        expect(mockedGetInstance).toHaveBeenCalled();
    });

    it("should throw a ServerError if `emailService` is accessed before initialization", (): void =>
    {
        expect((): EmailService => emailManagerInstance.emailService).toThrow(ServerError);
    });

    it("should return the initialized `_emailService` when `emailService` is called after connect", async (): Promise<void> =>
    {
        await emailManagerInstance.connect();
        expect(emailManagerInstance.emailService).toBeDefined();
    });

    it("should gracefully stop the email manager", async (): Promise<void> =>
    {
        await expect(emailManagerInstance.gracefulStop()).resolves.toBeUndefined();
    });
});
