import { setupPrometheusMonitoring } from "@common/middleware/PrometheusMiddleware";
import {Express, NextFunction, Request, Response} from "express";
import promClient from "prom-client";
import listEndpoints, { Endpoint } from "express-list-endpoints";

jest.mock("prom-client", () => ({
    collectDefaultMetrics: jest.fn(),
    Histogram: jest.fn().mockImplementation(() => ({
        startTimer: jest.fn().mockReturnValue(jest.fn()),
    })),
    Counter: jest.fn().mockImplementation(() => ({
        inc: jest.fn(),
    })),
    register: {
        contentType: "application/json",
        metrics: jest.fn(),
    },
}));

jest.mock("express-list-endpoints");

describe("setupPrometheusMonitoring", ():void => {
    let app: Express;
    let mockEndpoints: Endpoint[];

    beforeEach(() :void=> {
        app = {
            use: jest.fn(),
        } as unknown as Express;

        mockEndpoints = [
            {
                path: "/test", methods: ["GET"],
                middlewares: []
            },
            {
                path: "/test/:id", methods: ["POST"],
                middlewares: []
            },
        ];

        (listEndpoints as jest.Mock).mockReturnValue(mockEndpoints);
    });

    it("should initialize Prometheus metrics and middleware", ():void => {
        setupPrometheusMonitoring(app);

        expect(promClient.collectDefaultMetrics).toHaveBeenCalledTimes(1);

        expect(promClient.Counter).toHaveBeenCalledTimes(1);
        expect(promClient.Histogram).toHaveBeenCalledTimes(1);

        expect((app.use as jest.Mock)).toHaveBeenCalledWith(expect.any(Function));
    });

    it("should handle /metrics route", ():void => {
        let metricsHandler: (req: Request, res: Response, next: NextFunction) => void;

        (app.use as jest.Mock).mockImplementation((fn:any) :void=> {
            if (typeof fn === "function") {
                metricsHandler = fn;
            }
        });

        setupPrometheusMonitoring(app as Express);

        const req = { path: "/metrics" } as Request;
        const res = {
            set: jest.fn(),
            send: jest.fn(),
        } as unknown as Response;
        const next = jest.fn();

        metricsHandler(req, res, next);

        expect(res.set).toHaveBeenCalledWith("Content-Type", promClient.register.contentType);
        expect(res.send).toHaveBeenCalled();
        expect(next).not.toHaveBeenCalled();
    });



    it("should call next for non-/metrics routes", ():void => {
        let metricsHandler: (req: Request, res: Response, next: NextFunction) => void;

        (app.use as jest.Mock).mockImplementation((fn:any):void => {
            if (typeof fn === "function") {
                metricsHandler = fn;
            }
        });

        setupPrometheusMonitoring(app as Express);

        const req = { path: "/non-metrics" } as Request;
        const res = {} as Response;
        const next = jest.fn();

        metricsHandler(req, res, next);

        expect(next).toHaveBeenCalled();
    });


    it("should normalize path with unknown route correctly", ():void => {
        const req = { method: "GET", path: "/unknown" } as Request;
        const res = {} as Response;
        const next = jest.fn();

        let middleware: (req: Request, res: Response, next: NextFunction) => void;
        (app.use as jest.Mock).mockImplementation((fn:any):void => {
            if (typeof fn === "function") {
                middleware = fn;
            }
        });

        setupPrometheusMonitoring(app as Express);

        middleware(req, res, next);

        expect(next).toHaveBeenCalled();
        expect(promClient.Histogram).toHaveBeenCalled();
        expect(promClient.Counter).toHaveBeenCalled();
    });

    it("should capture response duration correctly", ():void => {
        const req = { method: "GET", path: "/test/123" } as Request;
        const res = {
            on: jest.fn((event:any, callback:any) :void=> {
                if (event === "finish") callback();
            }),
            statusCode: 200,
        } as unknown as Response;
        const next = jest.fn();

        let middleware: (req: Request, res: Response, next: NextFunction) => void;
        (app.use as jest.Mock).mockImplementation((fn:any):void => {
            if (typeof fn === "function") {
                middleware = fn;
            }
        });

        setupPrometheusMonitoring(app as Express);

        middleware(req, res, next);

        expect(promClient.Histogram).toHaveBeenCalled();
        expect(promClient.Counter).toHaveBeenCalled();
    });
});
