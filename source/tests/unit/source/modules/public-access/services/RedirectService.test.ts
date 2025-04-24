import {IQrRedirect} from "@modules/public-access/services/io/IRedirect";
import {RedirectService} from "@modules/public-access/services/RedirectService";

const mockResolveRedirect = jest.fn();

describe("RedirectService", (): void => {
    let redirectService: RedirectService;
    let result: IQrRedirect;

    const createdRedirect: IQrRedirect = {
        item_slug: "string",
        batch_number: "string"
    };


    beforeEach((): void => {
        redirectService = {
            resolveRedirect: mockResolveRedirect,
        } as unknown as RedirectService;
    });

    describe("create", (): void => {
        it("should create a ngo successfully", async (): Promise<void> => {
            mockResolveRedirect.mockResolvedValue(createdRedirect);

            result = await redirectService.resolveRedirect("redirect") as any;

            expect(result).toEqual(createdRedirect);
            expect(mockResolveRedirect).toHaveBeenCalledWith("redirect");
            expect(mockResolveRedirect).toHaveBeenCalledTimes(1);
        });
    });
});
