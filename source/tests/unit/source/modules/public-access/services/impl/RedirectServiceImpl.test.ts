import Batch from "@config/db/models/Batch";
import {InstantiationError} from "@errors/InstantiationError";
import {RedirectServiceImpl} from "@modules/public-access/services/impl/RedirectServiceImpl";
import {RedirectService} from "@modules/public-access/services/RedirectService";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/db/models/Batch", () => {
    const ngo = {
        batch_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        order_item_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        customer_order_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        batch_number: 2,
        qr_code_url: "asdasd",
        qr_code_path: "asdasdas",
        redirect_url: "asdasa",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...ngo,
            dataValues: {
                ...ngo
            },
            toJSON: jest.fn().mockReturnValue({
                ...ngo
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...ngo
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...ngo
            })
        }),
    };
});

describe("RedirectServiceImpl", (): void => {
    let redirectService: RedirectServiceImpl;
    beforeEach((): void => {
        redirectService = RedirectServiceImpl.getInstance() as RedirectServiceImpl;
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: RedirectService = RedirectServiceImpl.getInstance();
            const instance2: RedirectService = RedirectServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): RedirectServiceImpl => new RedirectServiceImpl((): void => {
            })).toThrow(InstantiationError);
        });
    });

    describe("resolveRedirect", (): void => {
        const body = {
            item_slug: "item123",
            batch_number: "batch456"
        };

        const qrUrl = `${process.env.APP_HOST}/${body.item_slug}/${body.batch_number}`;

        it("should return redirect_url when batch is found", async (): Promise<void> => {


            (Batch.findOne as jest.Mock).mockResolvedValueOnce({
                redirect_url: "https://redirected.url"
            });

            const result: string = await redirectService.resolveRedirect(body);
            expect(Batch.findOne).toHaveBeenCalledWith({
                where: {qr_code_url: qrUrl},
                attributes: ["redirect_url"]
            });
            expect(result).toBe("https://redirected.url");
        });

        it("should throw ServerError if batch is not found", async (): Promise<void> => {

            (Batch.findOne as jest.Mock).mockResolvedValueOnce(null);

            await expect(redirectService.resolveRedirect(body)).rejects.toThrow(
                `Batch not found for qr code url ${qrUrl}`
            );
        });

        it("should throw ServerError if redirect_url is missing", async (): Promise<void> => {

            (Batch.findOne as jest.Mock).mockResolvedValueOnce({
                redirect_url: null
            });

            await expect(redirectService.resolveRedirect(body)).rejects.toThrow(
                `Batch not found for qr code url ${qrUrl}`
            );
        });
    });
});
