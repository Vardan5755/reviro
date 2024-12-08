import { Express, NextFunction, Request, Response } from "express";
import listEndpoints, { Endpoint } from "express-list-endpoints";
import promClient, { Counter, Histogram, LabelValues } from "prom-client";

/**
 * Sets up Prometheus monitoring for the application.
 *
 * @param app - The Express application.
 */
export function setupPrometheusMonitoring(app: Express): void
{
    promClient.collectDefaultMetrics();

    const responseHistogram = new promClient.Histogram({
        name: "http_response_duration_seconds",
        help: "Duration of HTTP requests in seconds",
        labelNames: [
            "method",
            "path",
            "statusCode"
        ],
        buckets: [
            0.1,
            0.3,
            0.5,
            0.8,
            1.2,
            1.6,
            2.4,
            3.5,
            5
        ]
    });

    const requestCounter = new promClient.Counter({
        name: "http_request_count_total",
        help: "Total number of HTTP requests",
        labelNames: [
            "method",
            "path",
            "statusCode"
        ]
    });
    const endpoints: Endpoint[] = listEndpoints(app);
    app.use(metricsMiddleware(endpoints, requestCounter, responseHistogram));

    app.use((req: Request, res: Response, next: NextFunction) =>
    {
        if (req.path === "/metrics")
        {
            res.set("Content-Type", promClient.register.contentType);
            res.send(promClient.register.metrics());
        }
        else
        {
            next();
        }
    });

    /**
     * Normalizes the path for Prometheus metrics.
     *
     * @param req - The request object.
     * @param endpoints - The list of endpoints.
     * @returns The normalized path.
     */
    function normalizePath(req: Request, endpoints: Endpoint[]): string
    {
        const path: string = req.path;
        const method: string = req.method.toUpperCase();

        for (const endpoint of endpoints)
        {
            const pathRegex = new RegExp(`^${endpoint.path.replace(/:\w+/g, ".*")}$`);

            if (pathRegex.test(path) && endpoint.methods.includes(method))
            {
                return endpoint.path.replace(/:\w+/g, "#");
            }
        }

        return "/unknown_routes";
    }

    /**
     * Middleware to record metrics for each request.
     *
     * @param endpoints
     * @param requestCounter
     * @param responseHistogram
     */
    function metricsMiddleware(endpoints: Endpoint[], requestCounter: Counter, responseHistogram: Histogram): (req: Request, res: Response, next: NextFunction) => void
    {
        return (req: Request, res: Response, next: NextFunction) =>
        {
            const normalizedPath: string = normalizePath(req, endpoints);
            const end: (labels?: LabelValues<string>) => number = responseHistogram.startTimer({
                method: req.method,
                path: normalizedPath
            });

            res.on("finish", (): void =>
            {
                const statusCode: number = res.statusCode;
                requestCounter.inc({
                    method: req.method,
                    path: normalizedPath,
                    statusCode
                });
                end({ statusCode });
            });

            next();
        };
    }
}
