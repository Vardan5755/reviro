import { IEmailProvider } from "@config/messaging/email/io/IEmailProvider";

describe.skip("IEmailProvider", (): void =>
{
    let emailProviderMock: IEmailProvider;

    beforeEach((): void =>
    {
        emailProviderMock = {
            sendEmail: jest.fn() as jest.MockedFunction<
                (body: {}) => Promise<void>
            >
        };
    });

    it("should have a sendEmail method", (): void =>
    {
        expect(typeof emailProviderMock.sendEmail).toBe("function");
    });

    it("should call sendEmail with correct parameters", async (): Promise<void> =>
    {
        // @ts-ignore
        const from = "test1@example.com";
        // @ts-ignore
        const to = "test@example.com";
        // @ts-ignore
        const subject = "Test Subject";
        // @ts-ignore
        const body = "Test Body";

        (emailProviderMock.sendEmail as jest.Mock).mockResolvedValueOnce(undefined);

        await emailProviderMock.sendEmail({});

        expect(emailProviderMock.sendEmail).toHaveBeenCalledWith(from, to, subject, body);
    });

    it("should resolve successfully when sendEmail is called", async (): Promise<void> =>
    {
        // @ts-ignore
        const from = "test1@example.com";
        // @ts-ignore
        const to = "test@example.com";
        // @ts-ignore
        const subject = "Test Subject";
        // @ts-ignore
        const body = "Test Body";

        (emailProviderMock.sendEmail as jest.Mock).mockResolvedValueOnce(undefined);

        await expect(emailProviderMock.sendEmail({})).resolves.not.toThrow();

        expect(emailProviderMock.sendEmail).toHaveBeenCalledTimes(1);
    });

    it("should handle errors when sendEmail fails", async (): Promise<void> =>
    {
        // @ts-ignore
        const from = "test1@example.com";
        // @ts-ignore
        const to = "test@example.com";
        // @ts-ignore
        const subject = "Test Subject";
        // @ts-ignore
        const body = "Test Body";

        (emailProviderMock.sendEmail as jest.Mock).mockRejectedValueOnce(
            new Error("Email sending failed")
        );

        await expect(emailProviderMock.sendEmail({})).rejects.toThrow(
            "Email sending failed"
        );

        expect(emailProviderMock.sendEmail).toHaveBeenCalledTimes(1);
    });
});
