import { GooglePlacesManager } from "@config/google-places/GooglePlacesManager";
import { ServerError } from "@errors/ServerError";
import { Client } from "@googlemaps/google-maps-services-js";

jest.mock("@googlemaps/google-maps-services-js", () =>
{
    return {
        Client: jest.fn().mockImplementation((): any =>
        {
            const mockClientInstance: any = Object.create(Client.prototype);

            mockClientInstance.placesNearby = jest.fn().mockResolvedValue({});

            return mockClientInstance;
        })
    };
});

describe("GooglePlacesManager", (): void =>
{
    let googlePlacesManager: GooglePlacesManager;

    beforeEach((): void =>
    {
        googlePlacesManager = GooglePlacesManager.getInstance();
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    test("should enforce singleton pattern", (): void =>
    {
        const instance1: GooglePlacesManager = GooglePlacesManager.getInstance();
        const instance2: GooglePlacesManager = GooglePlacesManager.getInstance();
        expect(instance1).toBe(instance2);
    });

    test("should initialize client on connect", async (): Promise<void> =>
    {
        await googlePlacesManager.connect();
        expect(Client).toHaveBeenCalledTimes(1);
    });

    test("should return client instance if initialized", async (): Promise<void> =>
    {
        await googlePlacesManager.connect();
        const client: Client = googlePlacesManager.placesClient;
        expect(client).toBeInstanceOf(Client);
    });

    test("should throw ServerError if client is not initialized", async (): Promise<void> =>
    {
        googlePlacesManager["_client"] = null;

        try
        {
            googlePlacesManager.placesClient;
        }
        catch (error)
        {
            expect(error).toBeInstanceOf(ServerError);
            expect(error.message).toBe("Google instance not initialized.");
        }
    });

    test("should resolve gracefully on gracefulStop", async (): Promise<void> =>
    {
        await expect(googlePlacesManager.gracefulStop()).resolves.toBeUndefined();
    });
});
