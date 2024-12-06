import { OAuthLoginRouter } from "@modules/authentication-management-service/routes/oauth/OAuthLoginRouter";
import {
    OAuthLoginControllerImpl
} from "@modules/authentication-management-service/controllers/oauth/impl/OAuthLoginControllerImpl";
import { CustomRouter } from "@utils/router/CustomRouter";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@modules/authentication-management-service/controllers/oauth/impl/OAuthLoginControllerImpl");
jest.mock("@utils/router/CustomRouter");

describe("OAuthLoginRouter", (): void =>
{
    let controllerMock: jest.Mocked<OAuthLoginControllerImpl>;
    let routeMock: jest.Mock;

    beforeEach((): void =>
    {
        OAuthLoginRouter["instance"] = null;

        routeMock = jest.fn().mockReturnValue({
            get: jest.fn().mockReturnThis(),
            all: jest.fn().mockReturnThis()
        });

        jest.spyOn(CustomRouter.prototype, "route").mockImplementation(routeMock);

        controllerMock = {
            oauthLoginHandler: jest.fn(),
            oauthCallbackHandler: jest.fn(),
            handleFailResponse: jest.fn()
        } as unknown as jest.Mocked<OAuthLoginControllerImpl>;

        jest.spyOn(OAuthLoginControllerImpl, "getInstance").mockReturnValue(controllerMock);
    });

    it("should throw an error if instantiated directly", (): void =>
    {
        expect((): OAuthLoginRouter => new OAuthLoginRouter(controllerMock, Enforce)).toThrow(InstantiationError);
    });

    it("should return the singleton instance of OAuthLoginRouter", (): void =>
    {
        const instance1: OAuthLoginRouter = OAuthLoginRouter.getInstance();
        const instance2: OAuthLoginRouter = OAuthLoginRouter.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should initialize routes correctly", (): void =>
    {
        OAuthLoginRouter.getInstance();

        expect(routeMock).toHaveBeenCalledWith("/");
        expect(routeMock).toHaveBeenCalledWith("/callback");
    });

    it("should / route with GET method", (): void =>
    {
        OAuthLoginRouter.getInstance();

        expect(routeMock).toHaveBeenCalledWith("/");
        expect(routeMock().all).toHaveBeenCalled();
        expect(routeMock().get).toHaveBeenCalledWith(controllerMock.oauthLoginHandler, controllerMock.oauthCallbackHandler);
    });

    it("should callback route with GET method", (): void =>
    {
        OAuthLoginRouter.getInstance();

        expect(routeMock).toHaveBeenCalledWith("/callback");
        expect(routeMock().all).toHaveBeenCalled();
        expect(routeMock().get).toHaveBeenCalledWith(controllerMock.oauthLoginHandler, controllerMock.oauthCallbackHandler);
    });
});

function Enforce(): void
{
}
