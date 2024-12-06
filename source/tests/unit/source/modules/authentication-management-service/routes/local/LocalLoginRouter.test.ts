import { LocalLoginRouter } from "@modules/authentication-management-service/routes/local/LocalLoginRouter";
import {
    LocalLoginControllerImpl
} from "@modules/authentication-management-service/controllers/local/impl/LocalLoginControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";
import { CustomRouter } from "@utils/router/CustomRouter";

jest.mock("@modules/authentication-management-service/controllers/local/impl/LocalLoginControllerImpl");
jest.mock("@utils/router/CustomRouter");
jest.mock("@common/middleware/CommonMiddleware");
jest.mock("@common/middleware/AuthorizeMiddleware");

describe("LocalLoginRouter", (): void =>
{
    let controllerMock: jest.Mocked<LocalLoginControllerImpl>;
    let routeMock: jest.Mock;

    beforeEach((): void =>
    {
        LocalLoginRouter["instance"] = null;

        routeMock = jest.fn().mockReturnValue({
            get: jest.fn().mockReturnThis(),
            all: jest.fn().mockReturnThis(),
            post: jest.fn().mockReturnThis()
        });
        jest.spyOn(CustomRouter.prototype, "route").mockImplementation(routeMock);

        controllerMock = {
            loginAuthHandler: jest.fn(),
            loginHandler: jest.fn(),
            logoutHandler: jest.fn(),
            handleFailResponse: jest.fn()
        } as unknown as jest.Mocked<LocalLoginControllerImpl>;

        jest.spyOn(LocalLoginControllerImpl, "getInstance").mockReturnValue(controllerMock);
    });

    it("should throw an error if instantiated directly", (): void =>
    {
        expect((): LocalLoginRouter => new LocalLoginRouter(controllerMock, Enforce)).toThrow(InstantiationError);
    });

    it("should return the singleton instance of LocalLoginRouter", (): void =>
    {
        const instance1: LocalLoginRouter = LocalLoginRouter.getInstance();
        const instance2: LocalLoginRouter = LocalLoginRouter.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should initialize routes correctly", (): void =>
    {
        LocalLoginRouter.getInstance();

        expect(routeMock).toHaveBeenCalledWith("/login");
        expect(routeMock).toHaveBeenCalledWith("/logout");
    });

    it("should register login route with POST method", (): void =>
    {
        LocalLoginRouter.getInstance();

        expect(routeMock).toHaveBeenCalledWith("/login");
        expect(routeMock().all).toHaveBeenCalled();
        expect(routeMock().post).toHaveBeenCalledWith(
            controllerMock.loginAuthHandler,
            controllerMock.loginHandler
        );
    });

    it("should register logout route with POST method and middleware", (): void =>
    {
        LocalLoginRouter.getInstance();

        expect(routeMock).toHaveBeenCalledWith("/logout");
        expect(routeMock().all).toHaveBeenCalled();
        expect(routeMock().post).toHaveBeenCalledWith(controllerMock.logoutHandler);
    });
});

function Enforce(): void
{
}
