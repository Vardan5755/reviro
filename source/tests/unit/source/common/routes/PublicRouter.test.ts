import {PublicRouter} from "@common/routes/PublicRouter";
import {InstantiationError} from "@errors/InstantiationError";
import {CustomRouter} from "@utils/router/CustomRouter";

jest.mock("@modules/public-access/routes/RedirectRouter", () => ({
    RedirectRouter: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));

jest.mock("@utils/router/CustomRouter", () => ({
    CustomRouter: jest.fn().mockImplementation(() => ({
        use: jest.fn()
    }))
}));

describe("PublicRouter", (): void => {
    beforeEach((): void => {
        jest.clearAllMocks();
    });

    it("should throw an error if instantiated directly", (): void => {
        expect((): void => {
            new PublicRouter((): void => {
            });
        }).toThrow(InstantiationError);
    });

    it("should initialize routes in the constructor", (): void => {
        const instance: PublicRouter = PublicRouter.getInstance();

        expect(CustomRouter).toHaveBeenCalledTimes(1);
        expect(instance.use).toHaveBeenCalledWith("/", expect.any(Object));
    });

    it("should create an instance via getInstance method", (): void => {
        const instance: PublicRouter = PublicRouter.getInstance();
        expect(instance).toBeInstanceOf(Object);
    });
});
