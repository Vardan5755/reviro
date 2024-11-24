import { IEmailProvider } from "@config/messaging/email/io/IEmailProvider";

describe("IEmailProvider", (): void =>
{
    let emailProviderMock: IEmailProvider;

    beforeEach((): void =>
    {
        emailProviderMock = {
            sendEmail: jest.fn() as jest.MockedFunction<
                (to: string, subject: string, body: string) => Promise<void>
            >
        };
    });

    it("should have a sendEmail method", (): void =>
    {
        expect(typeof emailProviderMock.sendEmail).toBe("function");
    });

    it("should call sendEmail with correct parameters", async (): Promise<void> =>
    {
        const from = "test1@example.com";
        const to = "test@example.com";
        const subject = "Test Subject";
        const body = "Test Body";

        (emailProviderMock.sendEmail as jest.Mock).mockResolvedValueOnce(undefined);

        await emailProviderMock.sendEmail(from, to, subject, body);

        expect(emailProviderMock.sendEmail).toHaveBeenCalledWith(from, to, subject, body);
    });

    it("should resolve successfully when sendEmail is called", async (): Promise<void> =>
    {
        const from = "test1@example.com";
        const to = "test@example.com";
        const subject = "Test Subject";
        const body = "Test Body";

        (emailProviderMock.sendEmail as jest.Mock).mockResolvedValueOnce(undefined);

        await expect(emailProviderMock.sendEmail(from, to, subject, body)).resolves.not.toThrow();

        expect(emailProviderMock.sendEmail).toHaveBeenCalledTimes(1);
    });

    it("should handle errors when sendEmail fails", async (): Promise<void> =>
    {
        const from = "test1@example.com";
        const to = "test@example.com";
        const subject = "Test Subject";
        const body = "Test Body";

        (emailProviderMock.sendEmail as jest.Mock).mockRejectedValueOnce(
            new Error("Email sending failed")
        );

        await expect(emailProviderMock.sendEmail(from, to, subject, body)).rejects.toThrow(
            "Email sending failed"
        );

        expect(emailProviderMock.sendEmail).toHaveBeenCalledTimes(1);
    });
});
