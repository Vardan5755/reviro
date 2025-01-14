import { AxiosManager } from "@config/axios/AxiosManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import axios, { AxiosInstance } from "axios";
import axiosRetry from "axios-retry";

jest.mock("axios");
jest.mock("axios-retry");

describe("AxiosManager", ():void => {
    let axiosManager: AxiosManager;

    beforeEach(():void => {
        jest.clearAllMocks();
    });

    it("should throw an InstantiationError if instantiated directly", ():void => {
        expect(():AxiosManager => new AxiosManager(():void => {})).toThrow(InstantiationError);
    });

    it("should return a singleton instance", ():void => {
        const instance1:AxiosManager = AxiosManager.getInstance();
        const instance2:AxiosManager = AxiosManager.getInstance();

        expect(instance1).toBe(instance2);
    });

    describe("connect", ():void => {
        beforeEach(():void => {
            axiosManager = AxiosManager.getInstance();
        });

        it("should initialize the Axios client", async ():Promise<void> => {
            const mockAxiosCreate = jest.fn();
            (axios.create as jest.Mock).mockImplementation(mockAxiosCreate);

            await axiosManager.connect();

            expect(mockAxiosCreate).toHaveBeenCalledWith({
                timeout: 60000,
                headers: { "Content-Type": "application/json" },
            });

            expect(axiosRetry).toHaveBeenCalled();
        });
    });

    describe("gracefulStop", ():void => {
        beforeEach(():void => {
            axiosManager = AxiosManager.getInstance();
        });

        it("should resolve gracefully", async ():Promise<void> => {
            await expect(axiosManager.gracefulStop()).resolves.toBeUndefined();
        });
    });

    describe("axiosClient", ():void => {
        beforeEach(():void => {
            axiosManager = AxiosManager.getInstance();
        });

        it("should throw a ServerError if Axios client is not initialized", ():void => {
            expect(():AxiosInstance => axiosManager.axiosClient).toThrow(ServerError);
            expect(():AxiosInstance => axiosManager.axiosClient).toThrow("Axios Client instance not initialized.");
        });

        it("should return the Axios client instance if initialized", async ():Promise<void> => {
            const mockAxiosInstance = {} as AxiosInstance;
            (axios.create as jest.Mock).mockReturnValue(mockAxiosInstance);

            await axiosManager.connect();

            expect(axiosManager.axiosClient).toBe(mockAxiosInstance);
        });
    });
});
